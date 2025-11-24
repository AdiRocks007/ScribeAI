import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { auth } from '@/lib/auth/better-auth.config';

const prisma = new PrismaClient();

describe('Connection Tests', () => {
  describe('Database Connection', () => {
    it('should connect to PostgreSQL database', async () => {
      try {
        await prisma.$connect();
        expect(true).toBe(true);
      } catch (error) {
        console.error('Database connection error:', error);
        throw error;
      }
    });

    it('should execute a simple query', async () => {
      try {
        const result = await prisma.$queryRaw`SELECT 1 as test`;
        expect(result).toBeDefined();
      } catch (error) {
        console.error('Query execution error:', error);
        throw error;
      }
    });

    it('should access User model', async () => {
      try {
        const userCount = await prisma.user.count();
        expect(typeof userCount).toBe('number');
      } catch (error) {
        console.error('User model access error:', error);
        throw error;
      }
    });

    it('should access Session model', async () => {
      try {
        const sessionCount = await prisma.session.count();
        expect(typeof sessionCount).toBe('number');
      } catch (error) {
        console.error('Session model access error:', error);
        throw error;
      }
    });
  });

  describe('Better Auth Configuration', () => {
    it('should have auth instance configured', () => {
      expect(auth).toBeDefined();
    });

    it('should have required environment variables', () => {
      expect(process.env.BETTER_AUTH_SECRET).toBeDefined();
      expect(process.env.BETTER_AUTH_URL).toBeDefined();
      expect(process.env.DATABASE_URL).toBeDefined();
    });

    it('should have valid BETTER_AUTH_SECRET length', () => {
      const secret = process.env.BETTER_AUTH_SECRET;
      expect(secret).toBeDefined();
      expect(secret!.length).toBeGreaterThanOrEqual(32);
    });
  });

  describe('Network Connectivity', () => {
    it('should be able to reach localhost:3000', async () => {
      try {
        const response = await fetch('http://localhost:3000', {
          method: 'GET',
          signal: AbortSignal.timeout(5000),
        });
        // Even if it's a 404, the server is responding
        expect(response.status).toBeGreaterThanOrEqual(200);
      } catch (error) {
        console.error('Network connectivity error:', error);
        throw new Error('Cannot reach localhost:3000. Is the Next.js server running?');
      }
    });

    it('should be able to reach auth API endpoint', async () => {
      try {
        const response = await fetch('http://localhost:3000/api/auth/session', {
          method: 'GET',
          signal: AbortSignal.timeout(5000),
        });
        // Should return 200 or 401 (not authenticated), not network error
        expect([200, 401, 404]).toContain(response.status);
      } catch (error) {
        console.error('Auth API endpoint error:', error);
        throw new Error('Cannot reach /api/auth endpoint. Check API route configuration.');
      }
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });
});

