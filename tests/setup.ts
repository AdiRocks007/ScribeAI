import '@testing-library/jest-dom';
import { beforeAll, afterEach, afterAll } from 'vitest';
import { cleanup } from '@testing-library/react';

// Mock environment variables for testing
beforeAll(() => {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://test:test@localhost:5432/scribe_ai_test',
    BETTER_AUTH_SECRET: 'test-secret-key-for-testing-only',
    BETTER_AUTH_URL: 'http://localhost:3000',
    GEMINI_API_KEY: 'test-gemini-api-key',
    NEXT_PUBLIC_SOCKET_URL: 'http://localhost:3001',
  });
});

// Cleanup after each test
afterEach(() => {
  cleanup();
});

// Global test cleanup
afterAll(() => {
  // Add any global cleanup here
});
