import { PrismaClient, SessionStatus, SourceType } from '@prisma/client';

export const testPrisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || 'postgresql://test:test@localhost:5432/scribe_ai_test',
    },
  },
});

export async function cleanupTestData() {
  // Clean up in reverse order of dependencies
  await testPrisma.auditLog.deleteMany({
    where: { user: { email: { contains: 'test-' } } },
  });
  await testPrisma.sessionSummary.deleteMany({
    where: { session: { user: { email: { contains: 'test-' } } } },
  });
  await testPrisma.transcriptionSegment.deleteMany({
    where: { session: { user: { email: { contains: 'test-' } } } },
  });
  await testPrisma.recordingSession.deleteMany({
    where: { user: { email: { contains: 'test-' } } },
  });
  await testPrisma.account.deleteMany({
    where: { user: { email: { contains: 'test-' } } },
  });
  await testPrisma.user.deleteMany({
    where: { email: { contains: 'test-' } },
  });
}

export async function createTestUser(email: string, name?: string) {
  return await testPrisma.user.create({
    data: {
      email,
      name: name || 'Test User',
      emailVerified: true,
    },
  });
}

export async function createTestSession(userId: string, title: string, overrides = {}) {
  return await testPrisma.recordingSession.create({
    data: {
      userId,
      title,
      status: SessionStatus.RECORDING,
      sourceType: SourceType.MICROPHONE,
      ...overrides,
    },
  });
}