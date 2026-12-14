// COPIED from backend/shared by scripts/sync-shared.mjs. Do not edit here.
import { z } from 'zod';

import { BOOKING_STATUSES, PAYMENT_METHODS, TIME_SLOTS } from '../enums';
import {
  amountSchema,
  citySchema,
  paginationQuerySchema,
  reasonSchema,
  uuidSchema,
} from './common';

const MAX_DAYS_AHEAD = 90;

export const createBookingSchema = z.strictObject({
  workerId: uuidSchema,
  categoryId: uuidSchema,
  description: z.string().trim().min(10, 'Describe the job in at least 10 characters').max(2000),
  address: z.string().trim().min(5, 'Enter the full address').max(300),
  city: citySchema.optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  timeSlot: z.enum(TIME_SLOTS, 'Choose a time slot'),
  scheduledAt: z.iso
    .datetime({ offset: true })
    .refine((value) => new Date(value).getTime() > Date.now(), 'Choose a time in the future')
    .refine(
      (value) => new Date(value).getTime() < Date.now() + MAX_DAYS_AHEAD * 86_400_000,
      `Bookings can be made up to ${MAX_DAYS_AHEAD} days ahead`,
    ),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const bookingListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(BOOKING_STATUSES).optional(),
});
export type BookingListQuery = z.infer<typeof bookingListQuerySchema>;

export const acceptBookingSchema = z.strictObject({ quotedAmount: amountSchema.optional() });
export type AcceptBookingInput = z.infer<typeof acceptBookingSchema>;

export const completeBookingSchema = z.strictObject({ finalAmount: amountSchema });
export type CompleteBookingInput = z.infer<typeof completeBookingSchema>;

export const confirmBookingSchema = z.strictObject({
  method: z.enum(PAYMENT_METHODS).default('cash'),
});
export type ConfirmBookingInput = z.infer<typeof confirmBookingSchema>;

export const disputeSchema = z.strictObject({ description: z.string().trim().min(10).max(2000) });
export type DisputeInput = z.infer<typeof disputeSchema>;

export const reviewSchema = z.strictObject({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10, 'Write at least 10 characters').max(500),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

export const reasonBodySchema = z.strictObject({ reason: reasonSchema.optional() });
export type ReasonBodyInput = z.infer<typeof reasonBodySchema>;
