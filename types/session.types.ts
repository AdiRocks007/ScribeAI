export interface Session {
  id: string;
  title: string;
  description?: string;
  audioUrl?: string;
  transcript?: string;
  summary?: string;
  duration?: number;
  status: SessionStatus;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
}

export enum SessionStatus {
  RECORDING = 'RECORDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export interface SessionWithUser extends Session {
  user: {
    id: string;
    email: string;
    name?: string;
  };
}
