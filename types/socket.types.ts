/**
 * Socket.io Type Definitions
 * Type-safe event definitions for WebSocket communication
 */

import { AudioSourceType } from './audio.types';

export enum SessionStatus {
  RECORDING = 'RECORDING',
  PAUSED = 'PAUSED',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum TranscriptionStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

// Client to Server Events
export interface ClientToServerEvents {
  'session:start': (data: SessionStartData) => void;
  'audio:chunk': (data: AudioChunkData) => void;
  'session:pause': (data: SessionActionData) => void;
  'session:resume': (data: SessionActionData) => void;
  'session:stop': (data: SessionActionData) => void;
  'ping': () => void;
}

// Server to Client Events
export interface ServerToClientEvents {
  'session:created': (data: SessionCreatedData) => void;
  'session:status': (data: SessionStatusData) => void;
  'session:processing': (data: SessionProcessingData) => void;
  'session:completed': (data: SessionCompletedData) => void;
  'transcription:update': (data: TranscriptionUpdateData) => void;
  'transcription:segment': (data: TranscriptionSegmentData) => void;
  'transcription:error': (data: TranscriptionErrorData) => void;
  'error': (data: ErrorData) => void;
  'pong': () => void;
}

// Inter-server Events (for horizontal scaling)
export interface InterServerEvents {
  'session:broadcast': (data: any) => void;
}

// Socket Data (attached to socket instance)
export interface SocketData {
  userId: string;
  sessionId?: string;
  authenticated: boolean;
}

// Event Payload Types

export interface SessionStartData {
  sourceType: AudioSourceType;
  title?: string;
  description?: string;
}

export interface SessionCreatedData {
  sessionId: string;
  status: SessionStatus;
  startTime: number;
}

export interface SessionActionData {
  sessionId: string;
}

export interface SessionStatusData {
  sessionId: string;
  status: SessionStatus;
  message?: string;
  timestamp: number;
}

export interface SessionProcessingData {
  sessionId: string;
  progress: number; // 0-100
  message: string;
}

export interface SessionCompletedData {
  sessionId: string;
  summary: SessionSummary;
  downloadUrl?: string;
  transcriptionId: string;
  totalDuration: number;
  wordCount: number;
}

export interface AudioChunkData {
  sessionId: string;
  chunk: string; // Base64 encoded audio
  sequenceNumber: number;
  timestamp: number;
  duration: number;
  size: number;
}

export interface TranscriptionUpdateData {
  sessionId: string;
  text: string;
  timestamp: number;
  isFinal: boolean;
}

export interface TranscriptionSegmentData {
  sessionId: string;
  segment: TranscriptionSegment;
}

export interface TranscriptionSegment {
  id: string;
  sequenceNumber: number;
  text: string;
  startTime: number;
  endTime: number;
  confidence: number;
  speakerLabel?: string;
}

export interface TranscriptionErrorData {
  sessionId: string;
  error: string;
  code: string;
  retryable: boolean;
}

export interface ErrorData {
  message: string;
  code: string;
  details?: any;
}

export interface SessionSummary {
  summaryText: string;
  keyPoints: string[];
  actionItems: string[];
  sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  participantCount?: number;
  dominantSpeaker?: string;
}

// Authentication
export interface AuthPayload {
  token: string;
  userId: string;
}

// Connection State
export interface ConnectionState {
  connected: boolean;
  authenticated: boolean;
  sessionId?: string;
  reconnecting: boolean;
  reconnectAttempts: number;
}

// Socket Error Codes
export enum SocketErrorCode {
  AUTHENTICATION_FAILED = 'AUTHENTICATION_FAILED',
  SESSION_NOT_FOUND = 'SESSION_NOT_FOUND',
  INVALID_AUDIO_CHUNK = 'INVALID_AUDIO_CHUNK',
  TRANSCRIPTION_FAILED = 'TRANSCRIPTION_FAILED',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  SERVER_ERROR = 'SERVER_ERROR',
  INVALID_EVENT = 'INVALID_EVENT',
}
