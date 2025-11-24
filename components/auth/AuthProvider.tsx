'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useSession } from '@/lib/auth/client';

interface AuthContextType {
  user: any;
  isLoading: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  isAuthenticated: false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Set loading to false once we have session data (or confirmed no session)
    if (!session.isPending) {
      setIsLoading(false);
    }
  }, [session.isPending]);

  const value = {
    user: session.data?.user || null,
    isLoading: session.isPending || isLoading,
    isAuthenticated: !!session.data?.user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}