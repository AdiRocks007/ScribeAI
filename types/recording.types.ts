/**
 * Recording Types
 * Type definitions for recording interface and state management
 */

import { AudioSourceType } from './audio.types';
import { SessionStatus, TranscriptionSegment, SessionSummary } from './socket.types';

export enum RecordingStatus {
  IDLE = 'IDLE',
  RECORDING = 'RECORDING',
  PAUSED = 'PAUSED',
  STOPPING = 'STOPPING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

export interface TranscriptionSegmentDisplay extends TranscriptionSegment {
  displayText: string;
  isFinal: boolean;
}

export interface SessionMetadata {
  sessionId: string;
  sourceType: AudioSourceType;
  startTime: number;
  endTime?: number;
  duration: number;
  status: RecordingStatus;
  title?: string;
  description?: string;
}

export interface RecordingState {
  status: RecordingStatus;
  sessionId?: string;
  sourceType: AudioSourceType;
  duration: number; // seconds
  transcript: TranscriptionSegmentDisplay[];
  error?: string;
  summary?: SessionSummary;
  isProcessing: boolean;
  processingProgress?: number;
}

export interface RecordingActions {
  startRecording: (sourceType: AudioSourceType, title?: string) => Promise<void>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopRecording: () => Promise<void>;
  resetRecording: () => void;
  setSourceType: (sourceType: AudioSourceType) => void;
}

