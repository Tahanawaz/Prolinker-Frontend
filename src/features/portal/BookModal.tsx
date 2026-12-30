import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, MapPin, Send } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import type { z } from 'zod';

import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import { Avatar, Modal } from '@/components/app/ui';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { FormAlert } from '@/components/ui/FormAlert';
import {
  BOOKING_WINDOW_MS,
  bookingFormSchema,
  pakistanDate,
  SLOTS,
  slotStart,
} from '@/features/forms/schemas';
import { api, ApiClientError } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import type { Category, PublicWorker } from '@/types/api';

type BookingValues = z.output<typeof bookingFormSchema>;

function isFutureSlot(date: string, slot: BookingValues['timeSlot'], now: number) {
  const startsAt = slotStart(date, slot).getTime();
  return startsAt > now && startsAt < now + BOOKING_WINDOW_MS;
}

export function BookModal({
  worker,
  categories,
  onClose,
}: {
  worker: PublicWorker;
  categories: Category[];
  onClose: () => void;
}) {
  const { toast } = useFeedback();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const formId = useId();
  const [openedAt] = useState(Date.now);
  const today = pakistanDate(openedAt);
  const todaySlot = SLOTS.find((slot) => isFutureSlot(today, slot.value, openedAt));
  const options = categories.filter((c) => worker.categoryIds.includes(c.id));
  const firstCategory = options[0]?.id;
  const { register, handleSubmit, control, getValues, setValue, setError, clearErrors, formState } =
    useForm<z.input<typeof bookingFormSchema>, unknown, BookingValues>({
      resolver: zodResolver(bookingFormSchema),
      defaultValues: {
        categoryId: firstCategory ?? '',
        description: '',
        address: '',
        date: todaySlot ? today : pakistanDate(openedAt + 86_400_000),
        timeSlot: todaySlot?.value ?? 'morning',
      },
    });
  const date = useWatch({ control, name: 'date' });
  const dateField = register('date');
  const errors = formState.errors;

  useEffect(() => {
    if (firstCategory && !getValues('categoryId')) {
      setValue('categoryId', firstCategory, { shouldValidate: true });
    }
  }, [firstCategory, getValues, setValue]);

  const book = useMutation({
    mutationFn: ({ date, ...v }: BookingValues) =>
      api.post('/bookings', {
        ...v,
        workerId: worker.id,
        scheduledAt: slotStart(date, v.timeSlot).toISOString(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['bookings'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast('Booking request sent');
      onClose();
      void navigate('/dashboard/bookings');
    },
    onError: (e) => {
      const scheduleError =
        e instanceof ApiClientError ? e.details?.['body.scheduledAt']?.[0] : undefined;
      if (scheduleError) setError('timeSlot', { type: 'server', message: scheduleError });
      const fieldError = applyServerErrors(e, setError, [
        'categoryId',
        'description',
        'address',
        'timeSlot',
      ]);
      if (!fieldError && !scheduleError) {
        setError('root.server', { type: 'server', message: errorText(e) });
      }
    },
  });
  return (
    <Modal
      title="Request a booking"
      description="Choose a service and a time in Pakistan Standard Time."
      onClose={() => {
        if (!book.isPending) onClose();
      }}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={book.isPending}>
            Cancel
          </Button>
          <Button form={formId} type="submit" size="sm" disabled={book.isPending || !firstCategory}>
            <Send className="h-4 w-4" aria-hidden="true" />
            {book.isPending ? 'Sending…' : 'Send request'}
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        className="grid gap-4"
        onSubmit={(e) => {
          void handleSubmit((v) => {
            book.mutate(v);
          })(e);
        }}
        noValidate
      >
        <div className="flex items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50/50 p-3">
          <Avatar name={worker.fullName} src={worker.avatarUrl} />
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-semibold text-ink">{worker.fullName}</p>
            {worker.serviceArea || worker.city ? (
              <p className="mt-0.5 flex items-start gap-1 text-xs text-ink-soft">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                {worker.serviceArea ?? worker.city}
              </p>
            ) : null}
          </div>
          {worker.hourlyRate !== null ? (
            <p className="text-end text-xs font-semibold text-brand-800">
              {formatPKR(worker.hourlyRate)}/hr
            </p>
          ) : null}
        </div>
        {errors.root?.server?.message ? <FormAlert>{errors.root.server.message}</FormAlert> : null}
        <Field id="bk-cat" label="Service" error={errors.categoryId?.message} required>
          <Select id="bk-cat" {...register('categoryId')}>
            {!firstCategory ? <option value="">No services available</option> : null}
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="bk-date" label="Date" error={errors.date?.message} required>
          <Input
            id="bk-date"
            type="date"
            icon={CalendarDays}
            min={today}
            max={pakistanDate(openedAt + BOOKING_WINDOW_MS)}
            {...dateField}
            onChange={(event) => {
              const nextDate = event.target.value;
              void dateField.onChange(event);
              const now = Date.now();
              const firstSlot = SLOTS.find((slot) => isFutureSlot(nextDate, slot.value, now));
              clearErrors('timeSlot');
              if (firstSlot && !isFutureSlot(nextDate, getValues('timeSlot'), now)) {
                setValue('timeSlot', firstSlot.value, { shouldDirty: true });
              }
            }}
          />
        </Field>
        <fieldset
          aria-describedby={errors.timeSlot ? 'bk-slot-error' : undefined}
          aria-invalid={Boolean(errors.timeSlot)}
        >
          <legend className="mb-2 text-[13px] font-medium text-ink-soft">
            Time slot{' '}
            <span className="text-red-500" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {SLOTS.map((slot) => (
              <label key={slot.value} className="relative min-w-0">
                <input
                  type="radio"
                  value={slot.value}
                  disabled={!isFutureSlot(date, slot.value, openedAt)}
                  className="peer sr-only"
                  {...register('timeSlot')}
                />
                <span className="flex h-full cursor-pointer flex-col justify-center gap-1 rounded-xl border border-slate-200 px-2 py-2.5 text-center text-ink hover:border-brand-300 peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:text-brand-900 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-disabled:cursor-not-allowed peer-disabled:bg-slate-50 peer-disabled:text-ink-muted peer-disabled:opacity-65">
                  <span className="text-xs font-semibold sm:text-sm">{slot.label}</span>
                  <span className="text-[11px] leading-4">{slot.hours}</span>
                </span>
              </label>
            ))}
          </div>
          {errors.timeSlot ? (
            <p id="bk-slot-error" role="alert" className="mt-1.5 text-[13px] text-red-600">
              {errors.timeSlot.message}
            </p>
          ) : null}
        </fieldset>
        <Field
          id="bk-desc"
          label="What do you need done?"
          error={errors.description?.message}
          required
        >
          <Textarea
            id="bk-desc"
            rows={2}
            placeholder="Briefly describe the job"
            {...register('description')}
          />
        </Field>
        <Field id="bk-addr" label="Service address" error={errors.address?.message} required>
          <Input id="bk-addr" placeholder="Street, area, and city" {...register('address')} />
        </Field>
      </form>
    </Modal>
  );
}
