/**
 * Session Service
 * CRUD operations for sessions via Prisma
 */

import { PrismaClient, SessionStatus, AuditAction, Sentiment, SourceType } from '@prisma/client';
import { SessionSummary } from '../../types/socket.types';
import { AudioSourceType } from '../../types/audio.types';

const prisma = new PrismaClient();

// Convert AudioSourceType to Prisma SourceType
function convertSourceType(sourceType: string | AudioSourceType): SourceType {
  switch (sourceType) {
    case AudioSourceType.MICROPHONE:
    case 'MICROPHONE':
      return SourceType.MICROPHONE;
    case AudioSourceType.TAB_SHARE:
    case 'TAB_SHARE':
      return SourceType.TAB_SHARE;
    case AudioSourceType.UPLOAD:
    case 'UPLOAD':
      return SourceType.UPLOAD;
    default:
      return SourceType.MICROPHONE;
  }
}

export class SessionService {
  /**
   * Create a new session
   */
  async createSession(userId: string, data: {
    title?: string;
    sourceType?: string | SourceType | AudioSourceType;
    ipAddress?: string;
    userAgent?: string;
  }) {
    try {
      const session = await prisma.recordingSession.create({
        data: {
          userId,
          title: data.title || `Recording ${new Date().toLocaleString()}`,
          sourceType: data.sourceType ? convertSourceType(data.sourceType) : SourceType.MICROPHONE,
          status: SessionStatus.RECORDING,
          startedAt: new Date(),
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
        },
      });

      // Create audit log
      await this.createAuditLog({
        userId,
        sessionId: session.id,
        action: AuditAction.CREATED,
        metadata: { sourceType: data.sourceType },
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      });

      console.log(`[SessionService] Created session ${session.id} for user ${userId}`);
      return session;
    } catch (error) {
      console.error('[SessionService] Error creating session:', error);
      throw error;
    }
  }

  /**
   * Get session by ID
   */
  async getSession(sessionId: string) {
    try {
      return await prisma.recordingSession.findUnique({
        where: { id: sessionId },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
          transcriptionSegments: {
            orderBy: { sequenceNumber: 'asc' },
          },
          summary: true,
        },
      });
    } catch (error) {
      console.error('[SessionService] Error getting session:', error);
      throw error;
    }
  }

  /**
   * Update session
   */
  async updateSession(sessionId: string, data: {
    title?: string;
    description?: string;
    status?: SessionStatus;
    duration?: number;
    endedAt?: Date;
  }) {
    try {
      return await prisma.recordingSession.update({
        where: { id: sessionId },
        data,
      });
    } catch (error) {
      console.error('[SessionService] Error updating session:', error);
      throw error;
    }
  }

  /**
   * Save transcription segment
   */
  async saveTranscriptionSegment(sessionId: string, segment: {
    sequenceNumber: number;
    startTime: number;
    endTime: number;
    text: string;
    confidence: number;
    speakerLabel?: string;
    rawResponse?: any;
  }) {
    try {
      // Check if segment with this sequenceNumber already exists
      const existing = await prisma.transcriptionSegment.findFirst({
        where: {
          sessionId,
          sequenceNumber: segment.sequenceNumber,
        },
      });

      if (existing) {
        console.log(`[SessionService] Segment ${segment.sequenceNumber} already exists for session ${sessionId}, skipping duplicate`);
        return existing;
      }

      const transcription = await prisma.transcriptionSegment.create({
        data: {
          sessionId,
          ...segment,
          rawResponse: segment.rawResponse || {},
        },
      });

      console.log(`[SessionService] Saved transcription segment ${segment.sequenceNumber} for session ${sessionId}`);
      return transcription;
    } catch (error) {
      console.error('[SessionService] Error saving transcription segment:', error);
      throw error;
    }
  }

  /**
   * Get all transcription segments for a session
   */
  async getTranscriptionSegments(sessionId: string) {
    try {
      return await prisma.transcriptionSegment.findMany({
        where: { sessionId },
        orderBy: { sequenceNumber: 'asc' },
      });
    } catch (error) {
      console.error('[SessionService] Error getting transcription segments:', error);
      throw error;
    }
  }

  /**
   * Generate and save session summary
   */
  async saveSummary(sessionId: string, summary: SessionSummary) {
    try {
      const sessionSummary = await prisma.sessionSummary.upsert({
        where: { sessionId },
        update: {
          summaryText: summary.summaryText,
          keyPoints: summary.keyPoints,
          actionItems: summary.actionItems,
          sentiment: summary.sentiment as Sentiment,
          participantCount: summary.participantCount,
          dominantSpeaker: summary.dominantSpeaker,
        },
        create: {
          sessionId,
          summaryText: summary.summaryText,
          keyPoints: summary.keyPoints,
          actionItems: summary.actionItems,
          sentiment: summary.sentiment as Sentiment,
          participantCount: summary.participantCount,
          dominantSpeaker: summary.dominantSpeaker,
        },
      });

      console.log(`[SessionService] Saved summary for session ${sessionId}`);
      return sessionSummary;
    } catch (error) {
      console.error('[SessionService] Error saving summary:', error);
      throw error;
    }
  }

  /**
   * Get session summary
   */
  async getSummary(sessionId: string) {
    try {
      return await prisma.sessionSummary.findUnique({
        where: { sessionId },
      });
    } catch (error) {
      console.error('[SessionService] Error getting summary:', error);
      throw error;
    }
  }

  /**
   * Create audit log
   */
  async createAuditLog(data: {
    userId?: string;
    sessionId?: string;
    action: AuditAction;
    metadata?: any;
    ipAddress?: string;
    userAgent?: string;
  }) {
    try {
      return await prisma.auditLog.create({
        data: {
          ...data,
          metadata: data.metadata || {},
        },
      });
    } catch (error) {
      console.error('[SessionService] Error creating audit log:', error);
      // Don't throw - audit logs are non-critical
    }
  }

  /**
   * Get user sessions
   */
  async getUserSessions(userId: string, options: {
    limit?: number;
    offset?: number;
    status?: SessionStatus;
    sourceType?: SourceType;
    search?: string;
    isDeleted?: boolean;
  } = {}) {
    try {
      const { limit = 50, offset = 0, status, sourceType, search, isDeleted = false } = options;
      
      const where: any = {
        userId,
        isDeleted,
      };

      if (status) {
        where.status = status;
      }

      if (sourceType) {
        where.sourceType = sourceType;
      }

      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ];
      }

      const [sessions, total] = await Promise.all([
        prisma.recordingSession.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset,
          include: {
            summary: true,
            transcriptionSegments: {
              select: {
                id: true,
                sequenceNumber: true,
                text: true,
              },
              take: 1,
            },
          },
        }),
        prisma.recordingSession.count({ where }),
      ]);

      return {
        sessions,
        total,
        limit,
        offset,
      };
    } catch (error) {
      console.error('[SessionService] Error getting user sessions:', error);
      throw error;
    }
  }

  /**
   * Delete session
   */
  async deleteSession(sessionId: string, userId: string, permanent = false) {
    try {
      // Verify ownership
      const session = await prisma.recordingSession.findUnique({
        where: { id: sessionId },
      });

      if (!session || session.userId !== userId) {
        throw new Error('Session not found or unauthorized');
      }

      // Create audit log before deletion
      await this.createAuditLog({
        userId,
        sessionId,
        action: AuditAction.DELETED,
        metadata: { permanent },
      });

      if (permanent) {
        // Permanent delete (cascade will handle related records)
        await prisma.recordingSession.delete({
          where: { id: sessionId },
        });
      } else {
        // Soft delete
        await prisma.recordingSession.update({
          where: { id: sessionId },
          data: {
            isDeleted: true,
            deletedAt: new Date(),
          },
        });
      }

      console.log(`[SessionService] ${permanent ? 'Permanently deleted' : 'Soft deleted'} session ${sessionId}`);
    } catch (error) {
      console.error('[SessionService] Error deleting session:', error);
      throw error;
    }
  }
}

// Singleton instance
let sessionServiceInstance: SessionService | null = null;

export function getSessionService(): SessionService {
  if (!sessionServiceInstance) {
    sessionServiceInstance = new SessionService();
  }
  return sessionServiceInstance;
}

