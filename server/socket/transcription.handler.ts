/**
 * Transcription Event Handlers
 * Process audio chunks, forward to Gemini, emit transcription updates
 */

import { Server, Socket } from 'socket.io';
import {
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData,
  SessionStatus,
  SocketErrorCode,
} from '../../types/socket.types';
import { getSessionService } from '../services/session.service';
import { getAudioProcessor } from '../services/audio-processor.service';
import { getGeminiService } from '../services/gemini.service';
import { activeSessions } from './recording.handler';

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;
type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

const sessionService = getSessionService();
const audioProcessor = getAudioProcessor();
const geminiService = getGeminiService();

// Track processing state to avoid duplicate processing
const processingChunks = new Set<string>();

export function setupTranscriptionHandlers(io: TypedServer, socket: TypedSocket) {
  /**
   * Handle audio chunk
   */
  socket.on('audio:chunk', async (data) => {
    try {
      const sessionState = activeSessions.get(data.sessionId);

      // Validate session
      if (!sessionState) {
        throw new Error('Session not found');
      }

      if (sessionState.userId !== socket.data.userId) {
        throw new Error('Unauthorized');
      }

      if (sessionState.status !== SessionStatus.RECORDING) {
        // Ignore chunks when not recording
        return;
      }

      // Decode base64 audio chunk
      const audioBuffer = Buffer.from(data.chunk, 'base64');

      // Add chunk to buffer
      audioProcessor.addChunk(data.sessionId, audioBuffer, {
        sequenceNumber: data.sequenceNumber,
        timestamp: data.timestamp,
        duration: data.duration,
        size: data.size,
      });

      console.log(`[Transcription] Received chunk ${data.sequenceNumber} for session ${data.sessionId} (${audioBuffer.length} bytes)`);

      // Buffer chunks and process in batches for better speech detection
      // Process every 3 chunks (approximately 3 seconds of audio) for better accuracy
      const shouldProcess = data.sequenceNumber % 3 === 0;
      
      if (shouldProcess && data.sequenceNumber >= 3) {
        // Get aggregated buffer (last 3 chunks only = ~3 seconds of audio)
        // This ensures we only process the last 3 chunks, not all buffered chunks
        const aggregatedBuffer = audioProcessor.getAggregatedBuffer(data.sessionId, 3, 3);
        if (aggregatedBuffer && aggregatedBuffer.length > 0) {
          console.log(`[Transcription] Processing aggregated buffer (${aggregatedBuffer.length} bytes) from chunks ${data.sequenceNumber - 2} to ${data.sequenceNumber}`);
          await processAudioChunk(io, data.sessionId, data.sequenceNumber, aggregatedBuffer);
          // Remove only the processed chunks (last 3), keep any earlier chunks for next batch
          audioProcessor.removeLastChunks(data.sessionId, 3);
        }
      } else if (data.sequenceNumber < 3) {
        // For first 2 chunks, just buffer them
        console.log(`[Transcription] Buffering chunk ${data.sequenceNumber} (waiting for more chunks)`);
      }
      
      // Always process the last chunk when recording stops (handled separately)

    } catch (error) {
      console.error('[Transcription] Error processing audio chunk:', error);
      
      socket.emit('transcription:error', {
        sessionId: data.sessionId,
        error: error instanceof Error ? error.message : 'Unknown error',
        code: SocketErrorCode.INVALID_AUDIO_CHUNK,
        retryable: true,
      });
    }
  });
}

/**
 * Process audio chunk for transcription
 */
export async function processAudioChunk(
  io: TypedServer,
  sessionId: string,
  sequenceNumber: number,
  audioBuffer: Buffer
) {
  const chunkKey = `${sessionId}-${sequenceNumber}`;

  // Avoid duplicate processing
  if (processingChunks.has(chunkKey)) {
    return;
  }

  processingChunks.add(chunkKey);

  try {
    // Validate audio format (non-blocking - Gemini can handle various formats)
    // Note: Aggregated buffers may not have format signature at start, so validation may fail
    // but Gemini API can still process the audio correctly
    const isValid = audioProcessor.validateFormat(audioBuffer);
    if (!isValid) {
      // This is just a warning - we'll still try to transcribe
      // Aggregated buffers from multiple chunks may not have the signature at the start
      console.log(`[Transcription] Audio format validation inconclusive for chunk ${sequenceNumber} (will attempt transcription anyway)`);
    }

    // Transcribe with Gemini
    const { text, confidence } = await geminiService.transcribeAudio(audioBuffer, {
      mimeType: 'audio/webm',
      includeSpeakerLabels: true,
    });

    if (!text || text.trim().length === 0) {
      console.log(`[Transcription] Empty transcription for chunk ${sequenceNumber} - no speech detected in ${audioBuffer.length} bytes`);
      // Don't return - still emit an event so client knows chunk was processed
      // This helps debug if chunks are being received but no speech is detected
      return;
    }

    // Save transcription segment to database
    const segment = await sessionService.saveTranscriptionSegment(sessionId, {
      sequenceNumber,
      startTime: Date.now() / 1000, // Convert to seconds
      endTime: Date.now() / 1000 + 1, // Approximate end time
      text,
      confidence,
      rawResponse: {
        geminiModel: 'gemini-1.5-flash',
        timestamp: Date.now(),
      },
    });

    // Emit detailed segment (this is the only event needed - contains all info)
    io.to(sessionId).emit('transcription:segment', {
      sessionId,
      segment: {
        id: segment.id,
        sequenceNumber: segment.sequenceNumber,
        text: segment.text,
        startTime: segment.startTime,
        endTime: segment.endTime,
        confidence: segment.confidence,
        speakerLabel: segment.speakerLabel || undefined,
      },
    });

    console.log(`[Transcription] Processed chunk ${sequenceNumber} for session ${sessionId}: "${text.substring(0, 50)}..."`);

  } catch (error) {
    console.error('[Transcription] Gemini transcription error:', error);

    // Emit error to client
    io.to(sessionId).emit('transcription:error', {
      sessionId,
      error: error instanceof Error ? error.message : 'Transcription failed',
      code: SocketErrorCode.TRANSCRIPTION_FAILED,
      retryable: true,
    });

  } finally {
    // Remove from processing set
    processingChunks.delete(chunkKey);
  }
}

/**
 * Generate and emit session summary
 */
export async function generateSessionSummary(
  io: TypedServer,
  sessionId: string
) {
  try {
    console.log(`[Transcription] Generating summary for session ${sessionId}`);

    // Emit progress update
    io.to(sessionId).emit('session:processing', {
      sessionId,
      progress: 60,
      message: 'Analyzing transcript...',
    });

    // Get all transcription segments
    const segments = await sessionService.getTranscriptionSegments(sessionId);
    
    if (segments.length === 0) {
      console.log(`[Transcription] No segments to summarize for session ${sessionId}`);
      io.to(sessionId).emit('session:processing', {
        sessionId,
        progress: 100,
        message: 'No transcript to summarize',
      });
      return;
    }

    const fullTranscript = segments.map(s => s.text).join(' ');

    // Emit progress update
    io.to(sessionId).emit('session:processing', {
      sessionId,
      progress: 75,
      message: 'Generating summary with AI...',
    });

    // Generate summary with Gemini
    const summary = await geminiService.generateSummary(fullTranscript);

    // Emit progress update
    io.to(sessionId).emit('session:processing', {
      sessionId,
      progress: 90,
      message: 'Saving summary...',
    });

    // Save summary to database
    await sessionService.saveSummary(sessionId, summary);

    // Calculate session stats
    const totalDuration = segments.length > 0
      ? segments[segments.length - 1].endTime - segments[0].startTime
      : 0;
    const wordCount = fullTranscript.split(/\s+/).length;

    // Emit progress update
    io.to(sessionId).emit('session:processing', {
      sessionId,
      progress: 100,
      message: 'Summary complete!',
    });

    // Small delay to show 100% progress
    await new Promise(resolve => setTimeout(resolve, 500));

    // Emit session completed with summary
    io.to(sessionId).emit('session:completed', {
      sessionId,
      summary,
      transcriptionId: sessionId,
      totalDuration,
      wordCount,
    });

    console.log(`[Transcription] Summary generated for session ${sessionId}`);

  } catch (error) {
    console.error('[Transcription] Error generating summary:', error);
    
    io.to(sessionId).emit('session:processing', {
      sessionId,
      progress: 0,
      message: 'Error generating summary',
    });
    
    io.to(sessionId).emit('transcription:error', {
      sessionId,
      error: 'Failed to generate summary',
      code: SocketErrorCode.TRANSCRIPTION_FAILED,
      retryable: false,
    });
  }
}

