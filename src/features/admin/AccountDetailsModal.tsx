import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CalendarCheck, ExternalLink } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { BookingStatusPill } from '@/components/app/BookingStatusPill';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText, fmtDate } from '@/components/app/hooks';
import { Avatar, EmptyState, Modal, Pagination, Pill, TableSkeleton } from '@/components/app/ui';
import { Button } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import type { Booking, Paginated, WorkerProfile } from '@/types/api';
import type { AdminCategory, AdminUserDetail, AdminWorker } from './types';
import { missingForApproval, useWorkerActions } from './workerActions';
import { RejectModal } from './workerReview';

const VERIFICATION_TONE = { pending: 'amber', approved: 'green', rejected: 'red' } as const;
const HISTORY_PAGE_SIZE = 6;

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-ink-muted">{label}</dt>
      <dd className="mt-1 break-words text-sm text-ink">{children ?? '—'}</dd>
    </div>
  );
}

function BookingHistory({ id }: { id: string }) {
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ['admin', 'account-bookings', id, page],
    queryFn: () =>
      api.get<Paginated<Booking>>(`/admin/users/${id}/bookings`, {
        params: { page, pageSize: HISTORY_PAGE_SIZE },
      }),
    placeholderData: keepPreviousData,
  });

  return (
    <section className="border-t border-slate-200 pt-5" aria-label="Order history">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-ink">Order history</h3>
        {list.data ? (
          <span className="text-xs text-ink-muted">{list.data.total} bookings</span>
        ) : null}
      </div>
      {list.isError ? (
        <FormAlert>{errorText(list.error)}</FormAlert>
      ) : list.isPending ? (
        <TableSkeleton rows={3} />
      ) : list.data.items.length === 0 ? (
        <EmptyState icon={CalendarCheck} title="No bookings yet" />
      ) : (
        <>
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
            {list.data.items.map((booking) => {
              const other = booking.customer?.id === id ? booking.worker : booking.customer;
              const amount = booking.finalAmount ?? booking.quotedAmount;
              return (
                <li
                  key={booking.id}
                  className="grid gap-2 px-3 py-3 sm:grid-cols-[minmax(0,1fr)_8rem_auto] sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-ink">
                      {booking.category?.name ?? 'Service'}
                    </p>
                    <p className="break-words text-xs text-ink-muted">
                      {booking.customer?.id === id ? 'Worker' : 'Customer'} ·{' '}
                      {other?.fullName ?? '—'}
                    </p>
                  </div>
                  <div className="text-xs text-ink-soft">
                    <p>{fmtDate(booking.scheduledAt)}</p>
                    <p>{amount === null ? 'No amount set' : formatPKR(amount)}</p>
                  </div>
                  <div className="justify-self-start sm:justify-self-end">
                    <BookingStatusPill status={booking.status} />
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
    </section>
  );
}

function WorkerDetails({
  worker,
  createdAt,
  onReject,
}: {
  worker: WorkerProfile;
  createdAt: string;
  onReject: () => void;
}) {
  const actions = useWorkerActions();
  const record: AdminWorker = { ...worker, createdAt };
  const missing = missingForApproval(record);
  const categories = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => api.get<AdminCategory[]>('/admin/categories'),
    enabled: worker.categoryIds.length > 0,
  });
  const services = categories.data
    ?.filter((c) => worker.categoryIds.includes(c.id))
    .map((c) => c.name);

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-ink">Worker profile</h3>
        <Pill tone={VERIFICATION_TONE[worker.verificationStatus]}>{worker.verificationStatus}</Pill>
      </div>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Fact label="Service area">{worker.serviceArea}</Fact>
        <Fact label="Availability">{worker.isAvailable ? 'Available' : 'Unavailable'}</Fact>
        <Fact label="Hourly rate">
          {worker.hourlyRate === null ? null : formatPKR(worker.hourlyRate)}
        </Fact>
        <Fact label="Experience">{worker.experienceYears} years</Fact>
        <Fact label="Rating">{worker.avgRating.toFixed(1)} / 5</Fact>
        <Fact label="Completed jobs">{worker.totalJobs}</Fact>
        <Fact label="CNIC number">{worker.cnicNumber}</Fact>
        <Fact label="TEVTA certified">{worker.tevtaCertified ? 'Yes' : 'No'}</Fact>
        <Fact label="Verified on">{worker.verifiedAt ? fmtDate(worker.verifiedAt) : null}</Fact>
      </dl>
      <dl className="grid gap-3 border-t border-slate-100 pt-3">
        <Fact label="Services">
          {services?.length
            ? services.join(', ')
            : categories.isFetching
              ? 'Loading…'
              : categories.isError
                ? 'Could not load services'
                : null}
        </Fact>
        <Fact label="Skills">{worker.skills.length ? worker.skills.join(', ') : null}</Fact>
        <Fact label="Bio">
          <span className="whitespace-pre-wrap">{worker.bio ?? '—'}</span>
        </Fact>
        {worker.verificationNote ? (
          <Fact label="Verification note">{worker.verificationNote}</Fact>
        ) : null}
      </dl>
      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
        {(['cnic', 'tevta'] as const).map((type) => {
          const present = type === 'cnic' ? worker.hasCnicDocument : worker.hasTevtaCertificate;
          return present ? (
            <Button
              key={type}
              size="sm"
              variant="outline"
              onClick={() => void actions.openDoc(record, type)}
            >
              View {type.toUpperCase()} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          ) : (
            <span key={type} className="self-center text-xs text-ink-muted">
              {type.toUpperCase()} document missing
            </span>
          );
        })}
      </div>
      <div className="space-y-2 border-t border-slate-100 pt-3">
        {worker.verificationStatus !== 'approved' && missing.length > 0 ? (
          <p className="text-xs text-ink-muted">Required for approval: {missing.join(', ')}.</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {worker.verificationStatus !== 'approved' ? (
            <Button
              size="sm"
              disabled={actions.approve.isPending || missing.length > 0}
              onClick={() => {
                actions.approve.mutate(record);
              }}
            >
              Approve
            </Button>
          ) : null}
          {worker.verificationStatus !== 'rejected' ? (
            <Button size="sm" variant="outline" onClick={onReject}>
              Reject
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="outline"
            disabled={
              actions.tevta.isPending || (!worker.tevtaCertified && !worker.hasTevtaCertificate)
            }
            onClick={() => {
              actions.tevta.mutate(record);
            }}
          >
            {worker.tevtaCertified ? 'Remove TEVTA certification' : 'Mark TEVTA certified'}
          </Button>
        </div>
      </div>
    </section>
  );
}

export function AccountDetailsModal({ id, onClose }: { id: string; onClose: () => void }) {
  const { toast } = useFeedback();
  const actions = useWorkerActions();
  const [rejecting, setRejecting] = useState(false);
  const profile = useQuery({
    queryKey: ['admin', 'account-details', id],
    queryFn: () => api.get<AdminUserDetail>(`/admin/users/${id}`),
  });
  const account = profile.data;

  if (rejecting && account?.worker) {
    return (
      <RejectModal
        worker={{ ...account.worker, createdAt: account.createdAt }}
        onClose={() => {
          setRejecting(false);
        }}
        onDone={() => {
          setRejecting(false);
          toast(`${account.fullName} rejected`);
          void actions.refresh();
        }}
      />
    );
  }

  return (
    <Modal
      title={account?.fullName ?? 'Account details'}
      description={account?.worker ? 'Worker details' : undefined}
      size="lg"
      onClose={onClose}
    >
      {profile.isError ? (
        <FormAlert>{errorText(profile.error)}</FormAlert>
      ) : account ? (
        <div className="space-y-5">
          <section className="rounded-2xl border border-brand-100 bg-brand-50/50 p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Avatar name={account.fullName} src={account.avatarUrl} className="h-10 w-10" />
              <Pill tone="blue">{account.role.replace('_', ' ')}</Pill>
              <Pill tone={account.isActive ? 'green' : 'slate'}>
                {account.isActive ? 'Active' : 'Deactivated'}
              </Pill>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2">
              <Fact label="Email">{account.email}</Fact>
              <Fact label="Phone">{account.phone}</Fact>
              <Fact label="City">{account.city}</Fact>
              <Fact label="Joined">{fmtDate(account.createdAt)}</Fact>
            </dl>
          </section>
          {account.worker ? (
            <WorkerDetails
              worker={account.worker}
              createdAt={account.createdAt}
              onReject={() => {
                setRejecting(true);
              }}
            />
          ) : null}
          <BookingHistory id={account.id} />
        </div>
      ) : (
        <TableSkeleton rows={4} />
      )}
    </Modal>
  );
}
