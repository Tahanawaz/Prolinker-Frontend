import { useQuery } from '@tanstack/react-query';
import {
  BadgeCheck,
  Banknote,
  BriefcaseBusiness,
  CalendarCheck,
  CircleAlert,
  Clock,
  HardHat,
  HeartHandshake,
  LogOut,
  Search,
  ShieldCheck,
  Star,
  Users,
  Wifi,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';

import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { useContent, type DashboardContent } from '@/content';
import { useAuth } from '@/features/auth/authContext';
import { RequireAuth } from '@/features/auth/RouteGuards';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { formatPKR } from '@/lib/format';
import type {
  AdminDashboard,
  Booking,
  BookingStatus,
  CustomerDashboard,
  Dashboard,
  StatusCounts,
  WorkerDashboard,
} from '@/types/api';

const STATUS_TONES: Record<BookingStatus, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  accepted: 'bg-sky-50 text-sky-700 ring-sky-200',
  in_progress: 'bg-violet-50 text-violet-700 ring-violet-200',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const count = (counts: StatusCounts, ...keys: BookingStatus[]) =>
  keys.reduce((total, key) => total + (counts[key] ?? 0), 0);

function StatCard({
  label,
  value,
  Icon,
  delay = 0,
}: {
  label: string;
  value: string | number;
  Icon: LucideIcon;
  delay?: number;
}) {
  return (
    <div
      className="card card-interactive group animate-item-in p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className="icon-pop grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-4 font-display text-3xl font-extrabold tabular-nums text-ink" dir="ltr">
        {value}
      </p>
      <p className="mt-1 text-sm text-ink-muted">{label}</p>
    </div>
  );
}

function BookingList({
  bookings,
  empty,
  statuses,
  counterpart,
}: {
  bookings: Booking[];
  empty: string;
  statuses: DashboardContent['statuses'];
  counterpart: 'customer' | 'worker';
}) {
  if (bookings.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-ink-muted">
        {empty}
      </p>
    );
  }
  return (
    <ul className="divide-y divide-slate-100 rounded-3xl border border-slate-200 bg-white">
      {bookings.map((booking) => (
        <li key={booking.id} className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">{booking.category?.name ?? '—'}</p>
            <p className="truncate text-sm text-ink-muted">
              {booking[counterpart]?.fullName ?? ''} ·{' '}
              {new Date(booking.scheduledAt).toLocaleString(undefined, {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </p>
          </div>
          <span
            className={cn(
              'rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset',
              STATUS_TONES[booking.status],
            )}
          >
            {statuses[booking.status]}
          </span>
        </li>
      ))}
    </ul>
  );
}

function CustomerView({ data, copy }: { data: CustomerDashboard; copy: DashboardContent }) {
  const c = copy.customer;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={c.total} value={data.totalBookings} Icon={CalendarCheck} />
        <StatCard
          label={c.active}
          value={count(data.bookingsByStatus, 'pending', 'accepted', 'in_progress')}
          Icon={Clock}
          delay={80}
        />
        <StatCard
          label={c.completed}
          value={count(data.bookingsByStatus, 'completed')}
          Icon={BadgeCheck}
          delay={160}
        />
      </div>
      <div className="mt-10 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-ink">{c.recent}</h2>
        <ButtonLink to="/services" size="sm">
          <Search className="h-4 w-4" aria-hidden="true" />
          {c.findWorker}
        </ButtonLink>
      </div>
      <div className="mt-4">
        <BookingList
          bookings={data.recentBookings}
          empty={c.empty}
          statuses={copy.statuses}
          counterpart="worker"
        />
      </div>
    </>
  );
}

function WorkerView({ data, copy }: { data: WorkerDashboard; copy: DashboardContent }) {
  const w = copy.worker;
  const v = w.verification[data.verificationStatus];
  const tone = {
    pending: 'bg-amber-50 text-amber-800 ring-amber-200',
    approved: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    rejected: 'bg-rose-50 text-rose-800 ring-rose-200',
  }[data.verificationStatus];
  const Icon = data.verificationStatus === 'approved' ? ShieldCheck : CircleAlert;

  return (
    <>
      <div className={cn('flex animate-item-in gap-4 rounded-3xl p-5 ring-1 ring-inset', tone)}>
        <Icon className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-bold">{v.title}</p>
          <p className="mt-1 text-sm opacity-90">{v.body}</p>
          {!data.profileComplete ? (
            <p className="mt-2 text-sm font-semibold">{w.completeProfile}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={w.rating} value={data.avgRating.toFixed(1)} Icon={Star} delay={80} />
        <StatCard label={w.jobs} value={data.totalJobs} Icon={BriefcaseBusiness} delay={140} />
        <StatCard
          label={data.isAvailable ? w.online : w.offline}
          value={data.isAvailable ? '●' : '○'}
          Icon={data.isAvailable ? Wifi : WifiOff}
          delay={200}
        />
        <StatCard
          label={w.tevta}
          value={data.tevtaCertified ? '✓' : '—'}
          Icon={BadgeCheck}
          delay={260}
        />
      </div>

      <h2 className="mt-10 text-xl font-bold text-ink">{w.recent}</h2>
      <div className="mt-4">
        <BookingList
          bookings={data.recentJobs}
          empty={w.empty}
          statuses={copy.statuses}
          counterpart="customer"
        />
      </div>
    </>
  );
}

function AdminView({ data, copy }: { data: AdminDashboard; copy: DashboardContent }) {
  const a = copy.admin;
  const s = data.stats;
  const bookings = Object.values(s.bookingsByStatus).reduce((t, n) => t + n, 0);
  const cards: { label: string; value: string | number; Icon: LucideIcon }[] = [
    { label: a.users, value: s.activeUsers, Icon: Users },
    { label: a.customers, value: s.usersByRole.customer ?? 0, Icon: Users },
    { label: a.workers, value: s.usersByRole.worker ?? 0, Icon: HardHat },
    { label: a.pendingWorkers, value: s.workersByVerification.pending ?? 0, Icon: Clock },
    { label: a.bookings, value: bookings, Icon: CalendarCheck },
    { label: a.revenue, value: formatPKR(s.revenue.gross), Icon: Banknote },
    { label: a.commission, value: formatPKR(s.revenue.commission), Icon: Banknote },
    { label: a.fund, value: formatPKR(s.emergencyFundBalance), Icon: HeartHandshake },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card, index) => (
        <StatCard key={card.label} {...card} delay={index * 60} />
      ))}
    </div>
  );
}

function DashboardContentView() {
  const { dashboard: copy } = useContent();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const query = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: () => api.get<Dashboard>('/dashboard'),
    enabled: Boolean(user),
  });

  if (!user) return null;
  if (user.role === 'admin' || user.role === 'super_admin') {
    return <Navigate to="/admin" replace />;
  }
  const firstName = user.fullName.split(' ')[0] ?? user.fullName;

  const onLogout = async () => {
    await logout();
    void navigate('/', { replace: true });
  };

  return (
    <div className="min-h-dvh bg-slate-50">
      {/* Header band */}
      <section className="relative isolate overflow-hidden bg-brand-950 pb-24 pt-28 sm:pt-32">
        <div aria-hidden="true" className="bg-grid-dark mask-fade-b absolute inset-0 -z-10" />
        <div
          aria-hidden="true"
          className="absolute -top-32 start-1/4 -z-10 h-80 w-[36rem] animate-blob rounded-full bg-brand-500/25 blur-3xl"
        />
        <div className="container flex flex-wrap items-end justify-between gap-6">
          <div className="animate-fade-up">
            <Badge tone="dark">{copy.roles[user.role]}</Badge>
            <h1 className="mt-4 text-3xl font-extrabold text-white sm:text-4xl">
              {copy.greeting.replace('{name}', firstName)}
            </h1>
            <p className="mt-2 text-brand-100/75">
              {user.role === 'customer' ? copy.customer.subtitle : copy.worker.subtitle}
            </p>
          </div>
          <Button variant="glass" onClick={() => void onLogout()}>
            <LogOut className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
            {copy.logout}
          </Button>
        </div>
      </section>

      <div className="container -mt-12 pb-20">
        <div className="rounded-4xl bg-slate-50 p-1 sm:p-2">
          {query.isPending ? (
            <div className="card p-10 text-center text-ink-muted">{copy.loading}</div>
          ) : query.isError ? (
            <div className="card flex flex-col items-center gap-4 p-10 text-center">
              <CircleAlert className="h-8 w-8 text-red-500" aria-hidden="true" />
              <p className="text-ink-soft">{copy.loadError}</p>
              <Button variant="outline" onClick={() => void query.refetch()}>
                {copy.retry}
              </Button>
            </div>
          ) : query.data.role === 'customer' ? (
            <CustomerView data={query.data} copy={copy} />
          ) : query.data.role === 'worker' ? (
            <WorkerView data={query.data} copy={copy} />
          ) : (
            <AdminView data={query.data} copy={copy} />
          )}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <RequireAuth>
      <DashboardContentView />
    </RequireAuth>
  );
}
