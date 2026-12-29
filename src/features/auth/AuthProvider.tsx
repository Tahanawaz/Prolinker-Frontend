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

  // Validate an existing session and load its current profile.
  useEffect(() => {
    if (!authSession.get()) return;
    let cancelled = false;
    api.get<CurrentUser>('/auth/me').then(
      (me) => {
        if (cancelled || !authSession.get()) return;
        setUser(me);
        setStatus('authenticated');
      },
      (error: unknown) => {
        if (cancelled || !authSession.get()) return;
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
          queryClient.clear();
        }
      }),
    [queryClient],
  );

  const login = useCallback(async (email: string, password: string, rememberMe?: boolean) => {
    const result = await api.post<LoginResult>('/auth/login', { email, password });
    authSession.set(result.session, rememberMe);
    setUser(result.user);
    setStatus('authenticated');
    return result.user;
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const result = await api.post<RegisterResult>('/auth/register', input);
    // Email confirmation off (e.g. local dev): the user is signed in straight away.
    if (result.session) {
      authSession.set(result.session, false);
      const me = await api.get<CurrentUser>('/auth/me');
      setUser(me);
      setStatus('authenticated');
    }
    return result;
  }, []);

  const verifyEmail = useCallback(async (email: string, code: string) => {
    const result = await api.post<LoginResult>('/auth/verify-email', { email, code });
    authSession.set(result.session, false);
    setUser(result.user);
    setStatus('authenticated');
    return result.user;
  }, []);

  const resendCode = useCallback(async (email: string) => {
    await api.post('/auth/resend-code', { email });
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await api.get<CurrentUser>('/auth/me');
    if (authSession.get()) setUser(me);
  }, []);

  const logout = useCallback(() => {
    const session = authSession.get();
    authSession.clear();
    if (session) {
      void api
        .post('/auth/logout', undefined, {
          headers: { Authorization: `Bearer ${session.accessToken}` },
        })
        .catch(() => {
          // Local sign-out still works if server revocation fails.
        });
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, register, verifyEmail, resendCode, refreshUser, logout }),
    [status, user, login, register, verifyEmail, resendCode, refreshUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
