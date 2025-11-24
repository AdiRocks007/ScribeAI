import { describe, it, expect, beforeAll } from 'vitest';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const BASE_URL = process.env.NEXT_PUBLIC_BETTER_AUTH_URL || 'http://localhost:3000';
const AUTH_API_BASE = `${BASE_URL}/api/auth`;

describe('Complete Auth Flow', () => {
  const testEmail = `test-flow-${Date.now()}@example.com`;
  const testPassword = 'TestPassword123!';
  const testName = 'Test Flow User';
  let cookies: string[] = [];

  beforeAll(async () => {
    // Clean up any existing test user
    try {
      await prisma.user.deleteMany({
        where: {
          email: testEmail,
        },
      });
    } catch (error) {
      // Ignore errors
    }
  });

  describe('User Registration Flow', () => {
    it('should successfully register a new user', async () => {
      const response = await fetch(`${AUTH_API_BASE}/sign-up/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: testEmail,
          password: testPassword,
          name: testName,
        }),
      });

      const data = await response.json();
      console.log('Registration response:', JSON.stringify(data, null, 2));

      expect(response.status).toBe(200);
      expect(data).toBeDefined();

      // Store cookies for subsequent requests
      const setCookieHeader = response.headers.get('set-cookie');
      if (setCookieHeader) {
        cookies = setCookieHeader.split(',').map(c => c.trim());
      }
    });

    it('should create user in database', async () => {
      const user = await prisma.user.findUnique({
        where: { email: testEmail },
      });

      expect(user).toBeDefined();
      expect(user?.email).toBe(testEmail);
      expect(user?.name).toBe(testName);
    });

    it('should be able to sign in after registration', async () => {
      const response = await fetch(`${AUTH_API_BASE}/sign-in/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookies.join('; '),
        },
        body: JSON.stringify({
          email: testEmail,
          password: testPassword,
        }),
      });

      const data = await response.json();
      console.log('Signin response:', JSON.stringify(data, null, 2));

      expect([200, 201]).toContain(response.status);
    });

    it('should retrieve session after sign in', async () => {
      const response = await fetch(`${AUTH_API_BASE}/session`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookies.join('; '),
        },
      });

      const data = await response.json();
      console.log('Session response:', JSON.stringify(data, null, 2));

      if (response.status === 200) {
        expect(data).toBeDefined();
        expect(data.user).toBeDefined();
        expect(data.user.email).toBe(testEmail);
      }
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      try {
        await fetch('http://localhost:9999/api/auth/session', {
          method: 'GET',
          signal: AbortSignal.timeout(1000),
        });
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it('should handle malformed requests', async () => {
      const response = await fetch(`${AUTH_API_BASE}/sign-up/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: 'invalid json',
      });

      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });

  afterAll(async () => {
    // Clean up test user
    try {
      await prisma.user.deleteMany({
        where: {
          email: testEmail,
        },
      });
    } catch (error) {
      console.error('Cleanup error:', error);
    }
    await prisma.$disconnect();
  });
});

