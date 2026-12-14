// COPIED from backend/shared by scripts/sync-shared.mjs. Do not edit here.
import { z } from 'zod';

import { BONUS_PERIODS, BONUS_STATUSES, COMPLAINT_STATUSES, REQUEST_STATUSES } from '../enums';
import { amountSchema, paginationQuerySchema } from './common';

export const disputeListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(COMPLAINT_STATUSES).optional(),
});
export type DisputeListQuery = z.infer<typeof disputeListQuerySchema>;

export const resolveDisputeSchema = z.strictObject({
  payWorker: z.boolean(),
  resolution: z.string().trim().min(5).max(1000),
  amount: amountSchema.optional(),
});
export type ResolveDisputeInput = z.infer<typeof resolveDisputeSchema>;

export const paymentListQuerySchema = paginationQuerySchema.extend({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
});
export type PaymentListQuery = z.infer<typeof paymentListQuerySchema>;

const bonusRuleFields = z.strictObject({
  name: z.string().trim().min(3).max(80),
  period: z.enum(BONUS_PERIODS),
  minJobs: z.number().int().min(1).max(10_000),
  minRating: z.number().min(0).max(5).multipleOf(0.1),
  bonusAmount: amountSchema,
  isActive: z.boolean(),
});
export const bonusRuleSchema = bonusRuleFields.partial({ isActive: true });
export type BonusRuleInput = z.infer<typeof bonusRuleSchema>;
export const bonusRuleUpdateSchema = bonusRuleFields
  .partial()
  .refine((data) => Object.keys(data).length > 0, { error: 'Nothing to update' });
export type BonusRuleUpdateInput = z.infer<typeof bonusRuleUpdateSchema>;

export const computeBonusesSchema = z.strictObject({
  period: z.enum(BONUS_PERIODS),
  /** Any day inside the month or year to award. */
  date: z.iso.date(),
});
export type ComputeBonusesInput = z.infer<typeof computeBonusesSchema>;

export const bonusListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(BONUS_STATUSES).optional(),
});
export type BonusListQuery = z.infer<typeof bonusListQuerySchema>;

export const updateBonusSchema = z.strictObject({
  status: z.enum(['approved', 'paid', 'rejected']),
});
export type UpdateBonusInput = z.infer<typeof updateBonusSchema>;

export const fundRequestSchema = z.strictObject({
  amount: amountSchema.max(100_000),
  reason: z.string().trim().min(20).max(2000),
});
export type FundRequestInput = z.infer<typeof fundRequestSchema>;

export const fundListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(REQUEST_STATUSES).optional(),
});
export type FundListQuery = z.infer<typeof fundListQuerySchema>;

export const reviewFundRequestSchema = z
  .strictObject({ approve: z.boolean(), note: z.string().trim().max(500).optional() })
  .refine((data) => data.approve || (data.note?.length ?? 0) >= 5, {
    path: ['note'],
    error: 'Please explain why the request was rejected',
  });
export type ReviewFundRequestInput = z.infer<typeof reviewFundRequestSchema>;
