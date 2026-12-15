import { z } from 'zod';

/**
 * The web app only needs to know where the ProLinker API lives.
 * Database / Supabase settings live exclusively in backend/.env.
 */
/** The backend mounts every route under this prefix (backend/src/app.ts). */
const API_PREFIX = '/api/v1';

/**
 * Tolerant API base URL: trailing slashes are dropped, and a bare host such as
 * https://api.example.com gets the /api/v1 prefix (forgetting it made every call 404).
 */
export function normalizeApiUrl(value: string): string {
  const trimmed = value.replace(/\/+$/, '');
  if (/^https?:\/\/[^/]+$/.test(trimmed)) return trimmed + API_PREFIX;
  return trimmed || API_PREFIX;
}

const clientEnvSchema = z.object({
  VITE_API_URL: z
    .string()
    .trim()
    .min(1)
    .refine(
      (value) => value.startsWith('/') || /^https?:\/\//.test(value),
      'Must be a path like /api/v1 or a full URL like https://api.example.com/api/v1',
    )
    .transform(normalizeApiUrl)
    .default(API_PREFIX),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;

export type ClientEnvResult = { ok: true; env: ClientEnv } | { ok: false; issues: string[] };

export function parseClientEnv(source: ImportMetaEnv): ClientEnvResult {
  const parsed = clientEnvSchema.safeParse(source);
  if (parsed.success) return { ok: true, env: parsed.data };
  return {
    ok: false,
    issues: parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
  };
}
