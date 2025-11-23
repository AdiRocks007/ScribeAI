export interface AudioRecorderConfig {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  chunkSize: number;
  mimeType: string;
}

export interface AudioChunk {
  data: ArrayBuffer;
  timestamp: number;
  sessionId: string;
  isLast?: boolean;
}

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  sessionId?: string;
}

export interface AudioProcessorOptions {
  onChunk: (chunk: AudioChunk) => void;
  onError: (error: Error) => void;
  onStateChange: (state: RecordingState) => void;
}
