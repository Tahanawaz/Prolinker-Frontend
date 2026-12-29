import { createContext, useContext } from 'react';

import type { CurrentUser, RegisterInput, RegisterResult } from '@/types/api';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthContextValue {
  status: AuthStatus;
  user: CurrentUser | null;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<CurrentUser>;
  register: (input: RegisterInput) => Promise<RegisterResult>;
  /** Confirm the emailed code; signs the user in on success. */
  verifyEmail: (email: string, code: string) => Promise<CurrentUser>;
  resendCode: (email: string) => Promise<void>;
  /** Re-read the signed-in user's profile from the API (e.g. after editing it). */
  refreshUser: () => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}

/**
 * Only allow in-app redirect targets after login ("/dashboard", "/bookings?x=1").
 * Rejects absolute and protocol-relative URLs to prevent open redirects.
 */
export function safeRedirectPath(value: string | null, fallback = '/dashboard'): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return fallback;
  }
  return value;
}
