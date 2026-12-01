import { z } from 'zod';

/**
 * The web app only needs to know where the ProLinker API lives.
 * Database / Supabase settings live exclusively in backend/.env.
 */
const clientEnvSchema = z.object({
  VITE_API_URL: z
    .string()
    .trim()
    .min(1)
    .refine(
      (value) => value.startsWith('/') || /^https?:\/\//.test(value),
      'Must be a path like /api/v1 or a full URL like https://api.example.com/api/v1',
    )
    .default('/api/v1'),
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
