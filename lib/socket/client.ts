/**
 * Frontend Socket.io Client
 * Type-safe WebSocket client with auto-reconnect
 */

'use client';

import { io, Socket } from 'socket.io-client';
import {
  ClientToServerEvents,
  ServerToClientEvents,
  ConnectionState,
} from '@/types/socket.types';
import { getSession } from '../auth/client';

class SocketClient {
  private socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
  private connectionState: ConnectionState = {
    connected: false,
    authenticated: false,
    reconnecting: false,
    reconnectAttempts: 0,
  };
  private listeners: Map<string, Set<Function>> = new Map();
  private reconnectTimer: NodeJS.Timeout | null = null;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 2000;
  private isConnecting = false;
  private connectionBlocked = false; // Block reconnection attempts when server is not available
  private cachedToken: string | null = null; // Cache session token to avoid repeated getSession() calls
  private hasAttemptedConnection = false; // Track if we've attempted connection at least once

  /**
   * Initialize and connect socket
   */
  async connect(): Promise<void> {
    // Prevent multiple simultaneous connection attempts
    if (this.isConnecting) {
      console.log('[SocketClient] Connection already in progress');
      return;
    }

    if (this.socket?.connected) {
      console.log('[SocketClient] Already connected');
      return;
    }

    // Don't attempt connection if blocked (server not available)
    if (this.connectionBlocked) {
      console.log('[SocketClient] Connection blocked - server not available');
      return;
    }

    this.isConnecting = true;
    this.hasAttemptedConnection = true;

    try {
      // Get current session (only if we don't have a cached token)
      let token = this.cachedToken;
      
      if (!token) {
        const session = await getSession();
        
        if (!session?.data?.session) {
          throw new Error('Not authenticated');
        }

        token = session.data.session.token;
        this.cachedToken = token; // Cache the token
      }

      let socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';
      
      // Warn if URL is incorrect (should be port 3001, not 3000)
      if (socketUrl.includes(':3000') && !socketUrl.includes(':3001')) {
        console.warn(
          `[SocketClient] WARNING: Socket URL is set to ${socketUrl} but should be http://localhost:3001\n` +
          `Please check your NEXT_PUBLIC_SOCKET_URL environment variable.`
        );
        socketUrl = 'http://localhost:3001'; // Override incorrect URL
      }

      console.log(`[SocketClient] Connecting to ${socketUrl}...`);

      // Create socket connection
      this.socket = io(socketUrl, {
        auth: {
          token,
        },
        transports: ['websocket', 'polling'],
        reconnection: false, // Disable automatic reconnection - we'll handle it manually
        timeout: 10000,
      });

      this.setupEventHandlers();
      this.connectionState.authenticated = true;
      this.isConnecting = false;

    } catch (error) {
      console.error('[SocketClient] Connection error:', error);
      this.connectionState.authenticated = false;
      this.isConnecting = false;
      // Clear cached token on error so we can retry with fresh session
      if (error instanceof Error && error.message === 'Not authenticated') {
        this.cachedToken = null;
      }
      throw error;
    }
  }

  /**
   * Setup socket event handlers
   */
  private setupEventHandlers(): void {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      console.log('[SocketClient] Connected:', this.socket?.id);
      this.connectionState.connected = true;
      this.connectionState.reconnecting = false;
      this.connectionState.reconnectAttempts = 0;
      this.isConnecting = false;
      this.connectionBlocked = false; // Clear block on successful connection
      this.emitToListeners('connection', { connected: true });
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[SocketClient] Disconnected:', reason);
      this.connectionState.connected = false;
      this.emitToListeners('connection', { connected: false, reason });

      // Auto-reconnect for certain disconnect reasons
      if (reason === 'io server disconnect') {
        // Server disconnected us, try to reconnect
        this.attemptReconnect();
      }
    });

    this.socket.on('connect_error', (error) => {
      const errorMessage = error.message || 'Unknown connection error';
      const isTimeout = errorMessage.includes('timeout') || errorMessage === 'timeout';
      
      this.isConnecting = false;
      this.connectionState.connected = false;
      
      if (isTimeout) {
        const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';
        console.error(
          `[SocketClient] Connection timeout. Make sure the Socket.io server is running at ${socketUrl}\n` +
          `Start it with: npm run server`
        );
        // Block further reconnection attempts when server is not available
        this.connectionBlocked = true;
        this.emitToListeners('error', { 
          message: `Socket.io server not available at ${socketUrl}. Please start the server with 'npm run server'`,
          code: 'SERVER_NOT_RUNNING',
          originalError: errorMessage
        });
      } else {
        console.error('[SocketClient] Connection error:', errorMessage);
        this.emitToListeners('error', { 
          message: errorMessage,
          code: 'CONNECTION_ERROR'
        });
        // Only attempt reconnect for non-timeout errors
        if (this.connectionState.reconnectAttempts < this.maxReconnectAttempts) {
          this.attemptReconnect();
        }
      }
    });

    // Server events
    this.socket.on('session:created', (data) => {
      console.log('[SocketClient] Session created:', data.sessionId);
      this.connectionState.sessionId = data.sessionId;
      this.emitToListeners('session:created', data);
    });

    this.socket.on('session:status', (data) => {
      console.log('[SocketClient] Session status:', data.status);
      this.emitToListeners('session:status', data);
    });

    this.socket.on('session:processing', (data) => {
      console.log('[SocketClient] Session processing:', data.progress);
      this.emitToListeners('session:processing', data);
    });

    this.socket.on('session:completed', (data) => {
      console.log('[SocketClient] Session completed:', data.sessionId);
      this.emitToListeners('session:completed', data);
    });

    this.socket.on('transcription:update', (data) => {
      this.emitToListeners('transcription:update', data);
    });

    this.socket.on('transcription:segment', (data) => {
      this.emitToListeners('transcription:segment', data);
    });

    this.socket.on('transcription:error', (data) => {
      console.error('[SocketClient] Transcription error:', data.error);
      this.emitToListeners('transcription:error', data);
    });

    this.socket.on('error', (data) => {
      console.error('[SocketClient] Error:', data.message);
      this.emitToListeners('error', data);
    });

    this.socket.on('pong', () => {
      this.emitToListeners('pong', {});
    });
  }

  /**
   * Attempt to reconnect
   */
  private attemptReconnect(): void {
    if (this.connectionState.reconnecting || this.isConnecting) {
      return; // Already reconnecting or connecting
    }

    if (this.connectionBlocked) {
      return; // Connection blocked - server not available
    }

    if (this.connectionState.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('[SocketClient] Max reconnect attempts reached');
      this.connectionBlocked = true; // Block further attempts
      this.emitToListeners('error', { 
        message: 'Failed to reconnect after maximum attempts' 
      });
      return;
    }

    this.connectionState.reconnecting = true;
    this.connectionState.reconnectAttempts++;

    const delay = this.reconnectDelay * this.connectionState.reconnectAttempts;
    console.log(`[SocketClient] Reconnecting in ${delay}ms (attempt ${this.connectionState.reconnectAttempts})`);

    this.reconnectTimer = setTimeout(() => {
      this.connectionState.reconnecting = false;
      this.connect().catch(error => {
        console.error('[SocketClient] Reconnect failed:', error);
        this.connectionState.reconnecting = false;
        // Don't recursively call attemptReconnect - let the error handler decide
      });
    }, delay);
  }

  /**
   * Disconnect socket
   */
  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.socket) {
      console.log('[SocketClient] Disconnecting...');
      this.socket.disconnect();
      this.socket = null;
    }

    this.isConnecting = false;
    this.connectionBlocked = false;
    this.cachedToken = null; // Clear cached token on disconnect
    this.hasAttemptedConnection = false;
    this.connectionState = {
      connected: false,
      authenticated: false,
      reconnecting: false,
      reconnectAttempts: 0,
    };
  }

  /**
   * Clear connection block (allows reconnection after server is started)
   */
  clearConnectionBlock(): void {
    this.connectionBlocked = false;
    this.connectionState.reconnectAttempts = 0;
  }

  /**
   * Emit event to server
   */
  emit<K extends keyof ClientToServerEvents>(
    event: K,
    data: Parameters<ClientToServerEvents[K]>[0]
  ): void {
    if (!this.socket?.connected) {
      throw new Error('Socket not connected');
    }

    // Log audio chunk emissions for debugging
    if (event === 'audio:chunk') {
      const chunkData = data as any;
      console.log(`[SocketClient] Emitting audio:chunk #${chunkData.sequenceNumber} (${(chunkData.size / 1024).toFixed(2)} KB)`);
    }

    (this.socket as any).emit(event, data);
  }

  /**
   * Listen to server events
   */
  on<K extends keyof ServerToClientEvents>(
    event: K,
    callback: (...args: Parameters<ServerToClientEvents[K]>) => void
  ): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    this.listeners.get(event)!.add(callback);

    // Return unsubscribe function
    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  /**
   * Listen to custom events (like 'connection', 'error')
   */
  addEventListener(event: string, callback: Function): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    this.listeners.get(event)!.add(callback);

    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  /**
   * Emit to internal listeners
   */
  private emitToListeners(event: string, data: any): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`[SocketClient] Listener error for ${event}:`, error);
        }
      });
    }
  }

  /**
   * Get connection state
   */
  getConnectionState(): ConnectionState {
    return { ...this.connectionState };
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  /**
   * Ping server
   */
  ping(): void {
    if (this.socket?.connected) {
      this.emit('ping', undefined as any);
    }
  }
}

// Singleton instance
let socketClientInstance: SocketClient | null = null;

export function getSocketClient(): SocketClient {
  if (typeof window === 'undefined') {
    throw new Error('SocketClient can only be used in browser environment');
  }

  if (!socketClientInstance) {
    socketClientInstance = new SocketClient();
  }

  return socketClientInstance;
}

export { SocketClient };

