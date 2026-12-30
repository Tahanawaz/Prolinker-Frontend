/**
 * Form schemas. The rules come from the API's own schemas (src/shared); these
 * only adapt them to what inputs hand over (strings, blanks, percentages).
 */
import { z } from 'zod';

import { registerSchema, passwordSchema } from '@/shared/schemas/auth';
import { categoryCreateSchema } from '@/shared/schemas/admin';
import { createBookingSchema } from '@/shared/schemas/booking';
import {
  amountSchema,
  citySchema,
  cnicSchema,
  personNameSchema,
  pkPhoneSchema,
} from '@/shared/schemas/common';

const stripSpaces = (v: string) => v.replace(/\s/g, '');

export const signupFormSchema = z
  .object({
    ...registerSchema.shape,
    phone: z
      .string()
      .transform((v) => stripSpaces(v) || undefined)
      .pipe(pkPhoneSchema.optional()),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((v) => v, 'You must accept the terms'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Passwords do not match',
  });

export const contactFormSchema = z.object({
  name: personNameSchema,
  email: registerSchema.shape.email,
  phone: z
    .string()
    .transform(stripSpaces)
    .pipe(z.union([z.literal(''), pkPhoneSchema])),
  topic: z.string().min(1),
  message: z.string().trim().min(10).max(2000),
});

export const profileFormSchema = z.object({
  fullName: personNameSchema,
  phone: z
    .string()
    .transform((v) => stripSpaces(v) || null)
    .pipe(pkPhoneSchema.nullable()),
  city: z
    .string()
    .transform((v) => v || null)
    .pipe(citySchema.nullable()),
});

export const passwordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password').max(72),
    newPassword: passwordSchema,
    confirm: z.string(),
  })
  .refine((d) => d.newPassword === d.confirm, {
    path: ['confirm'],
    error: 'Passwords do not match',
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    path: ['newPassword'],
    error: 'New password must be different from the current one',
  });

export const SLOTS = [
  { value: 'morning', label: 'Morning', hours: '9 AM – 12 PM', start: '09:00' },
  { value: 'afternoon', label: 'Afternoon', hours: '1 PM – 4 PM', start: '13:00' },
  { value: 'evening', label: 'Evening', hours: '5 PM – 8 PM', start: '17:00' },
] as const;

export const BOOKING_WINDOW_MS = 90 * 86_400_000;

export function pakistanDate(timestamp: number): string {
  return new Date(timestamp + 5 * 3_600_000).toISOString().slice(0, 10);
}

/** A day and slot as an instant, in Pakistan time. */
export function slotStart(date: string, slot: string): Date {
  const start = SLOTS.find((s) => s.value === slot)?.start ?? '09:00';
  return new Date(`${date}T${start}:00+05:00`);
}

export const bookingFormSchema = z
  .object({
    categoryId: z.uuid('Choose a service'),
    description: createBookingSchema.shape.description,
    address: createBookingSchema.shape.address,
    date: z.iso.date('Choose a date'),
    timeSlot: createBookingSchema.shape.timeSlot,
  })
  .refine((v) => slotStart(v.date, v.timeSlot).getTime() > Date.now(), {
    path: ['timeSlot'],
    error: 'This slot has passed. Choose a later slot or date.',
  })
  .refine((v) => slotStart(v.date, v.timeSlot).getTime() < Date.now() + BOOKING_WINDOW_MS, {
    path: ['date'],
    error: 'Bookings can be made up to 90 days ahead',
  });

export const completeJobFormSchema = z.object({
  finalAmount: z
    .string()
    .transform((v) => (v.trim() === '' ? undefined : Number(v)))
    .pipe(amountSchema),
});

export const workerFormSchema = z.object({
  categoryIds: z
    .array(z.string())
    .min(1, 'Choose at least one category')
    .max(8, 'Choose up to 8 categories'),
  cnicNumber: cnicSchema,
  skills: z
    .string()
    .transform((v) =>
      v
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    )
    .refine((list) => list.length > 0, 'Add at least one skill')
    .refine((list) => list.length <= 30, 'Add up to 30 skills')
    .refine(
      (list) => list.every((s) => s.length >= 2 && s.length <= 40),
      'Each skill: 2–40 letters',
    ),
  experienceYears: z
    .number('Enter your years of experience')
    .int('Use whole years')
    .min(0, 'Cannot be negative')
    .max(60, 'Cannot be more than 60'),
  hourlyRate: z
    .string()
    .transform((v) => (v.trim() === '' ? null : Number(v)))
    .pipe(
      z
        .number('Enter a valid amount')
        .positive('Enter a rate above zero')
        .max(100_000, 'Rate is too high')
        .nullable(),
    ),
  serviceArea: z.string().trim().min(2, 'Enter your service area').max(200),
  bio: z
    .string()
    .trim()
    .max(1000, 'Keep it under 1000 characters')
    .transform((v) => v || null),
});

export const categoryFormSchema = z.object({
  name: categoryCreateSchema.shape.name,
  slug: categoryCreateSchema.shape.slug,
  nameUr: z.string().trim().max(60),
  icon: z.string().trim().max(60),
  sortOrder: z.number('Enter a number').int().min(0).max(1000),
});

const percent = (max: number) =>
  z
    .string()
    .transform((v) => (v.trim() === '' ? undefined : Number(v)))
    .pipe(
      z
        .number('Enter a number')
        .min(0, 'Cannot be negative')
        .max(max, `Cannot be more than ${max}`),
    );

export const settingsFormSchema = z.object({ commission: percent(50), fund: percent(100) });

export const rejectFormSchema = z.object({
  note: z.string().trim().min(5, 'Explain what the worker should fix').max(1000),
});

/** A money field typed as text. */
const moneyText = z
  .string()
  .transform((v) => (v.trim() === '' ? undefined : Number(v)))
  .pipe(amountSchema);

export const fundFormSchema = z.object({
  amount: moneyText.pipe(z.number().max(100_000, 'You can ask for up to PKR 100,000')),
  reason: z.string().trim().min(20, 'Explain in at least 20 characters').max(2000),
});

export const resolveFormSchema = z.object({
  outcome: z.enum(['pay', 'cancel']),
  amount: z
    .string()
    .transform((v) => (v.trim() === '' ? undefined : Number(v)))
    .pipe(amountSchema.optional()),
  resolution: z.string().trim().min(5, 'Explain your decision').max(1000),
});
