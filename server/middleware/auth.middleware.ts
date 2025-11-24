/**
 * Socket.io Authentication Middleware
 * Verifies Better Auth sessions and attaches userId to socket
 */

import { Socket } from 'socket.io';
import { auth } from '../../lib/auth/better-auth.config';
import { SocketErrorCode } from '../../types/socket.types';

export const authMiddleware = async (socket: Socket, next: (err?: Error) => void) => {
  try {
    console.log(`[Auth Middleware] Authenticating socket: ${socket.id}`);

    // Get token from handshake auth or query
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      console.error(`[Auth Middleware] No token provided for socket: ${socket.id}`);
      return next(new Error(SocketErrorCode.AUTHENTICATION_FAILED));
    }

    // Verify session with Better Auth
    try {
      const session = await auth.api.getSession({
        headers: {
          authorization: `Bearer ${token}`,
          cookie: socket.handshake.headers.cookie || '',
        },
      });

      if (!session || !session.user) {
        console.error(`[Auth Middleware] Invalid session for socket: ${socket.id}`);
        return next(new Error(SocketErrorCode.AUTHENTICATION_FAILED));
      }

      // Attach user data to socket
      socket.data.userId = session.user.id;
      socket.data.authenticated = true;

      console.log(`[Auth Middleware] Authenticated user: ${session.user.id} for socket: ${socket.id}`);
      next();
    } catch (authError) {
      console.error(`[Auth Middleware] Auth verification failed:`, authError);
      return next(new Error(SocketErrorCode.AUTHENTICATION_FAILED));
    }
  } catch (error) {
    console.error(`[Auth Middleware] Error:`, error);
    next(new Error(SocketErrorCode.SERVER_ERROR));
  }
};

