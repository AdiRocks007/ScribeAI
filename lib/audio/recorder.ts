/**
 * AudioRecorder Class
 * Handles MediaRecorder lifecycle, chunking, and state management
 */

import {
  AudioChunk,
  AudioRecorderError,
  AudioRecorderOptions,
  AudioErrorCode,
  RecordingState,
  RecorderConfig,
  OPTIMAL_RECORDER_CONFIG,
  RecorderMetadata,
} from '@/types/audio.types';
import { AudioChunker } from './chunker';

export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private state: RecordingState = RecordingState.IDLE;
  private config: RecorderConfig;
  private chunkSequence = 0;
  private startTime: number = 0;
  private pausedTime: number = 0;
  private totalPausedDuration: number = 0;
  private chunkTimer: NodeJS.Timeout | null = null;

  private onChunk?: (chunk: AudioChunk) => void;
  private onStateChange?: (state: RecordingState) => void;
  private onError?: (error: AudioRecorderError) => void;

  constructor(
    stream: MediaStream,
    options: AudioRecorderOptions
  ) {
    this.stream = stream;
    this.config = { ...OPTIMAL_RECORDER_CONFIG, ...options.config };
    this.onChunk = options.onChunk;
    this.onStateChange = options.onStateChange;
    this.onError = options.onError;

    this.validateConfig();
  }

  /**
   * Validate recorder configuration
   */
  private validateConfig(): void {
    if (!MediaRecorder.isTypeSupported(this.config.mimeType)) {
      const fallback = 'audio/webm';
      console.warn(`MIME type ${this.config.mimeType} not supported, falling back to ${fallback}`);
      this.config.mimeType = fallback;
    }
  }

  /**
   * Initialize MediaRecorder with optimal settings
   */
  private initializeRecorder(): void {
    if (!this.stream) {
      throw new AudioRecorderError(
        'No media stream available',
        AudioErrorCode.NO_AUDIO_TRACK
      );
    }

    try {
      this.mediaRecorder = new MediaRecorder(this.stream, {
        mimeType: this.config.mimeType,
        audioBitsPerSecond: this.config.audioBitsPerSecond,
      });

      this.setupEventListeners();
    } catch (error) {
      throw new AudioRecorderError(
        'Failed to initialize MediaRecorder',
        AudioErrorCode.RECORDING_FAILED,
        error as Error
      );
    }
  }

  /**
   * Setup MediaRecorder event listeners
   */
  private setupEventListeners(): void {
    if (!this.mediaRecorder) return;

    this.mediaRecorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        this.chunks.push(event.data);
        this.processChunk(event.data).catch(err => {
          console.error('[AudioRecorder] Error processing chunk:', err);
          this.handleError(new AudioRecorderError(
            'Failed to process audio chunk',
            AudioErrorCode.CHUNK_ERROR,
            err as Error
          ));
        });
      }
    };

    this.mediaRecorder.onstart = () => {
      console.log('[AudioRecorder] Recording started');
      this.startTime = Date.now();
      this.updateState(RecordingState.RECORDING);
    };

    this.mediaRecorder.onpause = () => {
      console.log('[AudioRecorder] Recording paused');
      this.pausedTime = Date.now();
      this.updateState(RecordingState.PAUSED);
      this.stopChunkTimer();
    };

    this.mediaRecorder.onresume = () => {
      console.log('[AudioRecorder] Recording resumed');
      this.totalPausedDuration += Date.now() - this.pausedTime;
      this.updateState(RecordingState.RECORDING);
      this.startChunkTimer();
    };

    this.mediaRecorder.onstop = () => {
      console.log('[AudioRecorder] Recording stopped');
      this.updateState(RecordingState.STOPPED);
      this.stopChunkTimer();
    };

    this.mediaRecorder.onerror = (event: Event) => {
      const error = new AudioRecorderError(
        'MediaRecorder error occurred',
        AudioErrorCode.RECORDING_FAILED,
        event as any
      );
      console.error('[AudioRecorder] Error:', error);
      this.handleError(error);
    };

    // Monitor stream track ended
    this.stream?.getAudioTracks().forEach(track => {
      track.onended = () => {
        const error = new AudioRecorderError(
          'Audio track ended unexpectedly',
          AudioErrorCode.STREAM_ENDED
        );
        console.error('[AudioRecorder] Track ended:', error);
        this.handleError(error);
      };
    });
  }

  /**
   * Start recording
   */
  public start(): void {
    if (this.state === RecordingState.RECORDING) {
      console.warn('[AudioRecorder] Already recording');
      return;
    }

    if (!this.mediaRecorder) {
      this.initializeRecorder();
    }

    try {
      // Request data every chunk duration
      this.mediaRecorder?.start();
      this.startChunkTimer();
    } catch (error) {
      throw new AudioRecorderError(
        'Failed to start recording',
        AudioErrorCode.RECORDING_FAILED,
        error as Error
      );
    }
  }

  /**
   * Start chunk timer to request data at intervals
   */
  private startChunkTimer(): void {
    this.stopChunkTimer(); // Clear any existing timer
    
    this.chunkTimer = setInterval(() => {
      if (this.mediaRecorder?.state === 'recording') {
        console.log(`[AudioRecorder] Requesting chunk at ${Date.now()}`);
        this.mediaRecorder.requestData();
      }
    }, this.config.chunkDuration);
  }

  /**
   * Stop chunk timer
   */
  private stopChunkTimer(): void {
    if (this.chunkTimer) {
      clearInterval(this.chunkTimer);
      this.chunkTimer = null;
    }
  }

  /**
   * Pause recording
   */
  public pause(): void {
    if (this.state !== RecordingState.RECORDING) {
      console.warn('[AudioRecorder] Cannot pause, not recording');
      return;
    }

    try {
      this.mediaRecorder?.pause();
    } catch (error) {
      throw new AudioRecorderError(
        'Failed to pause recording',
        AudioErrorCode.INVALID_STATE,
        error as Error
      );
    }
  }

  /**
   * Resume recording
   */
  public resume(): void {
    if (this.state !== RecordingState.PAUSED) {
      console.warn('[AudioRecorder] Cannot resume, not paused');
      return;
    }

    try {
      this.mediaRecorder?.resume();
    } catch (error) {
      throw new AudioRecorderError(
        'Failed to resume recording',
        AudioErrorCode.INVALID_STATE,
        error as Error
      );
    }
  }

  /**
   * Stop recording
   */
  public stop(): void {
    if (this.state === RecordingState.IDLE || this.state === RecordingState.STOPPED) {
      console.warn('[AudioRecorder] Already stopped');
      return;
    }

    try {
      this.stopChunkTimer();
      this.mediaRecorder?.stop();
    } catch (error) {
      throw new AudioRecorderError(
        'Failed to stop recording',
        AudioErrorCode.RECORDING_FAILED,
        error as Error
      );
    }
  }

  /**
   * Process audio chunk
   */
  private async processChunk(blob: Blob): Promise<void> {
    const duration = Date.now() - this.startTime - this.totalPausedDuration;
    
    // Convert Blob to ArrayBuffer
    const arrayBuffer = await AudioChunker.blobToArrayBuffer(blob);
    
    const chunk: AudioChunk = {
      data: arrayBuffer,
      timestamp: Date.now(),
      sequenceNumber: this.chunkSequence++,
      duration: duration,
    };

    console.log(`[AudioRecorder] Chunk #${chunk.sequenceNumber} ready (${(blob.size / 1024).toFixed(2)} KB, ${(duration / 1000).toFixed(1)}s)`);

    if (this.onChunk) {
      this.onChunk(chunk);
    }
  }

  /**
   * Get recording metadata
   */
  public getMetadata(): RecorderMetadata {
    const duration = this.state === RecordingState.STOPPED
      ? (this.startTime ? Date.now() - this.startTime - this.totalPausedDuration : 0)
      : 0;

    return {
      startTime: this.startTime,
      endTime: this.state === RecordingState.STOPPED ? Date.now() : undefined,
      totalDuration: duration,
      chunkCount: this.chunkSequence,
      state: this.state,
    };
  }

  /**
   * Update state and notify listeners
   */
  private updateState(newState: RecordingState): void {
    this.state = newState;
    if (this.onStateChange) {
      this.onStateChange(newState);
    }
  }

  /**
   * Handle errors
   */
  private handleError(error: AudioRecorderError): void {
    this.updateState(RecordingState.ERROR);
    if (this.onError) {
      this.onError(error);
    }
  }

  /**
   * Get current state
   */
  public getState(): RecordingState {
    return this.state;
  }

  /**
   * Get all chunks as single blob
   */
  public getRecording(): Blob | null {
    if (this.chunks.length === 0) {
      return null;
    }
    return new Blob(this.chunks, { type: this.config.mimeType });
  }

  /**
   * Clean up resources
   */
  public cleanup(): void {
    console.log('[AudioRecorder] Cleaning up resources');
    
    this.stopChunkTimer();
    
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }

    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }

    this.mediaRecorder = null;
    this.chunks = [];
    this.chunkSequence = 0;
    this.updateState(RecordingState.IDLE);
  }

  /**
   * Get recording duration in seconds
   */
  public getDuration(): number {
    if (!this.startTime) return 0;
    
    const currentTime = this.state === RecordingState.STOPPED ? 
      (this.startTime + this.totalPausedDuration) : Date.now();
    
    // Return duration in seconds (convert from milliseconds)
    return Math.floor((currentTime - this.startTime - this.totalPausedDuration) / 1000);
  }
}

