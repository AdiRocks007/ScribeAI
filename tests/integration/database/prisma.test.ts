import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { PrismaClient, SessionStatus, SourceType, Sentiment, AuditAction } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || 'postgresql://test:test@localhost:5432/scribe_ai_test',
    },
  },
});

describe('Database Integration Tests', () => {
  let testUserId: string;
  let testSessionId: string;

  beforeAll(async () => {
    // Ensure database connection
    await prisma.$connect();
  });

  afterAll(async () => {
    // Clean up and disconnect
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Clean up test data before each test
    await prisma.auditLog.deleteMany({
      where: { user: { email: { contains: 'test-' } } },
    });
    await prisma.sessionSummary.deleteMany({
      where: { session: { user: { email: { contains: 'test-' } } } },
    });
    await prisma.transcriptionSegment.deleteMany({
      where: { session: { user: { email: { contains: 'test-' } } } },
    });
    await prisma.session.deleteMany({
      where: { user: { email: { contains: 'test-' } } },
    });
    await prisma.account.deleteMany({
      where: { user: { email: { contains: 'test-' } } },
    });
    await prisma.user.deleteMany({
      where: { email: { contains: 'test-' } },
    });
  });

  describe('User Model', () => {
    it('should create a user with all fields', async () => {
      const userData = {
        email: 'test-user@example.com',
        emailVerified: true,
        name: 'Test User',
        image: 'https://example.com/avatar.jpg',
      };

      const user = await prisma.user.create({
        data: userData,
      });

      expect(user).toMatchObject({
        id: expect.any(String),
        email: userData.email,
        emailVerified: userData.emailVerified,
        name: userData.name,
        image: userData.image,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });

      testUserId = user.id;
    });

    it('should enforce unique email constraint', async () => {
      const email = 'test-duplicate@example.com';

      await prisma.user.create({
        data: { email, name: 'First User' },
      });

      await expect(
        prisma.user.create({
          data: { email, name: 'Second User' },
        })
      ).rejects.toThrow();
    });

    it('should create user with minimal required fields', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'test-minimal@example.com',
        },
      });

      expect(user.email).toBe('test-minimal@example.com');
      expect(user.name).toBeNull();
      expect(user.image).toBeNull();
      expect(user.emailVerified).toBeNull();
    });
  });

  describe('Account Model', () => {
    beforeEach(async () => {
      const user = await prisma.user.create({
        data: {
          email: 'test-account-user@example.com',
          name: 'Account Test User',
        },
      });
      testUserId = user.id;
    });

    it('should create OAuth account', async () => {
      const accountData = {
        userId: testUserId,
        type: 'oauth',
        provider: 'google',
        providerAccountId: 'google_123456',
        access_token: 'access_token_123',
        refresh_token: 'refresh_token_123',
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        token_type: 'Bearer',
        scope: 'openid email profile',
      };

      const account = await prisma.account.create({
        data: accountData,
      });

      expect(account).toMatchObject({
        id: expect.any(String),
        userId: testUserId,
        type: 'oauth',
        provider: 'google',
        providerAccountId: 'google_123456',
        access_token: 'access_token_123',
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
    });

    it('should enforce unique provider + providerAccountId constraint', async () => {
      const accountData = {
        userId: testUserId,
        type: 'oauth',
        provider: 'github',
        providerAccountId: 'github_789',
      };

      await prisma.account.create({ data: accountData });

      await expect(
        prisma.account.create({ data: accountData })
      ).rejects.toThrow();
    });

    it('should cascade delete when user is deleted', async () => {
      await prisma.account.create({
        data: {
          userId: testUserId,
          type: 'oauth',
          provider: 'google',
          providerAccountId: 'google_cascade_test',
        },
      });

      await prisma.user.delete({
        where: { id: testUserId },
      });

      const accounts = await prisma.account.findMany({
        where: { userId: testUserId },
      });

      expect(accounts).toHaveLength(0);
    });
  });

  describe('Session Model', () => {
    beforeEach(async () => {
      const user = await prisma.user.create({
        data: {
          email: 'test-session-user@example.com',
          name: 'Session Test User',
        },
      });
      testUserId = user.id;
    });

    it('should create session with all fields', async () => {
      const sessionData = {
        userId: testUserId,
        title: 'Test Meeting',
        description: 'A test meeting session',
        status: SessionStatus.RECORDING,
        sourceType: SourceType.MICROPHONE,
        startedAt: new Date(),
        audioMetadata: {
          codec: 'webm',
          sampleRate: 16000,
          channels: 1,
          bitrate: 128000,
        },
      };

      const session = await prisma.session.create({
        data: sessionData,
      });

      expect(session).toMatchObject({
        id: expect.any(String),
        userId: testUserId,
        title: 'Test Meeting',
        description: 'A test meeting session',
        status: SessionStatus.RECORDING,
        sourceType: SourceType.MICROPHONE,
        isDeleted: false,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });

      expect(session.audioMetadata).toEqual(sessionData.audioMetadata);
      testSessionId = session.id;
    });

    it('should support soft delete', async () => {
      const session = await prisma.session.create({
        data: {
          userId: testUserId,
          title: 'Session to Delete',
          status: SessionStatus.COMPLETED,
        },
      });

      const updatedSession = await prisma.session.update({
        where: { id: session.id },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
        },
      });

      expect(updatedSession.isDeleted).toBe(true);
      expect(updatedSession.deletedAt).toBeInstanceOf(Date);
    });

    it('should update session status', async () => {
      const session = await prisma.session.create({
        data: {
          userId: testUserId,
          title: 'Status Update Test',
          status: SessionStatus.RECORDING,
        },
      });

      const updatedSession = await prisma.session.update({
        where: { id: session.id },
        data: {
          status: SessionStatus.COMPLETED,
          duration: 1800,
          endedAt: new Date(),
        },
      });

      expect(updatedSession.status).toBe(SessionStatus.COMPLETED);
      expect(updatedSession.duration).toBe(1800);
      expect(updatedSession.endedAt).toBeInstanceOf(Date);
    });

    it('should query sessions by user and status', async () => {
      await Promise.all([
        prisma.session.create({
          data: {
            userId: testUserId,
            title: 'Completed Session 1',
            status: SessionStatus.COMPLETED,
          },
        }),
        prisma.session.create({
          data: {
            userId: testUserId,
            title: 'Completed Session 2',
            status: SessionStatus.COMPLETED,
          },
        }),
        prisma.session.create({
          data: {
            userId: testUserId,
            title: 'Recording Session',
            status: SessionStatus.RECORDING,
          },
        }),
      ]);

      const completedSessions = await prisma.session.findMany({
        where: {
          userId: testUserId,
          status: SessionStatus.COMPLETED,
        },
        orderBy: { createdAt: 'desc' },
      });

      expect(completedSessions).toHaveLength(2);
      expect(completedSessions[0].title).toBe('Completed Session 2');
    });
  });

  describe('TranscriptionSegment Model', () => {
    beforeEach(async () => {
      const user = await prisma.user.create({
        data: {
          email: 'test-transcription-user@example.com',
          name: 'Transcription Test User',
        },
      });
      testUserId = user.id;

      const session = await prisma.session.create({
        data: {
          userId: testUserId,
          title: 'Transcription Test Session',
          status: SessionStatus.PROCESSING,
        },
      });
      testSessionId = session.id;
    });

    it('should create transcription segment', async () => {
      const segmentData = {
        sessionId: testSessionId,
        sequenceNumber: 1,
        startTime: 0.0,
        endTime: 15.5,
        text: 'Hello, this is a test transcription segment.',
        confidence: 0.95,
        speakerLabel: 'Speaker_1',
        rawResponse: {
          alternatives: [
            {
              transcript: 'Hello, this is a test transcription segment.',
              confidence: 0.95,
            },
          ],
        },
      };

      const segment = await prisma.transcriptionSegment.create({
        data: segmentData,
      });

      expect(segment).toMatchObject({
        id: expect.any(String),
        sessionId: testSessionId,
        sequenceNumber: 1,
        startTime: 0.0,
        endTime: 15.5,
        text: 'Hello, this is a test transcription segment.',
        confidence: 0.95,
        speakerLabel: 'Speaker_1',
        createdAt: expect.any(Date),
      });

      expect(segment.rawResponse).toEqual(segmentData.rawResponse);
    });

    it('should query segments by session in sequence order', async () => {
      await Promise.all([
        prisma.transcriptionSegment.create({
          data: {
            sessionId: testSessionId,
            sequenceNumber: 3,
            startTime: 30.0,
            endTime: 45.0,
            text: 'Third segment',
            confidence: 0.9,
          },
        }),
        prisma.transcriptionSegment.create({
          data: {
            sessionId: testSessionId,
            sequenceNumber: 1,
            startTime: 0.0,
            endTime: 15.0,
            text: 'First segment',
            confidence: 0.95,
          },
        }),
        prisma.transcriptionSegment.create({
          data: {
            sessionId: testSessionId,
            sequenceNumber: 2,
            startTime: 15.0,
            endTime: 30.0,
            text: 'Second segment',
            confidence: 0.92,
          },
        }),
      ]);

      const segments = await prisma.transcriptionSegment.findMany({
        where: { sessionId: testSessionId },
        orderBy: { sequenceNumber: 'asc' },
      });

      expect(segments).toHaveLength(3);
      expect(segments[0].text).toBe('First segment');
      expect(segments[1].text).toBe('Second segment');
      expect(segments[2].text).toBe('Third segment');
    });

    it('should cascade delete when session is deleted', async () => {
      await prisma.transcriptionSegment.create({
        data: {
          sessionId: testSessionId,
          sequenceNumber: 1,
          startTime: 0.0,
          endTime: 10.0,
          text: 'Test segment for cascade delete',
          confidence: 0.9,
        },
      });

      await prisma.session.delete({
        where: { id: testSessionId },
      });

      const segments = await prisma.transcriptionSegment.findMany({
        where: { sessionId: testSessionId },
      });

      expect(segments).toHaveLength(0);
    });
  });

  describe('SessionSummary Model', () => {
    beforeEach(async () => {
      const user = await prisma.user.create({
        data: {
          email: 'test-summary-user@example.com',
          name: 'Summary Test User',
        },
      });
      testUserId = user.id;

      const session = await prisma.session.create({
        data: {
          userId: testUserId,
          title: 'Summary Test Session',
          status: SessionStatus.COMPLETED,
        },
      });
      testSessionId = session.id;
    });

    it('should create session summary', async () => {
      const summaryData = {
        sessionId: testSessionId,
        summaryText: 'This meeting covered project updates and next steps.',
        keyPoints: ['Project milestone achieved', 'Budget approved', 'Timeline updated'],
        actionItems: ['Prepare presentation', 'Schedule follow-up', 'Update documentation'],
        participantCount: 5,
        dominantSpeaker: 'Speaker_1',
        sentiment: Sentiment.POSITIVE,
      };

      const summary = await prisma.sessionSummary.create({
        data: summaryData,
      });

      expect(summary).toMatchObject({
        id: expect.any(String),
        sessionId: testSessionId,
        summaryText: summaryData.summaryText,
        participantCount: 5,
        dominantSpeaker: 'Speaker_1',
        sentiment: Sentiment.POSITIVE,
        generatedAt: expect.any(Date),
      });

      expect(summary.keyPoints).toEqual(summaryData.keyPoints);
      expect(summary.actionItems).toEqual(summaryData.actionItems);
    });

    it('should enforce one-to-one relationship with session', async () => {
      await prisma.sessionSummary.create({
        data: {
          sessionId: testSessionId,
          summaryText: 'First summary',
          keyPoints: [],
          actionItems: [],
        },
      });

      await expect(
        prisma.sessionSummary.create({
          data: {
            sessionId: testSessionId,
            summaryText: 'Second summary',
            keyPoints: [],
            actionItems: [],
          },
        })
      ).rejects.toThrow();
    });
  });

  describe('AuditLog Model', () => {
    beforeEach(async () => {
      const user = await prisma.user.create({
        data: {
          email: 'test-audit-user@example.com',
          name: 'Audit Test User',
        },
      });
      testUserId = user.id;

      const session = await prisma.session.create({
        data: {
          userId: testUserId,
          title: 'Audit Test Session',
          status: SessionStatus.RECORDING,
        },
      });
      testSessionId = session.id;
    });

    it('should create audit log entry', async () => {
      const auditData = {
        userId: testUserId,
        sessionId: testSessionId,
        action: AuditAction.CREATED,
        metadata: {
          sessionTitle: 'Audit Test Session',
          sourceType: 'MICROPHONE',
        },
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 Test Browser',
      };

      const auditLog = await prisma.auditLog.create({
        data: auditData,
      });

      expect(auditLog).toMatchObject({
        id: expect.any(String),
        userId: testUserId,
        sessionId: testSessionId,
        action: AuditAction.CREATED,
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 Test Browser',
        createdAt: expect.any(Date),
      });

      expect(auditLog.metadata).toEqual(auditData.metadata);
    });

    it('should create audit log without user or session', async () => {
      const auditLog = await prisma.auditLog.create({
        data: {
          action: AuditAction.CREATED,
          metadata: { systemAction: true },
          ipAddress: '127.0.0.1',
        },
      });

      expect(auditLog.userId).toBeNull();
      expect(auditLog.sessionId).toBeNull();
      expect(auditLog.action).toBe(AuditAction.CREATED);
    });

    it('should query audit logs by user and date range', async () => {
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      await Promise.all([
        prisma.auditLog.create({
          data: {
            userId: testUserId,
            action: AuditAction.CREATED,
            createdAt: yesterday,
          },
        }),
        prisma.auditLog.create({
          data: {
            userId: testUserId,
            action: AuditAction.STARTED,
            createdAt: now,
          },
        }),
      ]);

      const recentLogs = await prisma.auditLog.findMany({
        where: {
          userId: testUserId,
          createdAt: {
            gte: new Date(now.getTime() - 12 * 60 * 60 * 1000), // Last 12 hours
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      expect(recentLogs).toHaveLength(1);
      expect(recentLogs[0].action).toBe(AuditAction.STARTED);
    });
  });

  describe('Complex Queries and Relations', () => {
    beforeEach(async () => {
      const user = await prisma.user.create({
        data: {
          email: 'test-complex-user@example.com',
          name: 'Complex Test User',
        },
      });
      testUserId = user.id;
    });

    it('should query user with all related data', async () => {
      const session = await prisma.session.create({
        data: {
          userId: testUserId,
          title: 'Complex Query Test',
          status: SessionStatus.COMPLETED,
        },
      });

      await prisma.transcriptionSegment.create({
        data: {
          sessionId: session.id,
          sequenceNumber: 1,
          startTime: 0.0,
          endTime: 10.0,
          text: 'Test segment',
          confidence: 0.9,
        },
      });

      await prisma.sessionSummary.create({
        data: {
          sessionId: session.id,
          summaryText: 'Test summary',
          keyPoints: ['Point 1'],
          actionItems: ['Action 1'],
        },
      });

      const userWithRelations = await prisma.user.findUnique({
        where: { id: testUserId },
        include: {
          sessions: {
            include: {
              transcriptionSegments: true,
              summary: true,
            },
          },
        },
      });

      expect(userWithRelations).toBeTruthy();
      expect(userWithRelations!.sessions).toHaveLength(1);
      expect(userWithRelations!.sessions[0].transcriptionSegments).toHaveLength(1);
      expect(userWithRelations!.sessions[0].summary).toBeTruthy();
    });

    it('should perform aggregation queries', async () => {
      await Promise.all([
        prisma.session.create({
          data: {
            userId: testUserId,
            title: 'Session 1',
            status: SessionStatus.COMPLETED,
            duration: 1800,
          },
        }),
        prisma.session.create({
          data: {
            userId: testUserId,
            title: 'Session 2',
            status: SessionStatus.COMPLETED,
            duration: 2400,
          },
        }),
        prisma.session.create({
          data: {
            userId: testUserId,
            title: 'Session 3',
            status: SessionStatus.RECORDING,
          },
        }),
      ]);

      const stats = await prisma.session.aggregate({
        where: {
          userId: testUserId,
          status: SessionStatus.COMPLETED,
        },
        _count: { id: true },
        _sum: { duration: true },
        _avg: { duration: true },
      });

      expect(stats._count.id).toBe(2);
      expect(stats._sum.duration).toBe(4200);
      expect(stats._avg.duration).toBe(2100);
    });
  });

  describe('Database Constraints and Validation', () => {
    it('should handle concurrent session updates', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'test-concurrent@example.com',
          name: 'Concurrent Test User',
        },
      });

      const session = await prisma.session.create({
        data: {
          userId: user.id,
          title: 'Concurrent Update Test',
          status: SessionStatus.RECORDING,
        },
      });

      // Simulate concurrent updates
      const updates = await Promise.allSettled([
        prisma.session.update({
          where: { id: session.id },
          data: { status: SessionStatus.PAUSED },
        }),
        prisma.session.update({
          where: { id: session.id },
          data: { status: SessionStatus.COMPLETED },
        }),
      ]);

      // At least one update should succeed
      const successfulUpdates = updates.filter(result => result.status === 'fulfilled');
      expect(successfulUpdates.length).toBeGreaterThan(0);
    });

    it('should handle large text content', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'test-large-text@example.com',
          name: 'Large Text Test User',
        },
      });

      const session = await prisma.session.create({
        data: {
          userId: user.id,
          title: 'Large Text Test',
          status: SessionStatus.COMPLETED,
        },
      });

      const largeText = 'A'.repeat(10000); // 10KB of text

      const segment = await prisma.transcriptionSegment.create({
        data: {
          sessionId: session.id,
          sequenceNumber: 1,
          startTime: 0.0,
          endTime: 100.0,
          text: largeText,
          confidence: 0.9,
        },
      });

      expect(segment.text).toHaveLength(10000);
    });
  });
});