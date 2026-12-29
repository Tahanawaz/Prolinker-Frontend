import { z } from 'zod';

import type { AuthSession } from '@/types/api';

type Listener = (session: AuthSession | null) => void;

const REMEMBERED_SESSION_KEY = 'prolinker.rememberedSession';
const storedSessionSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.number(),
  tokenType: z.literal('bearer'),
});

function readRememberedSession(): AuthSession | null {
  try {
    // Sessions saved before opt-in was introduced must not be restored.
    localStorage.removeItem('prolinker.session');
    const stored = localStorage.getItem(REMEMBERED_SESSION_KEY);
    if (!stored) return null;
    const result = storedSessionSchema.safeParse(JSON.parse(stored));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

let current = readRememberedSession();
let remembered = current !== null;
const listeners = new Set<Listener>();

function saveRememberedSession(): void {
  try {
    if (remembered && current) {
      localStorage.setItem(REMEMBERED_SESSION_KEY, JSON.stringify(current));
    } else {
      localStorage.removeItem(REMEMBERED_SESSION_KEY);
    }
  } catch {
    // Sign-in still works in memory when storage is unavailable.
  }
}

function emit(): void {
  for (const listener of listeners) listener(current);
}

export const authSession = {
  get(): AuthSession | null {
    return current;
  },

  set(session: AuthSession, rememberMe = remembered): void {
    current = session;
    remembered = rememberMe;
    saveRememberedSession();
    emit();
  },

  clear(): void {
    current = null;
    remembered = false;
    saveRememberedSession();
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
