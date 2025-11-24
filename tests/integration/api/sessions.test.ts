/**
 * Integration Tests: Sessions API
 * Test all session API endpoints
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { PrismaClient, SessionStatus, SourceType } from '@prisma/client';
import { getSessionService } from '@/server/services/session.service';

const prisma = new PrismaClient();
const sessionService = getSessionService();

describe('Sessions API Integration', () => {
  let testUserId: string;
  let testSessionId: string;

  beforeEach(async () => {
    // Create test user
    const user = await prisma.user.create({
      data: {
        email: `test-${Date.now()}@example.com`,
        name: 'Test User',
      },
    });
    testUserId = user.id;
  });

  afterEach(async () => {
    // Cleanup
    if (testSessionId) {
      await prisma.recordingSession.deleteMany({
        where: { id: testSessionId },
      });
    }
    await prisma.user.deleteMany({
      where: { id: testUserId },
    });
  });

  describe('createSession', () => {
    it('should create a new session', async () => {
      const session = await sessionService.createSession(testUserId, {
        title: 'Test Session',
        sourceType: SourceType.MICROPHONE,
      });

      expect(session).toBeDefined();
      expect(session.userId).toBe(testUserId);
      expect(session.title).toBe('Test Session');
      expect(session.status).toBe(SessionStatus.RECORDING);
      expect(session.sourceType).toBe(SourceType.MICROPHONE);
      expect(session.isDeleted).toBe(false);

      testSessionId = session.id;
    });

    it('should create session with default title if not provided', async () => {
      const session = await sessionService.createSession(testUserId, {
        sourceType: SourceType.TAB_SHARE,
      });

      expect(session.title).toContain('Recording');
      testSessionId = session.id;
    });
  });

  describe('getSession', () => {
    it('should retrieve session by ID', async () => {
      const created = await sessionService.createSession(testUserId, {
        title: 'Test Session',
        sourceType: SourceType.MICROPHONE,
      });
      testSessionId = created.id;

      const session = await sessionService.getSession(testSessionId);

      expect(session).toBeDefined();
      expect(session?.id).toBe(testSessionId);
      expect(session?.userId).toBe(testUserId);
    });

    it('should return null for non-existent session', async () => {
      const session = await sessionService.getSession('non-existent-id');
      expect(session).toBeNull();
    });
  });

  describe('getUserSessions', () => {
    beforeEach(async () => {
      // Create multiple test sessions
      for (let i = 0; i < 5; i++) {
        await sessionService.createSession(testUserId, {
          title: `Test Session ${i}`,
          sourceType: SourceType.MICROPHONE,
        });
      }
    });

    it('should retrieve user sessions with pagination', async () => {
      const result = await sessionService.getUserSessions(testUserId, {
        limit: 3,
        offset: 0,
      });

      expect(result.sessions).toHaveLength(3);
      expect(result.total).toBeGreaterThanOrEqual(5);
      expect(result.limit).toBe(3);
      expect(result.offset).toBe(0);
    });

    it('should filter sessions by status', async () => {
      // Update one session to COMPLETED
      const sessions = await prisma.recordingSession.findMany({
        where: { userId: testUserId },
        take: 1,
      });
      if (sessions.length > 0) {
        await prisma.recordingSession.update({
          where: { id: sessions[0].id },
          data: { status: SessionStatus.COMPLETED },
        });
      }

      const result = await sessionService.getUserSessions(testUserId, {
        status: SessionStatus.COMPLETED,
      });

      expect(result.sessions.every(s => s.status === SessionStatus.COMPLETED)).toBe(true);
    });

    it('should filter sessions by source type', async () => {
      const result = await sessionService.getUserSessions(testUserId, {
        sourceType: SourceType.MICROPHONE,
      });

      expect(result.sessions.every(s => s.sourceType === SourceType.MICROPHONE)).toBe(true);
    });

    it('should search sessions by title', async () => {
      const result = await sessionService.getUserSessions(testUserId, {
        search: 'Test Session 0',
      });

      expect(result.sessions.length).toBeGreaterThan(0);
      expect(result.sessions[0].title).toContain('Test Session 0');
    });

    it('should exclude deleted sessions by default', async () => {
      // Mark one session as deleted
      const sessions = await prisma.recordingSession.findMany({
        where: { userId: testUserId },
        take: 1,
      });
      if (sessions.length > 0) {
        await prisma.recordingSession.update({
          where: { id: sessions[0].id },
          data: { isDeleted: true, deletedAt: new Date() },
        });
      }

      const result = await sessionService.getUserSessions(testUserId, {
        isDeleted: false,
      });

      expect(result.sessions.every(s => !s.isDeleted)).toBe(true);
    });
  });

  describe('updateSession', () => {
    beforeEach(async () => {
      const session = await sessionService.createSession(testUserId, {
        title: 'Original Title',
        sourceType: SourceType.MICROPHONE,
      });
      testSessionId = session.id;
    });

    it('should update session title', async () => {
      const updated = await sessionService.updateSession(testSessionId, {
        title: 'Updated Title',
      });

      expect(updated.title).toBe('Updated Title');
    });

    it('should update session description', async () => {
      const updated = await sessionService.updateSession(testSessionId, {
        description: 'Test description',
      });

      expect(updated.description).toBe('Test description');
    });

    it('should update session status', async () => {
      const updated = await sessionService.updateSession(testSessionId, {
        status: SessionStatus.COMPLETED,
        duration: 120,
        endedAt: new Date(),
      });

      expect(updated.status).toBe(SessionStatus.COMPLETED);
      expect(updated.duration).toBe(120);
      expect(updated.endedAt).toBeDefined();
    });
  });

  describe('deleteSession', () => {
    beforeEach(async () => {
      const session = await sessionService.createSession(testUserId, {
        title: 'Session to Delete',
        sourceType: SourceType.MICROPHONE,
      });
      testSessionId = session.id;
    });

    it('should soft delete session by default', async () => {
      await sessionService.deleteSession(testSessionId, testUserId, false);

      const session = await prisma.recordingSession.findUnique({
        where: { id: testSessionId },
      });

      expect(session).toBeDefined();
      expect(session?.isDeleted).toBe(true);
      expect(session?.deletedAt).toBeDefined();
    });

    it('should permanently delete session when permanent=true', async () => {
      await sessionService.deleteSession(testSessionId, testUserId, true);

      const session = await prisma.recordingSession.findUnique({
        where: { id: testSessionId },
      });

      expect(session).toBeNull();
    });

    it('should throw error for unauthorized deletion', async () => {
      const otherUser = await prisma.user.create({
        data: {
          email: `other-${Date.now()}@example.com`,
          name: 'Other User',
        },
      });

      await expect(
        sessionService.deleteSession(testSessionId, otherUser.id, false)
      ).rejects.toThrow('Session not found or unauthorized');

      await prisma.user.delete({ where: { id: otherUser.id } });
    });
  });

  describe('saveTranscriptionSegment', () => {
    beforeEach(async () => {
      const session = await sessionService.createSession(testUserId, {
        title: 'Test Session',
        sourceType: SourceType.MICROPHONE,
      });
      testSessionId = session.id;
    });

    it('should save transcription segment', async () => {
      const segment = await sessionService.saveTranscriptionSegment(testSessionId, {
        sequenceNumber: 0,
        startTime: 0,
        endTime: 5,
        text: 'Hello world',
        confidence: 0.95,
        speakerLabel: 'Speaker 1',
      });

      expect(segment).toBeDefined();
      expect(segment.sessionId).toBe(testSessionId);
      expect(segment.text).toBe('Hello world');
      expect(segment.confidence).toBe(0.95);
    });

    it('should retrieve transcription segments', async () => {
      await sessionService.saveTranscriptionSegment(testSessionId, {
        sequenceNumber: 0,
        startTime: 0,
        endTime: 5,
        text: 'First segment',
        confidence: 0.9,
      });

      await sessionService.saveTranscriptionSegment(testSessionId, {
        sequenceNumber: 1,
        startTime: 5,
        endTime: 10,
        text: 'Second segment',
        confidence: 0.95,
      });

      const segments = await sessionService.getTranscriptionSegments(testSessionId);

      expect(segments).toHaveLength(2);
      expect(segments[0].sequenceNumber).toBe(0);
      expect(segments[1].sequenceNumber).toBe(1);
    });
  });

  describe('saveSummary', () => {
    beforeEach(async () => {
      const session = await sessionService.createSession(testUserId, {
        title: 'Test Session',
        sourceType: SourceType.MICROPHONE,
      });
      testSessionId = session.id;
    });

    it('should save session summary', async () => {
      const summary = {
        summaryText: 'This is a test summary',
        keyPoints: ['Point 1', 'Point 2'],
        actionItems: ['Action 1', 'Action 2'],
        sentiment: 'POSITIVE' as const,
        participantCount: 2,
        dominantSpeaker: 'Speaker 1',
      };

      const saved = await sessionService.saveSummary(testSessionId, summary);

      expect(saved).toBeDefined();
      expect(saved.summaryText).toBe(summary.summaryText);
      expect(saved.keyPoints).toEqual(summary.keyPoints);
      expect(saved.actionItems).toEqual(summary.actionItems);
    });

    it('should retrieve session summary', async () => {
      const summary = {
        summaryText: 'Test summary',
        keyPoints: [],
        actionItems: [],
        sentiment: 'NEUTRAL' as const,
      };

      await sessionService.saveSummary(testSessionId, summary);
      const retrieved = await sessionService.getSummary(testSessionId);

      expect(retrieved).toBeDefined();
      expect(retrieved?.summaryText).toBe(summary.summaryText);
    });
  });
});

