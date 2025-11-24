/**
 * useRecordingSession Hook
 * Integrates audio recording with Socket.io for real-time transcription
 */

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAudioRecorder } from './useAudioRecorder';
import { useSocket } from './useSocket';
import { useAuth } from '@/lib/auth/client';
import { AudioSourceType, RecordingState as AudioRecordingState, AudioChunk } from '@/types/audio.types';
import { RecordingStatus, RecordingState, TranscriptionSegmentDisplay, SessionMetadata } from '@/types/recording.types';
import { SessionStatus, TranscriptionSegment, SessionCompletedData, SessionSummary } from '@/types/socket.types';

interface UseRecordingSessionOptions {
  autoConnect?: boolean;
  onError?: (error: Error) => void;
}

export function useRecordingSession(options: UseRecordingSessionOptions = {}) {
  const { user } = useAuth();
  const socket = useSocket();
  
  const [recordingState, setRecordingState] = useState<RecordingState>({
    status: RecordingStatus.IDLE,
    sourceType: AudioSourceType.MICROPHONE,
    duration: 0,
    transcript: [],
    isProcessing: false,
  });

  const [sessionMetadata, setSessionMetadata] = useState<SessionMetadata | null>(null);
  const chunkSequenceRef = useRef(0);
  const transcriptRef = useRef<TranscriptionSegmentDisplay[]>([]);
  const sessionIdRef = useRef<string | null>(null); // Use ref to track session ID for immediate access

  // Audio recorder hook
  const audioRecorder = useAudioRecorder({
    sourceType: recordingState.sourceType,
    onChunk: handleAudioChunk,
    onError: (error) => {
      setRecordingState(prev => ({
        ...prev,
        status: RecordingStatus.ERROR,
        error: error.message,
      }));
      options.onError?.(error);
    },
  });

  /**
   * Handle audio chunk from recorder
   */
  function handleAudioChunk(chunk: AudioChunk) {
    // Use ref for immediate access to session ID (avoids stale closure)
    const currentSessionId = sessionIdRef.current;
    
    if (!currentSessionId || !socket.connected) {
      console.warn('[useRecordingSession] No session ID or socket not connected', {
        sessionId: currentSessionId,
        connected: socket.connected
      });
      return;
    }

    // Convert ArrayBuffer to base64
    const base64 = arrayBufferToBase64(chunk.data);
    
    console.log(`[useRecordingSession] Sending chunk #${chunk.sequenceNumber} to server (${(chunk.data.byteLength / 1024).toFixed(2)} KB)`);
    
    // Send to server via Socket.io
    socket.sendAudioChunk({
      sessionId: currentSessionId,
      chunk: base64,
      sequenceNumber: chunk.sequenceNumber,
      timestamp: chunk.timestamp,
      duration: chunk.duration,
      size: chunk.data.byteLength,
    });
  }

  /**
   * Convert ArrayBuffer to base64
   */
  function arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * Start recording session
   */
  const startRecording = useCallback(async (sourceType: AudioSourceType, title?: string) => {
    try {
      // Ensure socket is connected
      if (!socket.connected) {
        await socket.reconnect();
      }

      // Request permission and start audio recording
      const hasPermission = await audioRecorder.requestPermission();
      if (!hasPermission) {
        throw new Error('Microphone permission denied');
      }

      // Start Socket.io session
      socket.startSession({
        sourceType,
        title: title || `Recording ${new Date().toLocaleString()}`,
      });

      // Wait for session:created event
      // The event handler will update the state
    } catch (error) {
      setRecordingState(prev => ({
        ...prev,
        status: RecordingStatus.ERROR,
        error: error instanceof Error ? error.message : 'Failed to start recording',
      }));
      options.onError?.(error as Error);
    }
  }, [socket, audioRecorder, options]);

  /**
   * Pause recording
   */
  const pauseRecording = useCallback(() => {
    if (!sessionIdRef.current) return;

    audioRecorder.pauseRecording();
    socket.pauseSession({ sessionId: sessionIdRef.current });
    
    setRecordingState(prev => ({
      ...prev,
      status: RecordingStatus.PAUSED,
    }));
  }, [audioRecorder, socket]);

  /**
   * Resume recording
   */
  const resumeRecording = useCallback(() => {
    if (!sessionIdRef.current) return;

    audioRecorder.resumeRecording();
    socket.resumeSession({ sessionId: sessionIdRef.current });
    
    setRecordingState(prev => ({
      ...prev,
      status: RecordingStatus.RECORDING,
    }));
  }, [audioRecorder, socket]);

  /**
   * Stop recording
   */
  const stopRecording = useCallback(async () => {
    if (!sessionIdRef.current) return;

    setRecordingState(prev => ({
      ...prev,
      status: RecordingStatus.STOPPING,
    }));

    // Stop audio recorder
    audioRecorder.stopRecording();

    // Stop Socket.io session
    socket.stopSession({ sessionId: sessionIdRef.current });

    // State will be updated by session:processing event
  }, [audioRecorder, socket]);

  /**
   * Reset recording state
   */
  const resetRecording = useCallback(() => {
    setRecordingState({
      status: RecordingStatus.IDLE,
      sourceType: AudioSourceType.MICROPHONE,
      duration: 0,
      transcript: [],
      isProcessing: false,
    });
    setSessionMetadata(null);
    transcriptRef.current = [];
    chunkSequenceRef.current = 0;
    sessionIdRef.current = null; // Clear session ID ref
  }, []);

  /**
   * Set audio source type
   */
  const setSourceType = useCallback((sourceType: AudioSourceType) => {
    if (recordingState.status === RecordingStatus.IDLE) {
      setRecordingState(prev => ({ ...prev, sourceType }));
    }
  }, [recordingState.status]);

  // Socket.io event listeners
  useEffect(() => {
    if (!socket.connected) return;

    // Session created
    const unsubscribeCreated = socket.on('session:created', (data) => {
      console.log('[useRecordingSession] Session created:', data.sessionId);
      
      // Update ref immediately so handleAudioChunk can access it
      sessionIdRef.current = data.sessionId;
      
      setRecordingState(prev => ({
        ...prev,
        status: RecordingStatus.RECORDING,
        sessionId: data.sessionId,
      }));

      setSessionMetadata({
        sessionId: data.sessionId,
        sourceType: recordingState.sourceType,
        startTime: data.startTime,
        duration: 0,
        status: RecordingStatus.RECORDING,
      });

      // Start audio recording AFTER session ID is set
      audioRecorder.startRecording();
    });

    // Session status update
    const unsubscribeStatus = socket.on('session:status', (data) => {
      console.log('[useRecordingSession] Session status:', data.status);
      
      if (data.status === SessionStatus.PAUSED) {
        setRecordingState(prev => ({ ...prev, status: RecordingStatus.PAUSED }));
      } else if (data.status === SessionStatus.RECORDING) {
        setRecordingState(prev => ({ ...prev, status: RecordingStatus.RECORDING }));
      }
    });

    // Transcription update
    const unsubscribeTranscription = socket.on('transcription:update', (data) => {
      const segment: TranscriptionSegmentDisplay = {
        id: `segment-${Date.now()}-${Math.random()}`,
        sequenceNumber: transcriptRef.current.length,
        text: data.text,
        startTime: data.timestamp,
        endTime: data.timestamp,
        confidence: 0.9,
        displayText: data.text,
        isFinal: data.isFinal,
      };

      transcriptRef.current = [...transcriptRef.current, segment];
      
      setRecordingState(prev => ({
        ...prev,
        transcript: [...transcriptRef.current],
      }));
    });

    // Transcription segment
    const unsubscribeSegment = socket.on('transcription:segment', (data) => {
      const segment: TranscriptionSegmentDisplay = {
        ...data.segment,
        displayText: data.segment.text,
        isFinal: true,
      };

      // Update or add segment - check by ID first, then by sequenceNumber to prevent duplicates
      const indexById = transcriptRef.current.findIndex(s => s.id === segment.id);
      if (indexById >= 0) {
        // Update existing segment
        transcriptRef.current[indexById] = segment;
      } else {
        // Check if segment with same sequenceNumber already exists (prevent duplicates)
        const indexBySeq = transcriptRef.current.findIndex(
          s => s.sequenceNumber === segment.sequenceNumber
        );
        if (indexBySeq >= 0) {
          // Update existing segment with same sequenceNumber
          transcriptRef.current[indexBySeq] = segment;
        } else {
          // Add new segment
          transcriptRef.current.push(segment);
        }
      }

      setRecordingState(prev => ({
        ...prev,
        transcript: [...transcriptRef.current],
      }));
    });

    // Session processing
    const unsubscribeProcessing = socket.on('session:processing', (data) => {
      console.log('[useRecordingSession] Processing:', data.progress);
      
      setRecordingState(prev => ({
        ...prev,
        status: RecordingStatus.PROCESSING,
        isProcessing: true,
        processingProgress: data.progress,
      }));
    });

    // Session completed
    const unsubscribeCompleted = socket.on('session:completed', (data: SessionCompletedData) => {
      console.log('[useRecordingSession] Session completed:', data.sessionId);
      
      setRecordingState(prev => ({
        ...prev,
        status: RecordingStatus.COMPLETED,
        isProcessing: false,
        summary: data.summary,
      }));

      setSessionMetadata(prev => prev ? {
        ...prev,
        endTime: Date.now(),
        duration: data.totalDuration,
        status: RecordingStatus.COMPLETED,
      } : null);
      
      // Keep session ID ref until reset (needed for potential retries)
    });

    // Transcription error
    const unsubscribeError = socket.on('transcription:error', (data) => {
      console.error('[useRecordingSession] Transcription error:', data.error);
      
      setRecordingState(prev => ({
        ...prev,
        status: RecordingStatus.ERROR,
        error: data.error,
      }));
    });

    // Cleanup
    return () => {
      unsubscribeCreated();
      unsubscribeStatus();
      unsubscribeTranscription();
      unsubscribeSegment();
      unsubscribeProcessing();
      unsubscribeCompleted();
      unsubscribeError();
    };
  }, [socket, audioRecorder, recordingState.sourceType]);

  // Update duration from audio recorder
  useEffect(() => {
    if (audioRecorder.state === AudioRecordingState.RECORDING || audioRecorder.state === AudioRecordingState.PAUSED) {
      const interval = setInterval(() => {
        // audioRecorder.duration is already in seconds (from getDuration())
        setRecordingState(prev => ({
          ...prev,
          duration: audioRecorder.duration,
        }));
      }, 100);

      return () => clearInterval(interval);
    }
  }, [audioRecorder.state, audioRecorder.duration]);

  // Auto-connect socket if enabled (only once on mount)
  // Note: useSocket hook already handles auto-connect, so we don't need to do it here
  // This effect is kept for backwards compatibility but should not trigger reconnects
  useEffect(() => {
    // The useSocket hook already handles initial connection
    // Only manually reconnect if explicitly requested and socket is not connected
    if (options.autoConnect === true && !socket.connected && !socket.reconnecting && !socket.socketError) {
      // Small delay to let useSocket hook attempt connection first
      const timeoutId = setTimeout(() => {
        if (!socket.connected) {
          socket.reconnect();
        }
      }, 500);
      
      return () => clearTimeout(timeoutId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  return {
    // State
    recordingState,
    sessionMetadata,
    audioLevel: audioRecorder.audioLevel,
    permission: audioRecorder.permission,
    browserSupport: audioRecorder.browserSupport,
    
    // Actions
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    resetRecording,
    setSourceType,
    
    // Socket state
    socketConnected: socket.connected,
    socketError: socket.socketError,
  };
}

