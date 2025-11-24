/**
 * StreamHandler Class
 * Manages MediaStream lifecycle for microphone and tab sharing
 */

import {
  AudioSourceType,
  AudioRecorderError,
  AudioErrorCode,
  MICROPHONE_CONSTRAINTS,
  TAB_SHARE_CONSTRAINTS,
} from '@/types/audio.types';

export class StreamHandler {
  private stream: MediaStream | null = null;
  private sourceType: AudioSourceType;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 3;
  private reconnectDelay = 1000; // 1 second

  private onStreamLost?: () => void;
  private onStreamRestored?: (stream: MediaStream) => void;

  constructor(
    sourceType: AudioSourceType,
    callbacks?: {
      onStreamLost?: () => void;
      onStreamRestored?: (stream: MediaStream) => void;
    }
  ) {
    this.sourceType = sourceType;
    this.onStreamLost = callbacks?.onStreamLost;
    this.onStreamRestored = callbacks?.onStreamRestored;
  }

  /**
   * Request media stream based on source type
   */
  public async requestStream(): Promise<MediaStream> {
    try {
      const stream = this.sourceType === AudioSourceType.MICROPHONE
        ? await this.getUserMediaStream()
        : await this.getDisplayMediaStream();

      this.stream = stream;
      this.setupStreamMonitoring(stream);
      this.reconnectAttempts = 0; // Reset on successful connection

      console.log(`[StreamHandler] Stream acquired: ${this.sourceType}`);
      return stream;
    } catch (error) {
      throw this.handleStreamError(error as Error);
    }
  }

  /**
   * Get microphone stream using getUserMedia
   */
  private async getUserMediaStream(): Promise<MediaStream> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new AudioRecorderError(
        'getUserMedia is not supported in this browser',
        AudioErrorCode.UNSUPPORTED_BROWSER
      );
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: MICROPHONE_CONSTRAINTS,
        video: false,
      });

      console.log('[StreamHandler] Microphone stream acquired');
      return stream;
    } catch (error: any) {
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        throw new AudioRecorderError(
          'Microphone permission denied',
          AudioErrorCode.PERMISSION_DENIED,
          error
        );
      }
      if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        throw new AudioRecorderError(
          'No microphone found',
          AudioErrorCode.DEVICE_NOT_FOUND,
          error
        );
      }
      throw error;
    }
  }

  /**
   * Get tab share stream using getDisplayMedia
   */
  private async getDisplayMediaStream(): Promise<MediaStream> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      throw new AudioRecorderError(
        'getDisplayMedia is not supported in this browser',
        AudioErrorCode.UNSUPPORTED_BROWSER
      );
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia(TAB_SHARE_CONSTRAINTS);

      // Verify audio track exists
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        stream.getTracks().forEach(track => track.stop());
        throw new AudioRecorderError(
          'No audio track in shared tab. Make sure to check "Share tab audio" in the dialog.',
          AudioErrorCode.NO_AUDIO_TRACK
        );
      }

      console.log('[StreamHandler] Tab share stream acquired');
      return stream;
    } catch (error: any) {
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        throw new AudioRecorderError(
          'Tab sharing permission denied',
          AudioErrorCode.PERMISSION_DENIED,
          error
        );
      }
      throw error;
    }
  }

  /**
   * Setup monitoring for stream track loss
   */
  private setupStreamMonitoring(stream: MediaStream): void {
    const audioTracks = stream.getAudioTracks();

    audioTracks.forEach(track => {
      track.onended = () => {
        console.warn('[StreamHandler] Audio track ended');
        this.handleTrackLoss();
      };

      track.onmute = () => {
        console.warn('[StreamHandler] Audio track muted');
      };

      track.onunmute = () => {
        console.log('[StreamHandler] Audio track unmuted');
      };
    });

    // Monitor video track for tab share (user closed share dialog)
    if (this.sourceType === AudioSourceType.TAB_SHARE) {
      const videoTracks = stream.getVideoTracks();
      videoTracks.forEach(track => {
        track.onended = () => {
          console.warn('[StreamHandler] Tab share stopped by user');
          this.handleTrackLoss();
        };
      });
    }
  }

  /**
   * Handle track loss with auto-reconnect logic
   */
  private async handleTrackLoss(): Promise<void> {
    console.log(`[StreamHandler] Track lost, attempt ${this.reconnectAttempts + 1}/${this.maxReconnectAttempts}`);

    if (this.onStreamLost) {
      this.onStreamLost();
    }

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('[StreamHandler] Max reconnect attempts reached');
      return;
    }

    this.reconnectAttempts++;

    // Wait before reconnecting
    await new Promise(resolve => setTimeout(resolve, this.reconnectDelay));

    try {
      const newStream = await this.requestStream();
      
      if (this.onStreamRestored) {
        this.onStreamRestored(newStream);
      }
      
      console.log('[StreamHandler] Stream restored successfully');
    } catch (error) {
      console.error('[StreamHandler] Reconnect failed:', error);
      
      // Try again if we haven't hit max attempts
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.handleTrackLoss();
      }
    }
  }

  /**
   * Handle stream errors
   */
  private handleStreamError(error: Error): AudioRecorderError {
    console.error('[StreamHandler] Stream error:', error);

    if (error instanceof AudioRecorderError) {
      return error;
    }

    return new AudioRecorderError(
      `Failed to acquire ${this.sourceType} stream`,
      AudioErrorCode.RECORDING_FAILED,
      error
    );
  }

  /**
   * Get available audio devices
   */
  public static async getAudioDevices(): Promise<MediaDeviceInfo[]> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
      return [];
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter(device => device.kind === 'audioinput');
    } catch (error) {
      console.error('[StreamHandler] Failed to enumerate devices:', error);
      return [];
    }
  }

  /**
   * Check if audio track is active
   */
  public isActive(): boolean {
    if (!this.stream) return false;
    
    const audioTracks = this.stream.getAudioTracks();
    return audioTracks.some(track => track.readyState === 'live' && track.enabled);
  }

  /**
   * Get current stream
   */
  public getStream(): MediaStream | null {
    return this.stream;
  }

  /**
   * Stop and cleanup stream
   */
  public stop(): void {
    if (this.stream) {
      console.log('[StreamHandler] Stopping stream');
      this.stream.getTracks().forEach(track => {
        track.stop();
      });
      this.stream = null;
    }
  }

  /**
   * Get audio level (volume) from stream
   */
  public async getAudioLevel(): Promise<number> {
    if (!this.stream) return 0;

    try {
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(this.stream);
      
      source.connect(analyser);
      analyser.fftSize = 256;
      
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      analyser.getByteFrequencyData(dataArray);
      
      // Calculate average volume
      const sum = dataArray.reduce((acc, val) => acc + val, 0);
      const average = sum / bufferLength;
      
      // Cleanup
      source.disconnect();
      audioContext.close();
      
      // Return as percentage (0-100)
      return (average / 255) * 100;
    } catch (error) {
      console.error('[StreamHandler] Failed to get audio level:', error);
      return 0;
    }
  }
}

