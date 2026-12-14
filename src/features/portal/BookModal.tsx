import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import type { z } from 'zod';

import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import { FilterSelect, Modal } from '@/components/app/ui';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { bookingFormSchema, SLOTS, slotStart } from '@/features/forms/schemas';
import { api } from '@/lib/api';
import { applyServerErrors } from '@/lib/forms';
import type { Category, PublicWorker } from '@/types/api';

type BookingValues = z.output<typeof bookingFormSchema>;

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
  const options = categories.filter((c) => worker.categoryIds.includes(c.id));
  const { register, handleSubmit, setError, formState } = useForm<
    z.input<typeof bookingFormSchema>,
    unknown,
    BookingValues
  >({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      categoryId: options[0]?.id ?? '',
      description: '',
      address: '',
      date: '',
      timeSlot: 'morning',
    },
  });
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
      if (!applyServerErrors(e, setError, ['categoryId', 'description', 'address', 'timeSlot'])) {
        toast(errorText(e), 'error');
      }
    },
  });
  return (
    <Modal title={`Book ${worker.fullName}`} onClose={onClose}>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          void handleSubmit((v) => {
            book.mutate(v);
          })(e);
        }}
        noValidate
      >
        <Field id="bk-cat" label="Service" error={formState.errors.categoryId?.message} required>
          <FilterSelect id="bk-cat" {...register('categoryId')}>
            {options.length === 0 ? <option value="">No services listed</option> : null}
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </FilterSelect>
        </Field>
        <Field
          id="bk-desc"
          label="What do you need done?"
          error={formState.errors.description?.message}
          required
        >
          <Textarea id="bk-desc" rows={3} {...register('description')} />
        </Field>
        <Field id="bk-addr" label="Address" error={formState.errors.address?.message} required>
          <Input id="bk-addr" {...register('address')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="bk-date" label="Date" error={formState.errors.date?.message} required>
            <Input id="bk-date" type="date" {...register('date')} />
          </Field>
          <Field id="bk-slot" label="Time slot" error={formState.errors.timeSlot?.message} required>
            <FilterSelect id="bk-slot" {...register('timeSlot')}>
              {SLOTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </FilterSelect>
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={book.isPending || options.length === 0}>
            {book.isPending ? 'Sending…' : 'Send request'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
