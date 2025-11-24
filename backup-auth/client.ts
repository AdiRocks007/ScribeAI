'use client';

import { createAuthClient } from 'better-auth/react';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

// Get base URL - prioritize explicit env var, fallback to window location in browser, then localhost
const getBaseURL = () => {
  if (typeof window !== 'undefined') {
    // Client-side: use window location or env var
    return process.env.NEXT_PUBLIC_BETTER_AUTH_URL || window.location.origin;
  }
  // Server-side: use env var or default
  return process.env.NEXT_PUBLIC_BETTER_AUTH_URL || process.env.BETTER_AUTH_URL || 'http://localhost:3000';
};

export const authClient = createAuthClient({
  baseURL: getBaseURL(),
  basePath: '/api/auth',
});

export const {
  useSession,
  signIn,
  signUp,
  signOut,
  useListSessions,
  getSession,
} = authClient;

// Custom hooks for better UX
export function useAuth() {
  const session = useSession();
  const router = useRouter();

  const login = useCallback(
    async (email: string, password: string, rememberMe = false) => {
      try {
        const result = await signIn.email({
          email,
          password,
          rememberMe,
        });

        if (result.error) {
          throw new Error(result.error.message);
        }

        return result;
      } catch (error) {
        console.error('Login error:', error);
        throw error;
      }
    },
    []
  );

  const register = useCallback(
    async (email: string, password: string, name?: string) => {
      try {
        const result = await signUp.email({
          email,
          password,
          name,
        });

        if (result.error) {
          const errorMessage = result.error.message || 'Registration failed';
          console.error('Registration error:', result.error);
          throw new Error(errorMessage);
        }

        return result;
      } catch (error) {
        console.error('Registration error:', error);
        
        // Provide more helpful error messages
        if (error instanceof Error) {
          // Check for network errors
          if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
            throw new Error('Unable to connect to server. Please check your internet connection and ensure the server is running.');
          }
          throw error;
        }
        
        throw new Error('An unexpected error occurred during registration. Please try again.');
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await signOut();
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  }, [router]);

  const redirectToLogin = useCallback(() => {
    router.push('/login');
  }, [router]);

  const redirectToDashboard = useCallback(() => {
    router.push('/record');
  }, [router]);

  return {
    session: session.data,
    isLoading: session.isPending,
    isAuthenticated: !!session.data?.user,
    user: session.data?.user,
    login,
    register,
    logout,
    redirectToLogin,
    redirectToDashboard,
  };
}

// Session management utilities
export async function getServerSession() {
  try {
    const session = await getSession();
    return session;
  } catch (error) {
    console.error('Failed to get server session:', error);
    return null;
  }
}

export function isAuthenticated(session: any): boolean {
  return !!session?.user;
}

export function requireAuth(session: any) {
  if (!isAuthenticated(session)) {
    throw new Error('Authentication required');
  }
  return session;
}