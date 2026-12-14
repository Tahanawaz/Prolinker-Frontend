import { zodResolver } from '@hookform/resolvers/zod';
import type { FieldValues, Path, Resolver, UseFormSetError } from 'react-hook-form';
import type { z } from 'zod';

import { ApiClientError } from './api';

/**
 * Show the API's field errors under the matching inputs.
 * Returns false when nothing could be placed, so the caller shows a general message.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): boolean {
  if (!(error instanceof ApiClientError) || !error.details) return false;
  let placed = false;
  for (const [key, messages] of Object.entries(error.details)) {
    const name = key.replace(/^body\./, '').split('.')[0];
    const field = fields.find((f) => f === name);
    if (field && messages[0]) {
      setError(field, { type: 'server', message: messages[0] });
      placed = true;
    }
  }
  return placed;
}

/** A Zod resolver whose messages come from the page's translations, keyed by field. */
export function translatedResolver<S extends z.ZodType<FieldValues, FieldValues>>(
  schema: S,
  messages: Partial<Record<string, string>>,
): Resolver<z.input<S>, unknown, z.output<S>> {
  const base = zodResolver(schema) as unknown as Resolver<z.input<S>, unknown, z.output<S>>;
  return async (values, context, options) => {
    const result = await base(values, context, options);
    const errors = result.errors as Record<string, { message?: string } | undefined>;
    for (const [field, error] of Object.entries(errors)) {
      const message = messages[field];
      if (error && message) error.message = message;
    }
    return result;
  };
}
