/**
 * React Hook for Socket.io
 * Provides easy access to socket client in React components
 */

'use client';

import { useEffect, useState, useCallback } from 'react';
import { getSocketClient } from '@/lib/socket/client';
import {
  ServerToClientEvents,
  ClientToServerEvents,
  ConnectionState,
  SessionStartData,
  AudioChunkData,
  SessionActionData,
} from '@/types/socket.types';

export function useSocket() {
  const [connectionState, setConnectionState] = useState<ConnectionState>({
    connected: false,
    authenticated: false,
    reconnecting: false,
    reconnectAttempts: 0,
  });
  const [socketError, setSocketError] = useState<string | null>(null);

  const socketClient = getSocketClient();

  // Auto-connect on mount (only once)
  useEffect(() => {
    let isMounted = true;
    let hasAttemptedConnection = false;

    const connect = async () => {
      // Prevent multiple connection attempts
      if (hasAttemptedConnection) {
        return;
      }

      // Check if already connected
      const currentState = socketClient.getConnectionState();
      if (currentState.connected) {
        if (isMounted) {
          setConnectionState(currentState);
        }
        return;
      }

      try {
        hasAttemptedConnection = true;
        setSocketError(null);
        await socketClient.connect();
        if (isMounted) {
          setConnectionState(socketClient.getConnectionState());
        }
      } catch (error) {
        if (isMounted) {
          console.error('[useSocket] Connection failed:', error);
          setSocketError(error instanceof Error ? error.message : 'Failed to connect to server');
          setConnectionState(socketClient.getConnectionState());
        }
      }
    };

    // Small delay to ensure component is fully mounted
    const timeoutId = setTimeout(() => {
      connect();
    }, 100);

    // Listen for connection changes
    const unsubscribeConnection = socketClient.addEventListener('connection', (data: any) => {
      if (isMounted) {
        setConnectionState(socketClient.getConnectionState());
        if (data.connected) {
          setSocketError(null); // Clear error on successful connection
        }
      }
    });

    // Listen for errors
    const unsubscribeError = socketClient.addEventListener('error', (data: any) => {
      if (isMounted) {
        setSocketError(data.message || 'Socket connection error');
        setConnectionState(socketClient.getConnectionState());
      }
    });

    // Cleanup on unmount
    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      unsubscribeConnection();
      unsubscribeError();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - only run once on mount

  // Event emitters
  const startSession = useCallback((data: SessionStartData) => {
    socketClient.emit('session:start', data);
  }, []);

  const sendAudioChunk = useCallback((data: AudioChunkData) => {
    socketClient.emit('audio:chunk', data);
  }, []);

  const pauseSession = useCallback((data: SessionActionData) => {
    socketClient.emit('session:pause', data);
  }, []);

  const resumeSession = useCallback((data: SessionActionData) => {
    socketClient.emit('session:resume', data);
  }, []);

  const stopSession = useCallback((data: SessionActionData) => {
    socketClient.emit('session:stop', data);
  }, []);

  const ping = useCallback(() => {
    socketClient.ping();
  }, []);

  // Event listeners
  const on = useCallback(<K extends keyof ServerToClientEvents>(
    event: K,
    callback: (...args: Parameters<ServerToClientEvents[K]>) => void
  ) => {
    return socketClient.on(event, callback);
  }, []);

  const addEventListener = useCallback((event: string, callback: Function) => {
    return socketClient.addEventListener(event, callback);
  }, []);

  return {
    // Connection state
    ...connectionState,
    socketError,
    
    // Actions
    startSession,
    sendAudioChunk,
    pauseSession,
    resumeSession,
    stopSession,
    ping,
    
    // Event listeners
    on,
    addEventListener,
    
    // Utility
    disconnect: () => socketClient.disconnect(),
    reconnect: async () => {
      const currentState = socketClient.getConnectionState();
      // Don't reconnect if already connected or connecting
      if (currentState.connected || currentState.reconnecting) {
        return;
      }
      
      setSocketError(null);
      try {
        await socketClient.connect();
        setConnectionState(socketClient.getConnectionState());
      } catch (error) {
        setSocketError(error instanceof Error ? error.message : 'Failed to reconnect');
        setConnectionState(socketClient.getConnectionState());
      }
    },
  };
}

