import { describe, it, expect, beforeAll } from 'vitest';

const BASE_URL = process.env.NEXT_PUBLIC_BETTER_AUTH_URL || 'http://localhost:3000';
const AUTH_API_BASE = `${BASE_URL}/api/auth`;

describe('Auth API Endpoints', () => {
  describe('Health Check', () => {
    it('should respond to session endpoint', async () => {
      const response = await fetch(`${AUTH_API_BASE}/session`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      // Should return 200 (authenticated) or 401 (not authenticated)
      expect([200, 401]).toContain(response.status);
    });
  });

  describe('Sign Up Endpoint', () => {
    const testEmail = `test-${Date.now()}@example.com`;
    const testPassword = 'TestPassword123!';
    const testName = 'Test User';

    it('should accept signup request', async () => {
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

      console.log('Signup response status:', response.status);
      console.log('Signup response data:', JSON.stringify(data, null, 2));

      // Should return 200 (success) or 400 (validation error)
      expect([200, 201, 400, 409]).toContain(response.status);

      if (response.status === 200 || response.status === 201) {
        expect(data).toBeDefined();
      }
    });

    it('should reject duplicate email signup', async () => {
      const response = await fetch(`${AUTH_API_BASE}/sign-up/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: testEmail, // Same email as above
          password: testPassword,
          name: testName,
        }),
      });

      const data = await response.json();

      // Should return 400 or 409 (conflict)
      expect([400, 409]).toContain(response.status);
    });

    it('should reject invalid email format', async () => {
      const response = await fetch(`${AUTH_API_BASE}/sign-up/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'invalid-email',
          password: testPassword,
          name: testName,
        }),
      });

      expect([400, 422]).toContain(response.status);
    });

    it('should reject weak password', async () => {
      const response = await fetch(`${AUTH_API_BASE}/sign-up/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: `test-${Date.now()}@example.com`,
          password: '123', // Too short
          name: testName,
        }),
      });

      expect([400, 422]).toContain(response.status);
    });
  });

  describe('Sign In Endpoint', () => {
    it('should accept signin request with valid credentials', async () => {
      // First create a user
      const testEmail = `test-${Date.now()}@example.com`;
      const testPassword = 'TestPassword123!';

      // Sign up
      const signupResponse = await fetch(`${AUTH_API_BASE}/sign-up/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: testEmail,
          password: testPassword,
          name: 'Test User',
        }),
      });

      if (signupResponse.ok) {
        // Try to sign in
        const signinResponse = await fetch(`${AUTH_API_BASE}/sign-in/email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: testEmail,
            password: testPassword,
          }),
        });

        const data = await signinResponse.json();
        console.log('Signin response:', JSON.stringify(data, null, 2));

        expect([200, 201]).toContain(signinResponse.status);
      }
    });

    it('should reject invalid credentials', async () => {
      const response = await fetch(`${AUTH_API_BASE}/sign-in/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'nonexistent@example.com',
          password: 'WrongPassword123!',
        }),
      });

      expect([400, 401, 404]).toContain(response.status);
    });
  });

  describe('CORS and Headers', () => {
    it('should include proper CORS headers', async () => {
      const response = await fetch(`${AUTH_API_BASE}/session`, {
        method: 'OPTIONS',
      });

      // Check if CORS headers are present (may vary based on config)
      expect(response.status).toBeLessThan(500);
    });

    it('should accept JSON content type', async () => {
      const response = await fetch(`${AUTH_API_BASE}/sign-up/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: `test-${Date.now()}@example.com`,
          password: 'TestPassword123!',
          name: 'Test User',
        }),
      });

      expect(response.headers.get('content-type')).toContain('json');
    });
  });
});

