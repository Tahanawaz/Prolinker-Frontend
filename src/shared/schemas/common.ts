// COPIED from backend/shared by scripts/sync-shared.mjs. Do not edit here.
import { z } from 'zod';

export const uuidSchema = z.uuid();

/** Pakistani mobile in E.164-ish form: +923001234567 or 03001234567. */
export const pkPhoneSchema = z
  .string()
  .trim()
  .regex(/^(\+92|0)3\d{9}$/, 'Enter a valid Pakistani mobile number (e.g. 03001234567)')
  .transform((value) => (value.startsWith('0') ? `+92${value.slice(1)}` : value));

/** CNIC in the standard 12345-1234567-1 format. */
export const cnicSchema = z
  .string()
  .trim()
  .regex(/^\d{5}-\d{7}-\d$/, 'CNIC must look like 12345-1234567-1');

export const citySchema = z.string().trim().min(2, 'Select your city').max(80);

/** Letters in any script (including Urdu) and spaces. */
export const personNameSchema = z
  .string()
  .trim()
  .min(3, 'Name must be at least 3 characters')
  .max(50, 'Name must be at most 50 characters')
  .regex(/^[\p{L}\p{M} ]+$/u, 'Use letters and spaces only');

/** Money in PKR, up to 2 decimals, positive. */
export const amountSchema = z
  .number('Enter a valid amount')
  .positive('Enter an amount above zero')
  .max(10_000_000, 'Amount is too large')
  .multipleOf(0.01, 'At most 2 decimal places');

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** Query-string boolean: accepts true/false/1/0 (z.coerce.boolean treats "false" as true). */
export const queryBooleanSchema = z
  .enum(['true', 'false', '1', '0'])
  .transform((value) => value === 'true' || value === '1');

/**
 * Free-text search term from a query string. Letters (any script, incl. Urdu),
 * digits, spaces and a few email-safe symbols only: no filter-syntax characters.
 */
export const searchTermSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[\p{L}\p{M}\p{N}\s@.+_-]+$/u, 'Search contains unsupported characters');

export const idParamsSchema = z.object({ id: uuidSchema });
export type IdParams = z.infer<typeof idParamsSchema>;

export const reasonSchema = z.string().trim().min(3).max(500);
