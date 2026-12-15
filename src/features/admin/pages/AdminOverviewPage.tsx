import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Banknote,
  BadgeCheck,
  CalendarCheck,
  CircleAlert,
  HardHat,
  HeartHandshake,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { HBars, TimeChart } from '@/features/admin/charts';
import { errorText, timeAgo } from '@/components/app/hooks';
import { SERIES } from '@/features/admin/palette';
import type { AdminAnalytics, AdminStats, AdminUser, Paginated } from '@/features/admin/types';
import {
  Avatar,
  EmptyState,
  Kpi,
  HeroBanner,
  Panel,
  Pill,
  Skeleton,
  Tabs,
} from '@/components/app/ui';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';

const RANGES = [7, 30, 90] as const;
type Metric = 'signups' | 'bookings' | 'revenue';

const ROLE_TONE = {
  customer: 'blue',
  worker: 'violet',
  admin: 'amber',
  super_admin: 'red',
} as const;
const sum = (values: number[]) => values.reduce((t, n) => t + n, 0);

/** % change of the second half of a series vs the first half (undefined if no baseline). */
function trendOf(values: number[]): number | undefined {
  const mid = Math.floor(values.length / 2);
  const before = sum(values.slice(0, mid));
  const after = sum(values.slice(mid));
  return before > 0 ? ((after - before) / before) * 100 : undefined;
}

interface Attention {
  to: string;
  icon: typeof HardHat;
  tone: string;
  title: string;
  hint: string;
}

/** Only things an admin can act on right now; collapses to a calm "all clear" otherwise. */
function AttentionStrip({ s }: { s: AdminStats }) {
  const pending = s.workersByVerification.pending ?? 0;
  const items: Attention[] = [];
  if (pending > 0)
    items.push({
      to: '/admin/verification',
      icon: ShieldCheck,
      tone: 'bg-amber-50 text-amber-700',
      title: `${pending} worker${pending > 1 ? 's' : ''} awaiting verification`,
      hint: 'Review documents and approve',
    });
  if (s.openComplaints > 0)
    items.push({
      to: '/admin/bookings',
      icon: ShieldAlert,
      tone: 'bg-rose-50 text-rose-700',
      title: `${s.openComplaints} open complaint${s.openComplaints > 1 ? 's' : ''}`,
      hint: 'Check recent bookings',
    });
  if (s.pendingFundRequests > 0)
    items.push({
      to: '/admin/settings',
      icon: HeartHandshake,
      tone: 'bg-sky-50 text-sky-700',
      title: `${s.pendingFundRequests} emergency fund request${s.pendingFundRequests > 1 ? 's' : ''}`,
      hint: 'Awaiting a decision',
    });
  if (items.length === 0)
    return (
      <div className="flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
        <BadgeCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>
          <strong className="font-semibold">All clear.</strong> Nothing needs your attention right
          now.
        </span>
      </div>
    );
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {items.map(({ to, icon: Icon, tone, title, hint }) => (
        <Link
          key={to + title}
          to={to}
          className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-brand-300 hover:bg-brand-50/40"
        >
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${tone}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-ink">{title}</span>
            <span className="block truncate text-xs text-ink-muted">{hint}</span>
          </span>
          <ArrowRight
            className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      ))}
    </div>
  );
}

export default function AdminOverviewPage() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [metric, setMetric] = useState<Metric>('signups');

  const stats = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api.get<AdminStats>('/admin/stats'),
    staleTime: 30_000,
  });
  const analytics = useQuery({
    queryKey: ['admin', 'analytics', days],
    queryFn: () => api.get<AdminAnalytics>('/admin/analytics', { params: { days } }),
    staleTime: 60_000,
    placeholderData: (previous) => previous,
  });

  if (stats.isError) {
    return (
      <Panel>
        <EmptyState icon={CircleAlert} title="Couldn't load the dashboard">
          {errorText(stats.error)}
        </EmptyState>
        <div className="flex justify-center pb-4">
          <Button variant="outline" size="sm" onClick={() => void stats.refetch()}>
            Retry
          </Button>
        </div>
      </Panel>
    );
  }

  const s = stats.data;
  const a = analytics.data;
  const totalUsers = s ? sum(Object.values(s.usersByRole)) : 0;
  const workers = s ? sum(Object.values(s.workersByVerification)) : 0;
  const approved = s?.workersByVerification.approved ?? 0;
  const activeBookings = s
    ? (s.bookingsByStatus.pending ?? 0) +
      (s.bookingsByStatus.accepted ?? 0) +
      (s.bookingsByStatus.in_progress ?? 0)
    : 0;
  const completed = s?.bookingsByStatus.completed ?? 0;

  const signupSeries = a?.signups.map((d) => d.customers + d.workers) ?? [];
  const bookingSeries = a?.bookings.map((d) => d.total) ?? [];
  const revenueSeries = a?.revenue.map((d) => d.commission) ?? [];

  const chart = (() => {
    if (!a) return <Skeleton className="h-64 w-full" />;
    if (metric === 'signups')
      return (
        <TimeChart
          height={280}
          title="New customer and worker sign-ups per day"
          labels={a.signups.map((d) => d.date)}
          series={[
            { name: 'Customers', color: SERIES.blue, values: a.signups.map((d) => d.customers) },
            { name: 'Workers', color: SERIES.orange, values: a.signups.map((d) => d.workers) },
          ]}
        />
      );
    if (metric === 'bookings')
      return (
        <TimeChart
          height={280}
          title="Bookings created and completed per day"
          labels={a.bookings.map((d) => d.date)}
          series={[
            { name: 'Created', color: SERIES.blue, values: a.bookings.map((d) => d.total) },
            { name: 'Completed', color: SERIES.green, values: a.bookings.map((d) => d.completed) },
          ]}
        />
      );
    return (
      <TimeChart
        height={280}
        title="Platform commission per day"
        labels={a.revenue.map((d) => d.date)}
        formatValue={(n) => formatPKR(n)}
        series={[
          { name: 'Commission', color: SERIES.aqua, values: a.revenue.map((d) => d.commission) },
        ]}
      />
    );
  })();

  return (
    <>
      <HeroBanner
        title="Overview"
        subtitle="Platform health at a glance"
        actions={
          <div
            role="group"
            aria-label="Time range"
            className="inline-flex rounded-xl border border-white/20 bg-white/10 p-1 backdrop-blur"
          >
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={days === r}
                onClick={() => {
                  setDays(r);
                }}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${days === r ? 'bg-white text-brand-900 shadow' : 'text-white/80 hover:bg-white/10'}`}
              >
                {r}d
              </button>
            ))}
          </div>
        }
      />

      {s ? <AttentionStrip s={s} /> : <Skeleton className="h-16 w-full" />}

      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi
          loading={!s}
          icon={Users}
          label="Total users"
          value={totalUsers.toLocaleString()}
          trend={trendOf(signupSeries)}
          spark={signupSeries}
          sparkColor={SERIES.blue}
          hint={s ? `+${s.newUsersLast30Days} in 30 days` : ''}
        />
        <Kpi
          loading={!s}
          icon={HardHat}
          label="Verified workers"
          value={approved.toLocaleString()}
          hint={s ? `of ${workers} registered · ${s.tevtaCertifiedWorkers} TEVTA` : ''}
        />
        <Kpi
          loading={!s}
          icon={CalendarCheck}
          label="Active bookings"
          value={activeBookings.toLocaleString()}
          trend={trendOf(bookingSeries)}
          spark={bookingSeries}
          sparkColor={SERIES.violet}
          hint={s ? `${completed.toLocaleString()} completed all time` : ''}
        />
        <Kpi
          loading={!s}
          icon={Banknote}
          label="Commission earned"
          value={s ? formatPKR(s.revenue.commission) : '—'}
          trend={trendOf(revenueSeries)}
          spark={revenueSeries}
          sparkColor={SERIES.aqua}
          hint={s ? `${formatPKR(s.revenue.gross)} gross volume` : ''}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Activity"
          subtitle={`Daily, last ${days} days`}
          action={
            <Tabs
              label="Metric"
              value={metric}
              onChange={setMetric}
              items={[
                { id: 'signups', label: 'Sign-ups' },
                { id: 'bookings', label: 'Bookings' },
                { id: 'revenue', label: 'Revenue' },
              ]}
            />
          }
        >
          {chart}
        </Panel>
        <div className="grid content-start gap-4">
          <Panel
            title="Worker pipeline"
            subtitle="Where registered workers stand"
            action={
              <Link
                to="/admin/workers"
                className="text-xs font-semibold text-brand-700 hover:underline"
              >
                Directory
              </Link>
            }
          >
            {s ? (
              <HBars
                title="Workers by verification status"
                empty="No workers yet"
                items={[
                  { label: 'Pending review', value: s.workersByVerification.pending ?? 0 },
                  { label: 'Verified', value: approved },
                  { label: 'Rejected', value: s.workersByVerification.rejected ?? 0 },
                  { label: 'TEVTA certified', value: s.tevtaCertifiedWorkers },
                ]}
              />
            ) : (
              <Skeleton className="h-48 w-full" />
            )}
          </Panel>
          <RecentSignups />
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Panel
          title="Workers by category"
          subtitle="Service coverage"
          action={
            <Link
              to="/admin/categories"
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              Manage
            </Link>
          }
        >
          {a ? (
            <HBars
              title="Workers per category"
              empty="No categories yet"
              items={a.workersByCategory
                .slice(0, 7)
                .map((c) => ({ label: c.name, value: c.workers }))}
            />
          ) : (
            <Skeleton className="h-48 w-full" />
          )}
        </Panel>
        <Panel title="Users by city" subtitle="Where your audience is">
          {a ? (
            <HBars
              title="Users per city"
              color={SERIES.violet}
              empty="No city data yet"
              items={a.usersByCity.slice(0, 7).map((c) => ({ label: c.city, value: c.users }))}
            />
          ) : (
            <Skeleton className="h-48 w-full" />
          )}
        </Panel>
      </div>
    </>
  );
}

function RecentSignups() {
  const recent = useQuery({
    queryKey: ['admin', 'users', 'recent'],
    queryFn: () =>
      api.get<Paginated<AdminUser>>('/admin/users', { params: { page: 1, pageSize: 6 } }),
    staleTime: 15_000,
  });
  return (
    <Panel
      title="Recent sign-ups"
      subtitle="Newest accounts"
      action={
        <Link to="/admin/users" className="text-xs font-semibold text-brand-700 hover:underline">
          All users
        </Link>
      }
    >
      {recent.isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : recent.isError ? (
        <EmptyState icon={CircleAlert} title="Couldn't load sign-ups">
          {errorText(recent.error)}
        </EmptyState>
      ) : recent.data.items.length === 0 ? (
        <EmptyState icon={Users} title="No users yet">
          Accounts appear here as people register.
        </EmptyState>
      ) : (
        <ul className="-my-1 divide-y divide-slate-100">
          {recent.data.items.map((u) => (
            <li key={u.id} className="flex items-center gap-3 py-2.5">
              <Avatar name={u.fullName} src={u.avatarUrl} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-ink">{u.fullName}</p>
                <p className="truncate text-xs text-ink-muted">
                  {timeAgo(u.createdAt)}
                  {u.city ? ` · ${u.city}` : ''}
                </p>
              </div>
              <Pill tone={ROLE_TONE[u.role]}>{u.role.replace('_', ' ')}</Pill>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
