import { z } from 'zod';

export const createSessionSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title too long'),
  description: z.string().optional(),
});

export const updateSessionSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(100, 'Title too long')
    .optional(),
  description: z.string().optional(),
  transcript: z.string().optional(),
  summary: z.string().optional(),
  duration: z.number().positive().optional(),
  status: z.enum(['RECORDING', 'PROCESSING', 'COMPLETED', 'FAILED']).optional(),
});

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;
