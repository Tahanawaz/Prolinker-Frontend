import { describe, expect, it } from 'vitest';

import { normalizeApiUrl, parseClientEnv } from '@/lib/envSchema';

const parse = (value?: string) =>
  parseClientEnv((value === undefined ? {} : { VITE_API_URL: value }) as unknown as ImportMetaEnv);

describe('VITE_API_URL', () => {
  it('defaults to the dev proxy path', () => {
    expect(parse()).toEqual({ ok: true, env: { VITE_API_URL: '/api/v1' } });
  });

  it('adds /api/v1 to a bare host (the production 404 bug)', () => {
    expect(normalizeApiUrl('https://prolinker-backend-jfnp.onrender.com')).toBe(
      'https://prolinker-backend-jfnp.onrender.com/api/v1',
    );
    expect(normalizeApiUrl('https://api.example.com/')).toBe('https://api.example.com/api/v1');
  });

  it('keeps a full URL that already has a path, minus trailing slashes', () => {
    expect(normalizeApiUrl('https://api.example.com/api/v1/')).toBe(
      'https://api.example.com/api/v1',
    );
    expect(normalizeApiUrl('/api/v1')).toBe('/api/v1');
  });

  it('rejects values that are neither a path nor an http(s) URL', () => {
    expect(parse('api.example.com').ok).toBe(false);
  });
});
