import { createContext, useContext } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export type AppUser = {
  id: number;
  email: string;
  name?: string | null;
  role: 'user' | 'partner' | 'admin';
  isPremium: boolean;
};

type AuthState = { authenticated: true; user: AppUser } | { authenticated: false; user: null };

type AuthContextValue = {
  state: AuthState | undefined;
  loading: boolean;
  login: () => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type SessionResponse = {
  authenticated: boolean;
  user?: AppUser;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => apiClient.get<SessionResponse>('/auth/me'),
  });

  const login = () => {
    window.location.href = `${import.meta.env.VITE_API_URL}/auth/login`;
  };

  const logout = async () => {
    await apiClient.post('/auth/logout', {});
    await refetch();
  };

  const value: AuthContextValue = {
    state: data?.authenticated
      ? { authenticated: true, user: data.user as AppUser }
      : { authenticated: false, user: null },
    loading: isLoading,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
