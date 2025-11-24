/**
 * Audio Type Definitions
 * Types for audio sources and processing
 */

export enum AudioSourceType {
  MICROPHONE = 'MICROPHONE',
  TAB_SHARE = 'TAB_SHARE',
  UPLOAD = 'UPLOAD',
}

export enum RecordingState {
  IDLE = 'IDLE',
  RECORDING = 'RECORDING',
  PAUSED = 'PAUSED',
  STOPPED = 'STOPPED',
  ERROR = 'ERROR',
}

export enum AudioErrorCode {
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  NO_AUDIO_TRACK = 'NO_AUDIO_TRACK',
  DEVICE_NOT_FOUND = 'DEVICE_NOT_FOUND',
  UNSUPPORTED_BROWSER = 'UNSUPPORTED_BROWSER',
  STREAM_ENDED = 'STREAM_ENDED',
  RECORDING_FAILED = 'RECORDING_FAILED',
  INVALID_STATE = 'INVALID_STATE',
  CHUNK_ERROR = 'CHUNK_ERROR',
}

export class AudioRecorderError extends Error {
  constructor(
    message: string,
    public code: AudioErrorCode,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'AudioRecorderError';
    Object.setPrototypeOf(this, AudioRecorderError.prototype);
  }
}

export interface AudioMetadata {
  duration: number; // seconds
  sampleRate: number; // Hz
  channels: number; // 1 = mono, 2 = stereo
  bitDepth?: number; // bits
  codec?: string; // e.g., 'opus', 'pcm'
}

export interface AudioChunk {
  data: ArrayBuffer;
  timestamp: number;
  duration: number;
  sequenceNumber: number;
}

export interface AudioRecordingOptions {
  mimeType?: string; // e.g., 'audio/webm;codecs=opus'
  audioBitsPerSecond?: number;
  echoCancellation?: boolean;
  noiseSuppression?: boolean;
  autoGainControl?: boolean;
}

export interface BrowserSupport {
  mediaRecorder: boolean;
  getUserMedia: boolean;
  getDisplayMedia: boolean;
  webm: boolean;
  opus: boolean;
  audioContext: boolean;
}

export interface RecorderConfig {
  mimeType: string;
  audioBitsPerSecond?: number;
  sampleRate?: number;
  channels?: number;
  chunkDuration?: number; // Duration in milliseconds between chunks
}

export interface AudioRecorderOptions {
  sourceType: AudioSourceType;
  config?: Partial<RecorderConfig>;
  onChunk?: (chunk: AudioChunk) => void;
  onStateChange?: (state: RecordingState) => void;
  onError?: (error: AudioRecorderError) => void;
}

export interface RecorderMetadata {
  startTime: number;
  endTime?: number;
  totalDuration: number;
  chunkCount: number;
  state: RecordingState;
}

export const OPTIMAL_RECORDER_CONFIG: RecorderConfig = {
  mimeType: 'audio/webm;codecs=opus',
  audioBitsPerSecond: 128000,
  sampleRate: 16000,
  channels: 1,
  chunkDuration: 1000, // 1 second chunks for real-time transcription
};

export const MICROPHONE_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
  sampleRate: 16000,
  channelCount: 1,
};

export const TAB_SHARE_CONSTRAINTS: MediaStreamConstraints = {
  audio: true,
  video: true,
};
