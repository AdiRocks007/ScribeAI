import { z } from 'zod';

export const audioChunkSchema = z.object({
  sessionId: z.string().cuid(),
  chunk: z.instanceof(ArrayBuffer),
  timestamp: z.number(),
  isLast: z.boolean().default(false),
});

export const transcriptionRequestSchema = z.object({
  sessionId: z.string().cuid(),
  audioData: z.string(), // Base64 encoded audio
  mimeType: z.string().default('audio/webm'),
});

export const transcriptionResponseSchema = z.object({
  sessionId: z.string().cuid(),
  transcript: z.string(),
  confidence: z.number().min(0).max(1),
  timestamp: z.number(),
});

export type AudioChunk = z.infer<typeof audioChunkSchema>;
export type TranscriptionRequest = z.infer<typeof transcriptionRequestSchema>;
export type TranscriptionResponse = z.infer<typeof transcriptionResponseSchema>;
