import type { AuthSession } from '@prolinker/shared';

/**
 * The signed-in user's tokens, issued by the ProLinker API (the browser never
 * talks to the database or Supabase directly).
 *
 * Persisted in localStorage so a refresh keeps you signed in. Access tokens
 * are short-lived and rotated via /auth/refresh. The strict CSP planned for
 * production limits XSS exposure; moving to httpOnly cookies is a possible
 * future hardening step.
 */
const STORAGE_KEY = 'prolinker.session';

type Listener = (session: AuthSession | null) => void;

function isSession(value: unknown): value is AuthSession {
  return (
    typeof value === 'object' &&
    value !== null &&
    'accessToken' in value &&
    typeof value.accessToken === 'string' &&
    'refreshToken' in value &&
    typeof value.refreshToken === 'string' &&
    'expiresAt' in value &&
    typeof value.expiresAt === 'number'
  );
}

function readStored(): AuthSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

let current: AuthSession | null = readStored();
const listeners = new Set<Listener>();

function emit(): void {
  for (const listener of listeners) listener(current);
}

export const authSession = {
  get(): AuthSession | null {
    return current;
  },

  set(session: AuthSession): void {
    current = session;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // storage unavailable: keep the session in memory only
    }
    emit();
  },

  clear(): void {
    current = null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    emit();
  },

  /** Notified on sign-in, refresh and sign-out. Returns an unsubscribe function. */
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
