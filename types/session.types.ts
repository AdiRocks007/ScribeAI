import { SessionStatus, SourceType, Sentiment } from '@prisma/client';

export interface RecordingSession {
  id: string;
  userId: string;
  title: string;
  description?: string;
  status: SessionStatus;
  sourceType: SourceType;
  duration?: number;
  startedAt?: Date;
  endedAt?: Date;
  audioMetadata?: any;
  audioUrl?: string;
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  transcriptionSegments?: TranscriptionSegment[];
  summary?: SessionSummary;
  user?: {
    id: string;
    email: string;
    name?: string;
  };
}

export interface TranscriptionSegment {
  id: string;
  sessionId: string;
  sequenceNumber: number;
  startTime: number;
  endTime: number;
  text: string;
  confidence: number;
  speakerLabel?: string;
  rawResponse?: any;
  createdAt: Date;
}

export interface SessionSummary {
  id: string;
  sessionId: string;
  summaryText: string;
  keyPoints: string[];
  actionItems: string[];
  participantCount?: number;
  dominantSpeaker?: string;
  sentiment: Sentiment;
  generatedAt: Date;
}

export { SessionStatus, SourceType, Sentiment };

export interface SessionWithUser extends RecordingSession {
  user: {
    id: string;
    email: string;
    name?: string;
  };
}

export interface SessionListResponse {
  sessions: RecordingSession[];
  total: number;
  limit: number;
  offset: number;
}
