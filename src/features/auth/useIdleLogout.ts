import { useEffect } from 'react';

const ACTIVITY = ['pointerdown', 'keydown', 'scroll', 'mousemove'] as const;
const KEY = 'prolinker.lastActivity';

/**
 * Sign out after `minutes` without activity. The timestamp is shared through
 * localStorage so work in one tab keeps the others alive, and a laptop that
 * slept past the limit is signed out as soon as it wakes.
 */
export function useIdleLogout(minutes: number, onIdle: () => void): void {
  useEffect(() => {
    const limit = minutes * 60_000;
    let last = 0;
    const touch = () => {
      const now = Date.now();
      if (now - last < 5000) return;
      last = now;
      localStorage.setItem(KEY, String(now));
    };
    touch();
    const timer = window.setInterval(() => {
      if (Date.now() - Number(localStorage.getItem(KEY) ?? last) >= limit) onIdle();
    }, 15_000);
    for (const name of ACTIVITY) window.addEventListener(name, touch, { passive: true });
    return () => {
      window.clearInterval(timer);
      for (const name of ACTIVITY) window.removeEventListener(name, touch);
    };
  }, [minutes, onIdle]);
}
