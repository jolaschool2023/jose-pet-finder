'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { LoginInput, RegisterInput, UserDto } from '@petfinder/shared';
import { authApi } from '@/lib/api';
import {
  AUTH_EXPIRED_EVENT,
  clearTokens,
  getTokens,
  setTokens,
  TOKENS_EVENT,
} from '@/lib/tokens';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  user: UserDto | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  login: (input: LoginInput) => Promise<UserDto>;
  register: (input: RegisterInput) => Promise<UserDto>;
  logout: () => Promise<void>;
  refresh: () => Promise<boolean>;
  setUser: (user: UserDto | null) => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = React.useState<UserDto | null>(null);
  const [status, setStatus] = React.useState<AuthStatus>('loading');

  React.useEffect(() => {
    let active = true;
    const tokens = getTokens();

    if (!tokens) {
      setStatus('unauthenticated');
      return;
    }

    authApi
      .me()
      .then((me) => {
        if (!active) return;
        setUser(me);
        setStatus('authenticated');
      })
      .catch(() => {
        if (!active) return;
        clearTokens();
        setUser(null);
        setStatus('unauthenticated');
      });

    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    const handleTokensChanged = () => {
      if (!getTokens()) {
        setUser(null);
        setStatus('unauthenticated');
      }
    };
    const handleExpired = () => {
      clearTokens();
      setUser(null);
      setStatus('unauthenticated');
    };

    window.addEventListener(TOKENS_EVENT, handleTokensChanged);
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => {
      window.removeEventListener(TOKENS_EVENT, handleTokensChanged);
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    };
  }, []);

  const login = React.useCallback(
    async (input: LoginInput) => {
      const response = await authApi.login(input);
      setTokens({ accessToken: response.accessToken, refreshToken: response.refreshToken });
      setUser(response.user);
      setStatus('authenticated');
      queryClient.removeQueries({ queryKey: ['users', 'me'] });
      return response.user;
    },
    [queryClient],
  );

  const register = React.useCallback(
    async (input: RegisterInput) => {
      const response = await authApi.register(input);
      setTokens({ accessToken: response.accessToken, refreshToken: response.refreshToken });
      setUser(response.user);
      setStatus('authenticated');
      return response.user;
    },
    [],
  );

  const logout = React.useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Cerramos la sesión localmente aunque el API no responda.
    } finally {
      clearTokens();
      setUser(null);
      setStatus('unauthenticated');
      queryClient.removeQueries({ queryKey: ['users', 'me'] });
      queryClient.removeQueries({ queryKey: ['notifications'] });
    }
  }, [queryClient]);

  const refresh = React.useCallback(async () => {
    const tokens = getTokens();
    if (!tokens) return false;
    try {
      const refreshed = await authApi.refresh(tokens.refreshToken);
      setTokens(refreshed);
      const me = await authApi.me();
      setUser(me);
      setStatus('authenticated');
      return true;
    } catch {
      clearTokens();
      setUser(null);
      setStatus('unauthenticated');
      return false;
    }
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated' && Boolean(user),
      login,
      register,
      logout,
      refresh,
      setUser,
    }),
    [user, status, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext);
  if (!context) throw new Error('useAuth debe utilizarse dentro de <AuthProvider>.');
  return context;
}
