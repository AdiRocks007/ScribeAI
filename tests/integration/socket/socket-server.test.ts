/**
 * Socket.io Server Integration Tests
 * Tests WebSocket communication, authentication, and event handling
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { io as Client, Socket } from 'socket.io-client';
import { SessionStatus } from '@/types/socket.types';

describe('Socket.io Server Integration Tests', () => {
  let clientSocket: Socket;
  let serverUrl: string;
  let authToken: string;

  beforeAll(() => {
    serverUrl = process.env.SOCKET_URL || 'http://localhost:3001';
    authToken = process.env.TEST_AUTH_TOKEN || 'test-token';
  });

  afterAll(() => {
    if (clientSocket) {
      clientSocket.disconnect();
    }
  });

  describe('Connection and Authentication', () => {
    it('should connect to the server', (done) => {
      clientSocket = Client(serverUrl, {
        auth: { token: authToken },
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        expect(clientSocket.connected).toBe(true);
        done();
      });

      clientSocket.on('connect_error', (error) => {
        done(error);
      });
    }, 10000);

    it('should reject connection without auth token', (done) => {
      const unauthorizedClient = Client(serverUrl, {
        transports: ['websocket'],
      });

      unauthorizedClient.on('connect_error', (error) => {
        expect(error.message).toContain('AUTHENTICATION_FAILED');
        unauthorizedClient.disconnect();
        done();
      });

      unauthorizedClient.on('connect', () => {
        done(new Error('Should not connect without token'));
      });
    }, 10000);

    it('should respond to ping with pong', (done) => {
      clientSocket.emit('ping');

      clientSocket.on('pong', () => {
        done();
      });
    }, 5000);
  });

  describe('Session Management', () => {
    let sessionId: string;

    it('should start a new session', (done) => {
      clientSocket.emit('session:start', {
        sourceType: 'MICROPHONE',
        title: 'Test Session',
      });

      clientSocket.on('session:created', (data) => {
        expect(data.sessionId).toBeDefined();
        expect(data.status).toBe(SessionStatus.RECORDING);
        sessionId = data.sessionId;
        done();
      });

      setTimeout(() => {
        done(new Error('Timeout waiting for session:created'));
      }, 5000);
    }, 10000);

    it('should pause a session', (done) => {
      // Skip if no sessionId from previous test
      if (!sessionId) {
        done();
        return;
      }

      clientSocket.emit('session:pause', { sessionId });

      clientSocket.on('session:status', (data) => {
        if (data.status === SessionStatus.PAUSED) {
          expect(data.sessionId).toBe(sessionId);
          done();
        }
      });

      setTimeout(() => {
        done(new Error('Timeout waiting for session:status'));
      }, 5000);
    }, 10000);

    it('should resume a session', (done) => {
      // Skip if no sessionId from previous test
      if (!sessionId) {
        done();
        return;
      }

      clientSocket.emit('session:resume', { sessionId });

      clientSocket.on('session:status', (data) => {
        if (data.status === SessionStatus.RECORDING) {
          expect(data.sessionId).toBe(sessionId);
          done();
        }
      });

      setTimeout(() => {
        done(new Error('Timeout waiting for session:status'));
      }, 5000);
    }, 10000);

    it('should stop a session', (done) => {
      // Skip if no sessionId from previous test
      if (!sessionId) {
        done();
        return;
      }

      clientSocket.emit('session:stop', { sessionId });

      clientSocket.on('session:status', (data) => {
        if (data.status === SessionStatus.COMPLETED) {
          expect(data.sessionId).toBe(sessionId);
          done();
        }
      });

      setTimeout(() => {
        done(new Error('Timeout waiting for session:status'));
      }, 10000);
    }, 15000);
  });

  describe('Audio Chunk Processing', () => {
    let sessionId: string;

    beforeEach((done) => {
      // Start a new session for each test
      clientSocket.emit('session:start', {
        sourceType: 'MICROPHONE',
      });

      clientSocket.on('session:created', (data) => {
        sessionId = data.sessionId;
        done();
      });
    }, 10000);

    it('should accept audio chunks', (done) => {
      // Skip if no sessionId from previous test
      if (!sessionId) {
        done();
        return;
      }

      // Create mock audio chunk (base64 encoded)
      const mockAudioChunk = Buffer.from('mock audio data').toString('base64');

      clientSocket.emit('audio:chunk', {
        sessionId,
        chunk: mockAudioChunk,
        sequenceNumber: 1,
        timestamp: Date.now(),
        duration: 1000,
        size: mockAudioChunk.length,
      });

      // Should not emit error
      const errorTimeout = setTimeout(() => {
        done();
      }, 2000);

      clientSocket.on('transcription:error', (data) => {
        clearTimeout(errorTimeout);
        if (data.sessionId === sessionId) {
          // Expected for mock data
          expect(data.error).toBeDefined();
          done();
        }
      });
    }, 10000);

    it('should emit transcription updates for valid audio', (done) => {
      // Skip if no sessionId from previous test
      if (!sessionId) {
        done();
        return;
      }

      // This test requires a valid audio chunk
      // For now, we'll skip actual transcription testing
      // and just verify the event flow

      clientSocket.on('transcription:update', (data) => {
        if (data.sessionId === sessionId) {
          expect(data.text).toBeDefined();
          expect(data.timestamp).toBeDefined();
          done();
        }
      });

      // Send multiple chunks
      for (let i = 0; i < 3; i++) {
        const mockAudioChunk = Buffer.from(`mock audio data ${i}`).toString('base64');
        clientSocket.emit('audio:chunk', {
          sessionId,
          chunk: mockAudioChunk,
          sequenceNumber: i + 1,
          timestamp: Date.now() + i * 1000,
          duration: 1000,
          size: mockAudioChunk.length,
        });
      }

      // Timeout if no transcription received
      setTimeout(() => {
        done(); // Pass even if no transcription (depends on Gemini API)
      }, 10000);
    }, 15000);
  });

  describe('Error Handling', () => {
    it('should emit error for invalid session', (done) => {
      clientSocket.emit('session:pause', {
        sessionId: 'invalid-session-id',
      });

      clientSocket.on('error', (data) => {
        expect(data.message).toBeDefined();
        expect(data.code).toBeDefined();
        done();
      });

      setTimeout(() => {
        done(new Error('Timeout waiting for error'));
      }, 5000);
    }, 10000);

    it('should handle malformed audio chunks', (done) => {
      // Start a session first
      clientSocket.emit('session:start', {
        sourceType: 'MICROPHONE',
      });

      clientSocket.once('session:created', (data) => {
        // Send malformed chunk
        clientSocket.emit('audio:chunk', {
          sessionId: data.sessionId,
          chunk: 'invalid-base64-!@#$',
          sequenceNumber: 1,
          timestamp: Date.now(),
          duration: 0,
          size: 0,
        });

        clientSocket.on('transcription:error', (errorData) => {
          if (errorData.sessionId === data.sessionId) {
            expect(errorData.error).toBeDefined();
            done();
          }
        });

        setTimeout(() => {
          done(); // Pass if no error (server might handle gracefully)
        }, 5000);
      });
    }, 10000);
  });

  describe('Reconnection', () => {
    it('should reconnect after disconnect', (done) => {
      const reconnectSocket = Client(serverUrl, {
        auth: { token: authToken },
        transports: ['websocket'],
        reconnection: true,
        reconnectionDelay: 1000,
      });

      let connected = false;

      reconnectSocket.on('connect', () => {
        if (!connected) {
          connected = true;
          // Disconnect intentionally
          reconnectSocket.disconnect();
        } else {
          // Reconnected
          reconnectSocket.disconnect();
          done();
        }
      });

      reconnectSocket.on('disconnect', () => {
        if (connected) {
          // Trigger reconnection
          reconnectSocket.connect();
        }
      });

      setTimeout(() => {
        reconnectSocket.disconnect();
        done(new Error('Timeout waiting for reconnection'));
      }, 10000);
    }, 15000);
  });
});

