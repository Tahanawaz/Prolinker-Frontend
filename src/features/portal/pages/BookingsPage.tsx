import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import {
  Avatar,
  EmptyState,
  FilterSelect,
  Modal,
  PageHeader,
  Pagination,
  Panel,
  Skeleton,
  Toolbar,
} from '@/components/app/ui';
import { useAuth } from '@/features/auth/authContext';
import { BookingStatusPill } from '@/components/app/BookingStatusPill';
import { completeJobFormSchema } from '@/features/forms/schemas';
import { CustomerActions } from '@/features/portal/CustomerActions';
import { PriceBreakdown } from '@/features/portal/PriceBreakdown';
import { api } from '@/lib/api';
import { applyServerErrors } from '@/lib/forms';
import { formatPKR } from '@/lib/format';
import { BOOKING_STATUSES, type Booking, type Paginated } from '@/types/api';

type Action = 'accept' | 'reject' | 'start' | 'complete' | 'cancel';

export default function BookingsPage() {
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [finishing, setFinishing] = useState<Booking | null>(null);
  const isWorker = user?.role === 'worker';

  const list = useQuery({
    queryKey: ['bookings', status, page],
    queryFn: () =>
      api.get<Paginated<Booking>>('/bookings', {
        params: { page, pageSize: 10, ...(status ? { status } : {}) },
      }),
    placeholderData: (prev) => prev,
  });

  const act = useMutation({
    mutationFn: ({
      id,
      action,
      body,
    }: {
      id: string;
      action: Action;
      body?: Record<string, unknown>;
    }) => api.post(`/bookings/${id}/${action}`, body ?? {}),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['bookings'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast('Booking updated');
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });

  const run = (id: string, action: Action, body?: Record<string, unknown>) => {
    act.mutate(body ? { id, action, body } : { id, action });
  };

  const ask = async (b: Booking, action: 'reject' | 'cancel') => {
    const ok = await confirm({
      title: action === 'reject' ? 'Decline this job?' : 'Cancel this booking?',
      body: 'This cannot be undone.',
      confirmLabel: action === 'reject' ? 'Decline' : 'Cancel booking',
      tone: 'danger',
    });
    if (ok) run(b.id, action);
  };

  const actions = (b: Booking) => {
    const busy = act.isPending;
    if (isWorker) {
      if (b.status === 'pending')
        return (
          <>
            <Button
              size="sm"
              disabled={busy}
              onClick={() => {
                run(b.id, 'accept');
              }}
            >
              Accept
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => {
                void ask(b, 'reject');
              }}
            >
              Decline
            </Button>
          </>
        );
      if (b.status === 'accepted')
        return (
          <Button
            size="sm"
            disabled={busy}
            onClick={() => {
              run(b.id, 'start');
            }}
          >
            Start job
          </Button>
        );
      if (b.status === 'in_progress')
        return (
          <Button
            size="sm"
            disabled={busy}
            onClick={() => {
              setFinishing(b);
            }}
          >
            Mark complete
          </Button>
        );
      return null;
    }
    if (b.status === 'completed') return <CustomerActions booking={b} />;
    if (b.status === 'pending' || b.status === 'accepted')
      return (
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => {
            void ask(b, 'cancel');
          }}
        >
          Cancel
        </Button>
      );
    return null;
  };

  return (
    <>
      <PageHeader
        title="Bookings"
        subtitle={isWorker ? 'Job requests assigned to you' : 'Jobs you have requested'}
      />
      <Toolbar>
        <FilterSelect
          className="!w-44"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Status"
        >
          <option value="">All statuses</option>
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </FilterSelect>
      </Toolbar>
      {list.isPending ? (
        <Skeleton className="h-48" />
      ) : list.isError ? (
        <Panel>
          <EmptyState icon={CalendarCheck} title="Couldn't load bookings">
            {errorText(list.error)}
          </EmptyState>
        </Panel>
      ) : list.data.items.length === 0 ? (
        <Panel>
          <EmptyState icon={CalendarCheck} title="No bookings">
            {isWorker
              ? 'Requests from customers will show up here.'
              : 'Find a worker to make your first booking.'}
          </EmptyState>
        </Panel>
      ) : (
        <>
          <ul className="grid gap-3">
            {list.data.items.map((b) => {
              const other = isWorker ? b.customer : b.worker;
              return (
                <li key={b.id} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Avatar name={other?.fullName ?? '?'} src={other?.avatarUrl} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">
                        {b.category?.name ?? 'Service'} · {other?.fullName ?? ''}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {new Date(b.scheduledAt).toLocaleString('en', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}{' '}
                        · {b.address}
                      </p>
                    </div>
                    <BookingStatusPill status={b.status} />
                  </div>
                  <p className="mt-2 text-[13px] text-ink-soft">{b.description}</p>
                  {b.payment ? (
                    <div className="mt-2 max-w-sm">
                      {isWorker ? (
                        <p className="text-xs text-ink-muted">
                          You received {formatPKR(b.payment.workerAmount)} after{' '}
                          {formatPKR(b.payment.commission)} commission.
                        </p>
                      ) : (
                        <PriceBreakdown
                          amount={b.payment.amount}
                          commission={b.payment.commission}
                          rate={0}
                        />
                      )}
                    </div>
                  ) : null}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-ink-muted">
                      {b.finalAmount
                        ? `Final ${formatPKR(b.finalAmount)}`
                        : b.quotedAmount
                          ? `Quoted ${formatPKR(b.quotedAmount)}`
                          : 'No quote yet'}
                      {other?.phone && (b.status === 'accepted' || b.status === 'in_progress')
                        ? ` · ${other.phone}`
                        : ''}
                    </span>
                    <div className="flex flex-wrap gap-2">{actions(b)}</div>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination
            page={list.data.page}
            pageSize={list.data.pageSize}
            total={list.data.total}
            onPage={setPage}
          />
        </>
      )}
      {finishing ? (
        <CompleteJobModal
          booking={finishing}
          onClose={() => {
            setFinishing(null);
          }}
        />
      ) : null}
    </>
  );
}

function CompleteJobModal({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const { toast } = useFeedback();
  const queryClient = useQueryClient();
  const { register, handleSubmit, setError, formState } = useForm<
    z.input<typeof completeJobFormSchema>,
    unknown,
    z.output<typeof completeJobFormSchema>
  >({
    resolver: zodResolver(completeJobFormSchema),
    defaultValues: { finalAmount: booking.quotedAmount?.toString() ?? '' },
  });
  const finish = useMutation({
    mutationFn: (body: z.output<typeof completeJobFormSchema>) =>
      api.post(`/bookings/${booking.id}/complete`, body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['bookings'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast('Job marked complete');
      onClose();
    },
    onError: (e) => {
      if (!applyServerErrors(e, setError, ['finalAmount'])) toast(errorText(e), 'error');
    },
  });
  return (
    <Modal title="Complete job" onClose={onClose}>
      <form
        className="grid gap-4"
        noValidate
        onSubmit={(e) => {
          void handleSubmit((v) => {
            finish.mutate(v);
          })(e);
        }}
      >
        <Field
          id="done-amount"
          label="Final amount charged (PKR)"
          hint="The customer confirms this amount before it is recorded."
          error={formState.errors.finalAmount?.message}
          required
        >
          <Input id="done-amount" inputMode="decimal" {...register('finalAmount')} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={finish.isPending}>
            {finish.isPending ? 'Saving…' : 'Mark complete'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
