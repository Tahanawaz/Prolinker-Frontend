/** What a customer can do with finished work: confirm and pay, dispute, review. */
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import { Modal } from '@/components/app/ui';
import { Button } from '@/components/ui/Button';
import { Field, Select, Textarea } from '@/components/ui/Field';
import { api } from '@/lib/api';
import { applyServerErrors } from '@/lib/forms';
import { disputeSchema, reviewSchema } from '@/shared/schemas/booking';
import type { Booking } from '@/types/api';
import type { Pricing } from '@/types/finance';

import { PriceBreakdown } from './PriceBreakdown';

function useBookingPost(booking: Booking, path: string, done: string, onDone: () => void) {
  const { toast } = useFeedback();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: object) => api.post(`/bookings/${booking.id}/${path}`, body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['bookings'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast(done);
      onDone();
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });
}

function ConfirmModal({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const pricing = useQuery({ queryKey: ['pricing'], queryFn: () => api.get<Pricing>('/pricing') });
  const pay = useBookingPost(booking, 'confirm', 'Payment recorded. Thank you!', onClose);
  return (
    <Modal title="Confirm the work and pay" onClose={onClose} size="sm">
      <div className="grid gap-4">
        <p className="text-[13px] text-ink-soft">
          Confirm only when the job is done. Pay the worker in cash; this records the payment.
        </p>
        {pricing.data && booking.finalAmount ? (
          <PriceBreakdown amount={booking.finalAmount} rate={pricing.data.commissionRate} />
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Not yet
          </Button>
          <Button
            size="sm"
            disabled={pay.isPending}
            onClick={() => {
              pay.mutate({ method: 'cash' });
            }}
          >
            {pay.isPending ? 'Saving…' : 'Confirm and pay'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function DisputeModal({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const send = useBookingPost(
    booking,
    'dispute',
    'Problem reported. Our team will review.',
    onClose,
  );
  const { register, handleSubmit, setError, formState } = useForm<z.infer<typeof disputeSchema>>({
    resolver: zodResolver(disputeSchema),
    defaultValues: { description: '' },
  });
  return (
    <Modal title="Report a problem" onClose={onClose}>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(e) => {
          void handleSubmit((v) => {
            send.mutate(v, {
              onError: (error) => applyServerErrors(error, setError, ['description']),
            });
          })(e);
        }}
      >
        <Field
          id="dis-text"
          label="What went wrong?"
          hint="No payment is recorded while our team reviews it."
          error={formState.errors.description?.message}
          required
        >
          <Textarea id="dis-text" rows={4} {...register('description')} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={send.isPending}>
            {send.isPending ? 'Sending…' : 'Send report'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ReviewModal({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const send = useBookingPost(booking, 'review', 'Thanks for your review', onClose);
  const { register, handleSubmit, setError, formState } = useForm<z.infer<typeof reviewSchema>>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, comment: '' },
  });
  return (
    <Modal title={`Review ${booking.worker?.fullName ?? 'the worker'}`} onClose={onClose}>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(e) => {
          void handleSubmit((v) => {
            send.mutate(v, {
              onError: (error) => applyServerErrors(error, setError, ['rating', 'comment']),
            });
          })(e);
        }}
      >
        <Field id="rv-rating" label="Rating" error={formState.errors.rating?.message} required>
          <Select id="rv-rating" {...register('rating', { valueAsNumber: true })}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {'★'.repeat(n)} ({n})
              </option>
            ))}
          </Select>
        </Field>
        <Field id="rv-text" label="Comment" error={formState.errors.comment?.message} required>
          <Textarea id="rv-text" rows={3} maxLength={500} {...register('comment')} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={send.isPending}>
            {send.isPending ? 'Sending…' : 'Submit review'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function CustomerActions({ booking }: { booking: Booking }) {
  const [open, setOpen] = useState<'confirm' | 'dispute' | 'review' | null>(null);
  if (booking.status !== 'completed') return null;
  const unpaid = !booking.payment;
  const close = () => {
    setOpen(null);
  };
  return (
    <>
      {unpaid ? (
        <>
          <Button
            size="sm"
            onClick={() => {
              setOpen('confirm');
            }}
          >
            Confirm and pay
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setOpen('dispute');
            }}
          >
            Report a problem
          </Button>
        </>
      ) : null}
      {booking.review ? null : (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setOpen('review');
          }}
        >
          Leave a review
        </Button>
      )}
      {open === 'confirm' ? <ConfirmModal booking={booking} onClose={close} /> : null}
      {open === 'dispute' ? <DisputeModal booking={booking} onClose={close} /> : null}
      {open === 'review' ? <ReviewModal booking={booking} onClose={close} /> : null}
    </>
  );
}
