'use client';

import { createAuthClient } from 'better-auth/react';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

export const authClient = createAuthClient({
  baseURL: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
  basePath: '/api/auth',
});

export const {
  useSession,
  signIn,
  signUp,
  signOut,
  getSession,
} = authClient;

// Custom hooks for better UX
export function useAuth() {
  const session = useSession();
  const router = useRouter();

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await signIn.email({
        email,
        password,
      });

      if (result.error) {
        throw new Error(result.error.message || 'Login failed');
      }

      return result;
    },
    []
  );

  const register = useCallback(
    async (email: string, password: string, name?: string) => {
      const result = await signUp.email({
        email,
        password,
        ...(name && { name }),
      } as any);

      if (result.error) {
        throw new Error(result.error.message || 'Registration failed');
      }

      return result;
    },
    []
  );

  const logout = useCallback(async () => {
    await signOut();
    router.push('/login');
  }, [router]);

  return {
    session: session.data,
    isLoading: session.isPending,
    isAuthenticated: !!session.data?.user,
    user: session.data?.user,
    login,
    register,
    logout,
  };
}
