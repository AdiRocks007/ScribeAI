export interface ServerToClientEvents {
  transcriptionUpdate: (data: {
    sessionId: string;
    transcript: string;
    confidence: number;
    timestamp: number;
  }) => void;

  sessionStatusUpdate: (data: {
    sessionId: string;
    status: 'RECORDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  }) => void;

  error: (data: { message: string; code?: string; sessionId?: string }) => void;
}

export interface ClientToServerEvents {
  joinSession: (sessionId: string) => void;
  leaveSession: (sessionId: string) => void;

  audioChunk: (data: {
    sessionId: string;
    chunk: string; // Base64 encoded
    timestamp: number;
    isLast?: boolean;
  }) => void;

  startRecording: (data: {
    sessionId: string;
    config: {
      sampleRate: number;
      channels: number;
      mimeType: string;
    };
  }) => void;

  stopRecording: (sessionId: string) => void;
}

export interface InterServerEvents {
  // For scaling across multiple server instances
}

export interface SocketData {
  userId?: string;
  sessionId?: string;
}
