/**
 * Recording Event Handlers
 * Handle session lifecycle: start, pause, resume, stop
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
import { processAudioChunk, generateSessionSummary } from './transcription.handler';
import { AuditAction } from '@prisma/client';

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;
type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

const sessionService = getSessionService();
const audioProcessor = getAudioProcessor();

// Track active session states
const activeSessions = new Map<string, {
  status: SessionStatus;
  startTime: number;
  pauseTime?: number;
  userId: string;
  socketId: string;
}>();

export function setupRecordingHandlers(io: TypedServer, socket: TypedSocket) {
  /**
   * Handle session start
   */
  socket.on('session:start', async (data) => {
    try {
      console.log(`[Recording] Session start requested by user ${socket.data.userId}`);

      // Create session in database
      const session = await sessionService.createSession(socket.data.userId, {
        title: data.title,
        sourceType: data.sourceType,
        ipAddress: socket.handshake.address,
        userAgent: socket.handshake.headers['user-agent'],
      });

      // Track session state
      activeSessions.set(session.id, {
        status: SessionStatus.RECORDING,
        startTime: Date.now(),
        userId: socket.data.userId,
        socketId: socket.id,
      });

      // Attach session ID to socket
      socket.data.sessionId = session.id;

      // Join room for this session
      socket.join(session.id);

      // Emit session created event
      socket.emit('session:created', {
        sessionId: session.id,
        status: SessionStatus.RECORDING,
        startTime: Date.now(),
      });

      console.log(`[Recording] Session ${session.id} started for user ${socket.data.userId}`);
    } catch (error) {
      console.error('[Recording] Error starting session:', error);
      socket.emit('error', {
        message: 'Failed to start session',
        code: SocketErrorCode.SERVER_ERROR,
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  /**
   * Handle session pause
   */
  socket.on('session:pause', async (data) => {
    try {
      const sessionState = activeSessions.get(data.sessionId);

      if (!sessionState) {
        throw new Error('Session not found');
      }

      if (sessionState.userId !== socket.data.userId) {
        throw new Error('Unauthorized');
      }

      // Update session state
      sessionState.status = SessionStatus.PAUSED;
      sessionState.pauseTime = Date.now();

      // Create audit log
      await sessionService.createAuditLog({
        userId: socket.data.userId,
        sessionId: data.sessionId,
        action: AuditAction.PAUSED,
      });

      // Broadcast status update to room
      io.to(data.sessionId).emit('session:status', {
        sessionId: data.sessionId,
        status: SessionStatus.PAUSED,
        message: 'Recording paused',
        timestamp: Date.now(),
      });

      console.log(`[Recording] Session ${data.sessionId} paused`);
    } catch (error) {
      console.error('[Recording] Error pausing session:', error);
      socket.emit('error', {
        message: 'Failed to pause session',
        code: SocketErrorCode.SESSION_NOT_FOUND,
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  /**
   * Handle session resume
   */
  socket.on('session:resume', async (data) => {
    try {
      const sessionState = activeSessions.get(data.sessionId);

      if (!sessionState) {
        throw new Error('Session not found');
      }

      if (sessionState.userId !== socket.data.userId) {
        throw new Error('Unauthorized');
      }

      // Update session state
      sessionState.status = SessionStatus.RECORDING;
      sessionState.pauseTime = undefined;

      // Create audit log
      await sessionService.createAuditLog({
        userId: socket.data.userId,
        sessionId: data.sessionId,
        action: AuditAction.RESUMED,
      });

      // Broadcast status update to room
      io.to(data.sessionId).emit('session:status', {
        sessionId: data.sessionId,
        status: SessionStatus.RECORDING,
        message: 'Recording resumed',
        timestamp: Date.now(),
      });

      console.log(`[Recording] Session ${data.sessionId} resumed`);
    } catch (error) {
      console.error('[Recording] Error resuming session:', error);
      socket.emit('error', {
        message: 'Failed to resume session',
        code: SocketErrorCode.SESSION_NOT_FOUND,
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  /**
   * Handle session stop
   */
  socket.on('session:stop', async (data) => {
    try {
      const sessionState = activeSessions.get(data.sessionId);

      if (!sessionState) {
        throw new Error('Session not found');
      }

      if (sessionState.userId !== socket.data.userId) {
        throw new Error('Unauthorized');
      }

      // Update session state
      sessionState.status = SessionStatus.PROCESSING;

      // Emit processing status
      io.to(data.sessionId).emit('session:processing', {
        sessionId: data.sessionId,
        progress: 0,
        message: 'Processing final transcription...',
      });

      // Process any remaining audio chunks before generating summary
      const remainingBuffer = audioProcessor.getAggregatedBuffer(data.sessionId, 1);
      if (remainingBuffer && remainingBuffer.length > 0) {
        console.log(`[Recording] Processing ${remainingBuffer.length} bytes of remaining audio chunks`);
        try {
          // Process remaining buffer (use a high sequence number to indicate final processing)
          await processAudioChunk(io, data.sessionId, 9999, remainingBuffer);
          // Clear buffer after processing
          audioProcessor.clearBuffer(data.sessionId);
          // Wait a bit for transcription to complete
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          console.error('[Recording] Error processing remaining chunks:', error);
        }
      }
      
      // Get all transcription segments
      const segments = await sessionService.getTranscriptionSegments(data.sessionId);
      const fullTranscript = segments.map(s => s.text).join(' ');

      // Generate summary with progress updates
      if (segments.length > 0) {
        // Emit progress update
        io.to(data.sessionId).emit('session:processing', {
          sessionId: data.sessionId,
          progress: 50,
          message: 'Generating summary...',
        });

        // Generate summary
        await generateSessionSummary(io, data.sessionId);
      } else {
        console.log(`[Recording] No segments to summarize for session ${data.sessionId}`);
        // Still emit completed event even without summary
        io.to(data.sessionId).emit('session:completed', {
          sessionId: data.sessionId,
          summary: null,
          transcriptionId: data.sessionId,
          totalDuration: 0,
          wordCount: 0,
        });
      }

      // Create audit log
      await sessionService.createAuditLog({
        userId: socket.data.userId,
        sessionId: data.sessionId,
        action: AuditAction.STOPPED,
        metadata: {
          duration: Date.now() - sessionState.startTime,
          segmentCount: segments.length,
          wordCount: fullTranscript.split(/\s+/).length,
        },
      });

      // Mark session as completed
      sessionState.status = SessionStatus.COMPLETED;

      // Emit completed event (summary will be sent by transcription handler)
      io.to(data.sessionId).emit('session:status', {
        sessionId: data.sessionId,
        status: SessionStatus.COMPLETED,
        message: 'Recording stopped',
        timestamp: Date.now(),
      });

      // Leave room
      socket.leave(data.sessionId);

      // Clean up session state after a delay
      setTimeout(() => {
        activeSessions.delete(data.sessionId);
      }, 30000); // 30 seconds

      console.log(`[Recording] Session ${data.sessionId} stopped`);
    } catch (error) {
      console.error('[Recording] Error stopping session:', error);
      socket.emit('error', {
        message: 'Failed to stop session',
        code: SocketErrorCode.SESSION_NOT_FOUND,
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  /**
   * Handle disconnect - cleanup active sessions
   */
  socket.on('disconnect', async () => {
    if (socket.data.sessionId) {
      const sessionState = activeSessions.get(socket.data.sessionId);
      
      if (sessionState && sessionState.status === SessionStatus.RECORDING) {
        console.log(`[Recording] Client disconnected during active session ${socket.data.sessionId}`);
        
        // Mark as interrupted
        sessionState.status = SessionStatus.PAUSED;
        
        // Create audit log
        await sessionService.createAuditLog({
          userId: socket.data.userId,
          sessionId: socket.data.sessionId,
          action: AuditAction.UPDATED,
          metadata: { reason: 'client_disconnect' },
        });
      }
    }
  });
}

export { activeSessions };

