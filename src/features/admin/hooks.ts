import { useEffect, useState } from 'react';

import { ApiClientError } from '@/lib/api';

export function useDebounced<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => {
      setDebounced(value);
    }, delay);
    return () => {
      clearTimeout(id);
    };
  }, [value, delay]);
  return debounced;
}

export function errorText(error: unknown): string {
  return error instanceof ApiClientError
    ? error.message
    : 'Something went wrong, please try again.';
}

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' });
