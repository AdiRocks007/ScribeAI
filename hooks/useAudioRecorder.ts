/**
 * useAudioRecorder Hook
 * React hook for audio recording with state management
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { AudioRecorder } from '@/lib/audio/recorder';
import { StreamHandler } from '@/lib/audio/stream-handler';
import {
  AudioSourceType,
  RecordingState,
  AudioChunk,
  AudioRecorderError,
  AudioErrorCode,
  BrowserSupport,
} from '@/types/audio.types';

interface UseAudioRecorderOptions {
  sourceType: AudioSourceType;
  onChunk?: (chunk: AudioChunk) => void;
  onError?: (error: AudioRecorderError) => void;
  autoCleanup?: boolean;
}

export function useAudioRecorder(options: UseAudioRecorderOptions) {
  const [state, setState] = useState<RecordingState>(RecordingState.IDLE);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<AudioRecorderError | null>(null);
  const [permission, setPermission] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  const [audioLevel, setAudioLevel] = useState(0);

  const recorderRef = useRef<AudioRecorder | null>(null);
  const streamHandlerRef = useRef<StreamHandler | null>(null);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioLevelIntervalRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Check browser support
   */
  const checkBrowserSupport = useCallback((): BrowserSupport => {
    return {
      mediaRecorder: typeof MediaRecorder !== 'undefined',
      getUserMedia: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      getDisplayMedia: !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia),
      webm: MediaRecorder.isTypeSupported('audio/webm'),
      opus: MediaRecorder.isTypeSupported('audio/webm;codecs=opus'),
      audioContext: typeof AudioContext !== 'undefined' || typeof (window as any).webkitAudioContext !== 'undefined',
    };
  }, []);

  /**
   * Request permissions for audio capture
   */
  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      const streamHandler = new StreamHandler(options.sourceType);
      const stream = await streamHandler.requestStream();
      
      // Cleanup test stream
      streamHandler.stop();
      
      setPermission('granted');
      return true;
    } catch (error) {
      if (error instanceof AudioRecorderError && error.code === AudioErrorCode.PERMISSION_DENIED) {
        setPermission('denied');
      }
      setError(error as AudioRecorderError);
      return false;
    }
  }, [options.sourceType]);

  /**
   * Start recording
   */
  const startRecording = useCallback(async () => {
    try {
      // Create stream handler
      const streamHandler = new StreamHandler(options.sourceType, {
        onStreamLost: () => {
          console.warn('[useAudioRecorder] Stream lost');
          setError(new AudioRecorderError(
            'Audio stream lost',
            AudioErrorCode.STREAM_ENDED
          ));
        },
        onStreamRestored: (stream) => {
          console.log('[useAudioRecorder] Stream restored');
          // Restart recorder with new stream
          if (recorderRef.current) {
            recorderRef.current.cleanup();
          }
          const recorder = new AudioRecorder(stream, {
            sourceType: options.sourceType,
            onChunk: handleChunk,
            onStateChange: setState,
            onError: handleError,
          });
          recorderRef.current = recorder;
          recorder.start();
        },
      });

      streamHandlerRef.current = streamHandler;
      const stream = await streamHandler.requestStream();

      // Create recorder
      const recorder = new AudioRecorder(stream, {
        sourceType: options.sourceType,
        onChunk: handleChunk,
        onStateChange: setState,
        onError: handleError,
      });

      recorderRef.current = recorder;
      recorder.start();

      // Start duration tracker
      startDurationTracking();
      
      // Start audio level monitoring
      startAudioLevelMonitoring();

      setPermission('granted');
    } catch (error) {
      handleError(error as AudioRecorderError);
    }
  }, [options.sourceType, options.onChunk, options.onError]);

  /**
   * Pause recording
   */
  const pauseRecording = useCallback(() => {
    recorderRef.current?.pause();
    stopDurationTracking();
    stopAudioLevelMonitoring();
  }, []);

  /**
   * Resume recording
   */
  const resumeRecording = useCallback(() => {
    recorderRef.current?.resume();
    startDurationTracking();
    startAudioLevelMonitoring();
  }, []);

  /**
   * Stop recording
   */
  const stopRecording = useCallback(() => {
    recorderRef.current?.stop();
    stopDurationTracking();
    stopAudioLevelMonitoring();
  }, []);

  /**
   * Handle audio chunk
   */
  const handleChunk = useCallback((chunk: AudioChunk) => {
    console.log(`[useAudioRecorder] Chunk #${chunk.sequenceNumber} received`);
    
    if (options.onChunk) {
      options.onChunk(chunk);
    }
  }, [options.onChunk]);

  /**
   * Handle error
   */
  const handleError = useCallback((error: AudioRecorderError) => {
    console.error('[useAudioRecorder] Error:', error);
    setError(error);
    
    if (options.onError) {
      options.onError(error);
    }
  }, [options.onError]);

  /**
   * Start duration tracking
   */
  const startDurationTracking = useCallback(() => {
    stopDurationTracking();
    
    durationIntervalRef.current = setInterval(() => {
      const recorder = recorderRef.current;
      if (recorder) {
        setDuration(recorder.getDuration());
      }
    }, 100); // Update every 100ms
  }, []);

  /**
   * Stop duration tracking
   */
  const stopDurationTracking = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }
  }, []);

  /**
   * Start audio level monitoring
   */
  const startAudioLevelMonitoring = useCallback(() => {
    stopAudioLevelMonitoring();
    
    audioLevelIntervalRef.current = setInterval(async () => {
      const streamHandler = streamHandlerRef.current;
      if (streamHandler && streamHandler.isActive()) {
        const level = await streamHandler.getAudioLevel();
        setAudioLevel(level);
      }
    }, 100); // Update every 100ms
  }, []);

  /**
   * Stop audio level monitoring
   */
  const stopAudioLevelMonitoring = useCallback(() => {
    if (audioLevelIntervalRef.current) {
      clearInterval(audioLevelIntervalRef.current);
      audioLevelIntervalRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (options.autoCleanup !== false) {
        stopDurationTracking();
        stopAudioLevelMonitoring();
        recorderRef.current?.cleanup();
        streamHandlerRef.current?.stop();
      }
    };
  }, [options.autoCleanup]);

  return {
    state,
    duration,
    error,
    permission,
    audioLevel,
    browserSupport: checkBrowserSupport(),
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    requestPermission,
  };
}

