import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import {
  Avatar,
  DataTable,
  EmptyState,
  PageHeader,
  Pagination,
  Panel,
  TableSkeleton,
  Tabs,
  Td,
} from '@/components/app/ui';
import { BookingStatusPill } from '@/components/app/BookingStatusPill';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import type { Booking, BookingStatus, Paginated } from '@/types/api';

const PAGE_SIZE = 15;
type Filter = '' | BookingStatus;
const TABS: { id: Filter; label: string }[] = [
  { id: '', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

function Party({ person }: { person: Booking['customer'] }) {
  const name = person?.fullName;
  return (
    <div className="flex items-center gap-2">
      <Avatar name={name ?? '?'} src={person?.avatarUrl} className="!h-7 !w-7 !text-[10px]" />
      <span className="truncate text-ink-soft">{name ?? '—'}</span>
    </div>
  );
}

export default function AdminBookingsPage() {
  const { toast, confirm } = useFeedback();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as Filter;
  const page = Math.max(1, Number(params.get('page') ?? 1) || 1);

  const setQuery = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setParams(next);
  };

  const list = useQuery({
    queryKey: ['admin', 'bookings', { page, status }],
    queryFn: () =>
      api.get<Paginated<Booking>>('/bookings', {
        params: { page, pageSize: PAGE_SIZE, ...(status ? { status } : {}) },
      }),
    placeholderData: keepPreviousData,
  });

  const cancel = useMutation({
    mutationFn: (b: Booking) =>
      api.post(`/bookings/${b.id}/cancel`, { reason: 'Cancelled by admin' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast('Booking cancelled');
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });

  const askCancel = async (b: Booking) => {
    const ok = await confirm({
      title: 'Cancel this booking?',
      body: 'Both the customer and the worker will see it as cancelled.',
      confirmLabel: 'Cancel booking',
      tone: 'danger',
    });
    if (ok) cancel.mutate(b);
  };

  return (
    <>
      <PageHeader title="Bookings" subtitle="Every job on the platform, newest first." />
      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Tabs
            label="Booking status"
            value={status}
            onChange={(v) => {
              setQuery({ status: v, page: '' });
            }}
            items={TABS}
          />
          {list.data ? (
            <p className="text-xs text-ink-muted">{list.data.total.toLocaleString()} total</p>
          ) : null}
        </div>
        {list.isPending ? (
          <TableSkeleton />
        ) : list.isError ? (
          <EmptyState icon={CalendarCheck} title="Couldn't load bookings">
            {errorText(list.error)}
          </EmptyState>
        ) : list.data.items.length === 0 ? (
          <EmptyState icon={CalendarCheck} title="No bookings here">
            {status
              ? 'No bookings with this status.'
              : 'Bookings appear once customers book workers.'}
          </EmptyState>
        ) : (
          <>
            <DataTable
              head={['Service', 'Customer', 'Worker', 'Scheduled', 'Amount', 'Status', '']}
            >
              {list.data.items.map((b) => (
                <tr key={b.id} className="transition-colors hover:bg-slate-50/70">
                  <Td>
                    <p className="font-medium text-ink">{b.category?.name ?? 'Service'}</p>
                    <p className="max-w-[14rem] truncate text-xs text-ink-muted">
                      {b.city ?? b.address}
                    </p>
                  </Td>
                  <Td>
                    <Party person={b.customer} />
                  </Td>
                  <Td>
                    <Party person={b.worker} />
                  </Td>
                  <Td className="whitespace-nowrap text-ink-soft">
                    {new Date(b.scheduledAt).toLocaleString('en', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </Td>
                  <Td className="whitespace-nowrap tabular-nums text-ink-soft">
                    {b.finalAmount
                      ? formatPKR(b.finalAmount)
                      : b.quotedAmount
                        ? formatPKR(b.quotedAmount)
                        : '—'}
                  </Td>
                  <Td>
                    <BookingStatusPill status={b.status} />
                  </Td>
                  <Td className="text-end">
                    {b.status === 'pending' || b.status === 'accepted' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="!h-8"
                        disabled={cancel.isPending}
                        onClick={() => void askCancel(b)}
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </Td>
                </tr>
              ))}
            </DataTable>
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={list.data.total}
              onPage={(p) => {
                setQuery({ page: p === 1 ? '' : String(p) });
              }}
            />
          </>
        )}
      </Panel>
    </>
  );
}
