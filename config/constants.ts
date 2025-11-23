export const APP_CONFIG = {
  name: 'ScribeAI',
  description: 'Enterprise-grade AI-powered meeting transcription platform',
  version: '0.1.0',
} as const;

export const AUDIO_CONFIG = {
  sampleRate: 16000,
  channels: 1,
  bitsPerSample: 16,
  chunkSize: 4096,
  maxDuration: 3600, // 1 hour in seconds
  supportedMimeTypes: ['audio/webm', 'audio/mp4', 'audio/wav', 'audio/ogg'],
} as const;

export const SOCKET_CONFIG = {
  url: process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001',
  options: {
    transports: ['websocket', 'polling'],
    timeout: 20000,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  },
} as const;

export const GEMINI_CONFIG = {
  model: 'gemini-1.5-flash',
  maxTokens: 8192,
  temperature: 0.1,
  topP: 0.8,
  topK: 40,
} as const;

export const DATABASE_CONFIG = {
  maxConnections: 10,
  connectionTimeout: 30000,
} as const;
