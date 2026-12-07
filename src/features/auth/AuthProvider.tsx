import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, ApiClientError } from '@/lib/api';
import { authSession } from '@/lib/authSession';
import type { CurrentUser, LoginResult, RegisterInput, RegisterResult } from '@/types/api';

import { AuthContext, type AuthContextValue, type AuthStatus } from './authContext';

/**
 * Owns "who is signed in". Tokens live in `authSession`; the profile (incl.
 * role) always comes from the API, never from the token.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>(() =>
    authSession.get() ? 'loading' : 'anonymous',
  );

  // Restore the session on page load.
  useEffect(() => {
    if (!authSession.get()) return;
    let cancelled = false;
    api.get<CurrentUser>('/auth/me').then(
      (me) => {
        if (cancelled) return;
        setUser(me);
        setStatus('authenticated');
      },
      (error: unknown) => {
        if (cancelled) return;
        // Only a rejected token means "signed out"; a network blip keeps the tokens.
        if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) {
          authSession.clear();
        }
        setUser(null);
        setStatus('anonymous');
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  // React to sign-out from anywhere (e.g. a refresh token that expired).
  useEffect(
    () =>
      authSession.subscribe((session) => {
        if (!session) {
          setUser(null);
          setStatus('anonymous');
        }
      }),
    [],
  );

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.post<LoginResult>('/auth/login', { email, password });
    authSession.set(result.session);
    setUser(result.user);
    setStatus('authenticated');
    return result.user;
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const result = await api.post<RegisterResult>('/auth/register', input);
    // Email confirmation off (e.g. local dev): the user is signed in straight away.
    if (result.session) {
      authSession.set(result.session);
      const me = await api.get<CurrentUser>('/auth/me');
      setUser(me);
      setStatus('authenticated');
    }
    return result;
  }, []);

  const verifyEmail = useCallback(async (email: string, code: string) => {
    const result = await api.post<LoginResult>('/auth/verify-email', { email, code });
    authSession.set(result.session);
    setUser(result.user);
    setStatus('authenticated');
    return result.user;
  }, []);

  const resendCode = useCallback(async (email: string) => {
    await api.post('/auth/resend-code', { email });
  }, []);

  const refreshUser = useCallback(async () => {
    setUser(await api.get<CurrentUser>('/auth/me'));
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Even if the server is unreachable, forget the session locally.
    } finally {
      authSession.clear();
      queryClient.clear();
    }
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, register, verifyEmail, resendCode, refreshUser, logout }),
    [status, user, login, register, verifyEmail, resendCode, refreshUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
