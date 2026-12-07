import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import {
  Avatar,
  EmptyState,
  FilterSelect,
  PageHeader,
  Pagination,
  Panel,
  Skeleton,
  Toolbar,
} from '@/components/app/ui';
import { useAuth } from '@/features/auth/authContext';
import { BookingStatusPill } from '@/components/app/BookingStatusPill';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import { BOOKING_STATUSES, type Booking, type Paginated } from '@/types/api';

type Action = 'accept' | 'reject' | 'start' | 'complete' | 'cancel';

export default function BookingsPage() {
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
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

  const complete = (b: Booking) => {
    const input = window.prompt('Final amount charged (PKR)', String(b.quotedAmount ?? ''));
    const amount = Number(input);
    if (input === null) return;
    if (!Number.isFinite(amount) || amount <= 0) {
      toast('Enter a valid amount', 'error');
      return;
    }
    run(b.id, 'complete', { finalAmount: amount });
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
              complete(b);
            }}
          >
            Mark complete
          </Button>
        );
      return null;
    }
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
                    <div className="flex gap-2">{actions(b)}</div>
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
    </>
  );
}
