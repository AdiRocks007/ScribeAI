/**
 * Socket.io WebSocket Server
 * Separate Node.js server for WebSocket stability and scalability
 */

import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import cors from 'cors';
import {
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData,
} from '../types/socket.types';
import { authMiddleware } from './middleware/auth.middleware';
import { setupRecordingHandlers } from './socket/recording.handler';
import { setupTranscriptionHandlers } from './socket/transcription.handler';

// Load environment variables
dotenv.config();

const app = express();
const httpServer = createServer(app);

// Socket.io server with TypeScript types
const io = new Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>(httpServer, {
  cors: {
    origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  transports: ['websocket', 'polling'],
});

// Express middleware
app.use(cors({
  origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  credentials: true,
}));

app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: Date.now(),
    connections: io.engine.clientsCount,
  });
});

// Socket.io authentication middleware
io.use(authMiddleware);

// Socket.io connection handler
io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id} (User: ${socket.data.userId})`);

  // Setup event handlers
  setupRecordingHandlers(io, socket);
  setupTranscriptionHandlers(io, socket);

  // Ping-pong for connection health
  socket.on('ping', () => {
    socket.emit('pong');
  });

  // Handle disconnection
  socket.on('disconnect', (reason) => {
    console.log(`[Socket.io] Client disconnected: ${socket.id} (Reason: ${reason})`);
    
    // Cleanup: If session is active, mark as interrupted
    if (socket.data.sessionId) {
      console.log(`[Socket.io] Cleaning up session: ${socket.data.sessionId}`);
      // Session cleanup will be handled by the recording handler
    }
  });

  // Handle errors
  socket.on('error', (error) => {
    console.error(`[Socket.io] Socket error for ${socket.id}:`, error);
    socket.emit('error', {
      message: 'Socket error occurred',
      code: 'SOCKET_ERROR',
      details: error.message,
    });
  });
});

// Server configuration
const PORT = process.env.SOCKET_PORT || 3001;
const HOST = process.env.SOCKET_HOST || '0.0.0.0';

// Start server
httpServer.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   Socket.io Server Started             ║
╠════════════════════════════════════════╣
║   Port: ${PORT}                           
║   Host: ${HOST}                           
║   Environment: ${process.env.NODE_ENV || 'development'}
║   CORS Origin: ${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}
╚════════════════════════════════════════╝
  `);
});

// Graceful shutdown
const gracefulShutdown = async () => {
  console.log('\n[Socket.io] Shutting down gracefully...');
  
  // Close all connections
  io.close(() => {
    console.log('[Socket.io] All connections closed');
  });

  // Close HTTP server
  httpServer.close(() => {
    console.log('[Socket.io] HTTP server closed');
    process.exit(0);
  });

  // Force close after 10 seconds
  setTimeout(() => {
    console.error('[Socket.io] Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

// Handle shutdown signals
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('[Socket.io] Uncaught Exception:', error);
  gracefulShutdown();
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Socket.io] Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown();
});

export { io, app };

