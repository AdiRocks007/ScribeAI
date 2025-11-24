/**
 * Socket Event Definitions
 * Centralized event name constants and type mappings
 */

// Client to Server Event Names
export const ClientEvents = {
  SESSION_START: 'session:start',
  AUDIO_CHUNK: 'audio:chunk',
  SESSION_PAUSE: 'session:pause',
  SESSION_RESUME: 'session:resume',
  SESSION_STOP: 'session:stop',
  PING: 'ping',
} as const;

// Server to Client Event Names
export const ServerEvents = {
  SESSION_CREATED: 'session:created',
  SESSION_STATUS: 'session:status',
  SESSION_PROCESSING: 'session:processing',
  SESSION_COMPLETED: 'session:completed',
  TRANSCRIPTION_UPDATE: 'transcription:update',
  TRANSCRIPTION_SEGMENT: 'transcription:segment',
  TRANSCRIPTION_ERROR: 'transcription:error',
  ERROR: 'error',
  PONG: 'pong',
} as const;

// Event name type unions
export type ClientEventName = typeof ClientEvents[keyof typeof ClientEvents];
export type ServerEventName = typeof ServerEvents[keyof typeof ServerEvents];

