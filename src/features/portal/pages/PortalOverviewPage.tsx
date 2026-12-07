import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BadgeCheck,
  Banknote,
  BriefcaseBusiness,
  CalendarCheck,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  Clock,
  MapPin,
  Search,
  Star,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { BookingStatusPill } from '@/components/app/BookingStatusPill';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import { Avatar, EmptyState, HeroBanner, Kpi, Panel, Skeleton } from '@/components/app/ui';
import { Button, ButtonLink } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/authContext';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import type {
  Booking,
  Category,
  CustomerDashboard,
  Dashboard,
  StatusCounts,
  WorkerDashboard,
  WorkerProfile,
} from '@/types/api';

const count = (c: StatusCounts, ...keys: (keyof StatusCounts)[]) =>
  keys.reduce((t, k) => t + (c[k] ?? 0), 0);

const when = (iso: string) =>
  new Date(iso).toLocaleString('en', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

function More({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} className="text-xs font-semibold text-brand-700 hover:underline">
      {children}
    </Link>
  );
}

function JobRow({
  booking,
  side,
  children,
}: {
  booking: Booking;
  side: 'customer' | 'worker';
  children?: React.ReactNode;
}) {
  const other = booking[side];
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <Avatar name={other?.fullName ?? '?'} src={other?.avatarUrl} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-ink">
          {booking.category?.name ?? 'Service'} · {other?.fullName ?? ''}
        </p>
        <p className="flex flex-wrap items-center gap-x-3 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {when(booking.scheduledAt)}
          </span>
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin className="h-3 w-3" aria-hidden="true" />
            <span className="truncate">{booking.address}</span>
          </span>
        </p>
      </div>
      {children ?? <BookingStatusPill status={booking.status} />}
    </li>
  );
}

// ---- Customer: "where is my job, and how do I book the next one?" ------------------
function CustomerHome({ data }: { data: CustomerDashboard }) {
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get<Category[]>('/categories'),
    staleTime: 300_000,
  });
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          icon={Clock}
          label="Active"
          value={count(data.bookingsByStatus, 'pending', 'accepted', 'in_progress')}
          hint="Waiting or in progress"
        />
        <Kpi
          icon={BadgeCheck}
          label="Completed"
          value={count(data.bookingsByStatus, 'completed')}
          hint={`${data.totalBookings} bookings in total`}
        />
        <Kpi
          icon={Banknote}
          label="Spent this month"
          value={formatPKR(data.amountThisMonth)}
          hint="Completed jobs"
        />
        <Kpi
          icon={CalendarCheck}
          label="Spent in total"
          value={formatPKR(data.amountTotal)}
          hint="Completed jobs"
        />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Coming up"
          action={<More to="/dashboard/bookings">All bookings</More>}
        >
          {data.upcoming.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="Nothing scheduled"
              action={
                <ButtonLink to="/dashboard/find" size="sm">
                  Book a worker
                </ButtonLink>
              }
            >
              Your next jobs will appear here with their time and address.
            </EmptyState>
          ) : (
            <ul className="-my-3 divide-y divide-slate-100">
              {data.upcoming.map((b) => (
                <JobRow key={b.id} booking={b} side="worker" />
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Book a service" subtitle="Pick what you need">
          {categories.data?.length ? (
            <div className="grid grid-cols-2 gap-2">
              {categories.data.slice(0, 8).map((c) => (
                <Link
                  key={c.id}
                  to={`/dashboard/find?category=${c.id}`}
                  className="rounded-xl border border-slate-200 px-3 py-3 text-[13px] font-semibold text-ink transition-all hover:-translate-y-0.5 hover:border-brand-400 hover:bg-brand-50"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-ink-muted">Services will be listed here soon.</p>
          )}
        </Panel>
      </div>
    </>
  );
}

// ---- Worker: "what needs my answer, what's next, what did I earn?" -----------------
function ProfileProgress({ data }: { data: WorkerDashboard }) {
  const profile = useQuery({
    queryKey: ['worker-profile'],
    queryFn: () => api.get<WorkerProfile>('/worker/profile'),
  });
  const p = profile.data;
  if (!p) return <Skeleton className="mb-4 h-28 w-full" />;
  const steps = [
    { label: 'Choose services', done: p.categoryIds.length > 0 },
    { label: 'Add skills', done: p.skills.length > 0 },
    { label: 'Set service area', done: Boolean(p.serviceArea) },
    { label: 'Enter CNIC number', done: Boolean(p.cnicNumber) },
    { label: 'Upload CNIC', done: p.hasCnicDocument },
  ];
  const done = steps.filter((s) => s.done).length;
  const rejected = data.verificationStatus === 'rejected';
  const ready = done === steps.length;
  return (
    <Panel
      className="mb-4"
      title={
        rejected
          ? 'Verification needs changes'
          : ready
            ? 'Your profile is under review'
            : 'Finish your profile to start getting jobs'
      }
      subtitle={
        rejected
          ? (p.verificationNote ?? 'Review your details and save again.')
          : `${done} of ${steps.length} steps done`
      }
      action={
        <ButtonLink to="/dashboard/profile" size="sm">
          {ready ? 'View profile' : 'Continue'}
        </ButtonLink>
      }
    >
      <div
        role="progressbar"
        aria-label="Profile completion"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={done}
        className="h-2 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600 transition-all"
          style={{ width: `${(done / steps.length) * 100}%` }}
        />
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
        {steps.map((s) => {
          const Icon = s.done ? CircleCheck : CircleDashed;
          return (
            <li
              key={s.label}
              className={`flex items-center gap-1.5 text-[13px] ${s.done ? 'text-emerald-700' : 'text-ink-muted'}`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {s.label}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function WorkerHome({ data }: { data: WorkerDashboard }) {
  const queryClient = useQueryClient();
  const { toast } = useFeedback();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  const respond = useMutation({
    mutationFn: (v: { id: string; action: 'accept' | 'reject' }) =>
      api.post(`/bookings/${v.id}/${v.action}`, {}),
    onSuccess: async (_d, v) => {
      await refresh();
      await queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast(v.action === 'accept' ? 'Job accepted' : 'Job declined');
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });
  const availability = useMutation({
    mutationFn: () => api.patch('/worker/availability', { isAvailable: !data.isAvailable }),
    onSuccess: async () => {
      await refresh();
      toast(data.isAvailable ? 'You are now offline' : 'You are now available for jobs');
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });
  const approved = data.verificationStatus === 'approved';
  const requests = data.upcoming.filter((b) => b.status === 'pending');
  const schedule = data.upcoming.filter((b) => b.status !== 'pending');

  return (
    <>
      {approved ? (
        <div className="mb-4 flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200/70 bg-white p-4">
          <span
            className={`h-3 w-3 rounded-full ${data.isAvailable ? 'bg-emerald-500 ring-4 ring-emerald-100' : 'bg-slate-300'}`}
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">
              {data.isAvailable ? 'You are online' : 'You are offline'}
            </p>
            <p className="text-xs text-ink-muted">
              {data.isAvailable
                ? 'Customers can book you now.'
                : 'Go online to receive new job requests.'}
            </p>
          </div>
          <Button
            size="sm"
            variant={data.isAvailable ? 'outline' : 'primary'}
            disabled={availability.isPending}
            onClick={() => {
              availability.mutate();
            }}
          >
            {data.isAvailable ? 'Go offline' : 'Go online'}
          </Button>
        </div>
      ) : (
        <ProfileProgress data={data} />
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          icon={Banknote}
          label="Earned this month"
          value={formatPKR(data.amountThisMonth)}
          hint="Before commission"
        />
        <Kpi
          icon={Banknote}
          label="Earned in total"
          value={formatPKR(data.amountTotal)}
          hint="Before commission"
        />
        <Kpi icon={BriefcaseBusiness} label="Jobs done" value={data.totalJobs} />
        <Kpi
          icon={Star}
          label="Rating"
          value={data.avgRating ? data.avgRating.toFixed(1) : 'New'}
          hint={data.tevtaCertified ? 'TEVTA certified' : 'From customer reviews'}
        />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="New requests" subtitle="Waiting for your answer">
          {requests.length === 0 ? (
            <EmptyState icon={Clock} title="No new requests">
              {approved ? 'Stay online to be booked.' : 'Requests arrive after verification.'}
            </EmptyState>
          ) : (
            <ul className="-my-3 divide-y divide-slate-100">
              {requests.map((b) => (
                <JobRow key={b.id} booking={b} side="customer">
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={respond.isPending}
                      onClick={() => {
                        respond.mutate({ id: b.id, action: 'accept' });
                      }}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={respond.isPending}
                      onClick={() => {
                        respond.mutate({ id: b.id, action: 'reject' });
                      }}
                    >
                      Decline
                    </Button>
                  </div>
                </JobRow>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Your schedule" action={<More to="/dashboard/bookings">All jobs</More>}>
          {schedule.length === 0 ? (
            <EmptyState icon={CalendarCheck} title="No jobs scheduled">
              Accepted jobs appear here in time order.
            </EmptyState>
          ) : (
            <ul className="-my-3 divide-y divide-slate-100">
              {schedule.map((b) => (
                <JobRow key={b.id} booking={b} side="customer" />
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

export default function PortalOverviewPage() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: () => api.get<Dashboard>('/dashboard'),
    enabled: Boolean(user),
  });
  if (!user) return null;
  const first = user.fullName.split(' ')[0] ?? user.fullName;
  const customer = user.role === 'customer';

  return (
    <>
      <HeroBanner
        title={`Welcome, ${first}`}
        subtitle={
          customer
            ? 'Book verified workers and track every job'
            : 'Your jobs, schedule and earnings'
        }
        actions={
          customer ? (
            <ButtonLink to="/dashboard/find" size="sm" variant="white">
              <Search className="h-4 w-4" aria-hidden="true" /> Find a worker
            </ButtonLink>
          ) : null
        }
      />
      {query.isPending ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : query.isError ? (
        <Panel>
          <EmptyState icon={CircleAlert} title="Couldn't load your dashboard">
            {errorText(query.error)}
          </EmptyState>
        </Panel>
      ) : query.data.role === 'customer' ? (
        <CustomerHome data={query.data} />
      ) : query.data.role === 'worker' ? (
        <WorkerHome data={query.data} />
      ) : null}
    </>
  );
}
