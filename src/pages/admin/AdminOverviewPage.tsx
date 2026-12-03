import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Banknote,
  CalendarCheck,
  CircleAlert,
  HardHat,
  HeartHandshake,
  UserPlus,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { Donut, HBars, TimeChart } from '@/features/admin/charts';
import { CATEGORICAL, SERIES, compactNumber } from '@/features/admin/palette';
import type { AdminAnalytics, AdminStats } from '@/features/admin/types';
import {
  Avatar,
  EmptyState,
  Kpi,
  PageHeader,
  Panel,
  Pill,
  Skeleton,
  Tabs,
} from '@/features/admin/ui';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';

const RANGES = [7, 30, 90] as const;
type Metric = 'signups' | 'bookings' | 'revenue';

const STATUS_COLORS: Record<string, string> = {
  pending: SERIES.yellow,
  accepted: SERIES.blue,
  in_progress: SERIES.violet,
  completed: SERIES.green,
  rejected: SERIES.red,
  cancelled: '#94a3b8',
};
const label = (s: string) => s.replace('_', ' ').replace(/^./, (c) => c.toUpperCase());
/** Compact PKR for KPI tiles: 2.3M, 61.4K. Full figures stay in charts/tooltips. */
const money = (n: number): string =>
  n >= 1_000_000
    ? `PKR ${(n / 1_000_000).toFixed(2).replace(/.?0+$/, '')}M`
    : n >= 100_000
      ? `PKR ${(n / 1000).toFixed(0)}K`
      : formatPKR(n);
const sum = (values: number[]) => values.reduce((t, n) => t + n, 0);

/** % change of the second half of a series vs the first half (undefined if no baseline). */
function trendOf(values: number[]): number | undefined {
  const mid = Math.floor(values.length / 2);
  const before = sum(values.slice(0, mid));
  const after = sum(values.slice(mid));
  return before > 0 ? ((after - before) / before) * 100 : undefined;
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
          Check that the API is running, then try again.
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
  const loading = !s;
  const totalUsers = s ? sum(Object.values(s.usersByRole)) : 0;
  const totalBookings = s ? sum(Object.values(s.bookingsByStatus)) : 0;
  const pending = s?.workersByVerification.pending ?? 0;

  const signupSeries = a?.signups.map((d) => d.customers + d.workers) ?? [];
  const bookingSeries = a?.bookings.map((d) => d.total) ?? [];
  const revenueSeries = a?.revenue.map((d) => d.gross) ?? [];

  const chart = (() => {
    if (!a) return null;
    if (metric === 'signups')
      return (
        <TimeChart
          height={290}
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
          height={290}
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
        height={290}
        title="Gross revenue and platform commission per day"
        labels={a.revenue.map((d) => d.date)}
        formatValue={(n) => formatPKR(n)}
        series={[
          { name: 'Gross', color: SERIES.blue, values: a.revenue.map((d) => d.gross) },
          { name: 'Commission', color: SERIES.aqua, values: a.revenue.map((d) => d.commission) },
        ]}
      />
    );
  })();

  return (
    <>
      <PageHeader
        title="Overview"
        subtitle={
          pending > 0
            ? `${pending} worker${pending > 1 ? 's' : ''} waiting for review`
            : 'Everything is up to date'
        }
        actions={
          <div
            role="group"
            aria-label="Time range"
            className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5"
          >
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={days === r}
                onClick={() => {
                  setDays(r);
                }}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${days === r ? 'bg-slate-900 text-white' : 'text-ink-soft hover:bg-slate-100'}`}
              >
                {r}d
              </button>
            ))}
          </div>
        }
      />

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Kpi
          loading={loading}
          icon={Users}
          label="Total users"
          value={totalUsers.toLocaleString()}
          hint={s ? `+${s.newUsersLast30Days} last 30 days` : ''}
        />
        <Kpi
          loading={loading}
          icon={UserPlus}
          label="Sign-ups"
          value={a ? sum(signupSeries).toLocaleString() : '—'}
          trend={trendOf(signupSeries)}
          spark={signupSeries}
          sparkColor={SERIES.blue}
          hint={`Last ${days} days`}
        />
        <Kpi
          loading={loading}
          icon={HardHat}
          label="Pending review"
          value={pending}
          hint={s ? `${s.usersByRole.worker ?? 0} workers · ${s.tevtaCertifiedWorkers} TEVTA` : ''}
        />
        <Kpi
          loading={loading}
          icon={CalendarCheck}
          label="Bookings"
          value={a ? sum(bookingSeries).toLocaleString() : '—'}
          trend={trendOf(bookingSeries)}
          spark={bookingSeries}
          sparkColor={SERIES.violet}
          hint={`${totalBookings.toLocaleString()} total`}
        />
        <Kpi
          loading={loading}
          icon={Banknote}
          label="Revenue"
          value={a ? money(sum(revenueSeries)) : '—'}
          trend={trendOf(revenueSeries)}
          spark={revenueSeries}
          sparkColor={SERIES.aqua}
          hint={`Last ${days} days`}
        />
        <Kpi
          loading={loading}
          icon={HeartHandshake}
          label="Emergency fund"
          value={s ? money(s.emergencyFundBalance) : '—'}
          hint={
            s
              ? `${s.pendingFundRequests} pending request${s.pendingFundRequests === 1 ? '' : 's'}`
              : ''
          }
        />
      </div>

      {/* Main chart + status */}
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
          {chart ?? <Skeleton className="h-64 w-full" />}
        </Panel>
        <Panel title="Bookings by status" subtitle="All time">
          {s ? (
            <Donut
              stacked
              title="Bookings by status"
              centerLabel="bookings"
              slices={Object.entries(s.bookingsByStatus).map(([k, v]) => ({
                label: label(k),
                value: v,
                color: STATUS_COLORS[k] ?? '#94a3b8',
              }))}
            />
          ) : (
            <Skeleton className="h-56 w-full" />
          )}
        </Panel>
      </div>

      {/* Breakdowns */}
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Panel
          title="Worker verification"
          subtitle="Review pipeline"
          action={
            pending > 0 ? (
              <Link
                to="/admin/workers?status=pending"
                className="text-xs font-semibold text-brand-700 hover:underline"
              >
                Review {pending}
              </Link>
            ) : undefined
          }
        >
          {s ? (
            <Donut
              stacked
              title="Workers by verification status"
              centerLabel="workers"
              slices={[
                {
                  label: 'Approved',
                  value: s.workersByVerification.approved ?? 0,
                  color: SERIES.green,
                },
                {
                  label: 'Pending',
                  value: s.workersByVerification.pending ?? 0,
                  color: SERIES.yellow,
                },
                {
                  label: 'Rejected',
                  value: s.workersByVerification.rejected ?? 0,
                  color: SERIES.red,
                },
              ]}
            />
          ) : (
            <Skeleton className="h-56 w-full" />
          )}
        </Panel>
        <Panel title="Users by role">
          {s ? (
            <Donut
              stacked
              title="Users by role"
              centerLabel="users"
              slices={Object.entries(s.usersByRole).map(([k, v], i) => ({
                label: label(k),
                value: v,
                color: CATEGORICAL[i % CATEGORICAL.length] ?? SERIES.blue,
              }))}
            />
          ) : (
            <Skeleton className="h-56 w-full" />
          )}
        </Panel>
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
            <Skeleton className="h-56 w-full" />
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel
          title="Top-rated workers"
          subtitle="Verified workers by rating"
          action={
            <Link
              to="/admin/workers"
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              View all
            </Link>
          }
        >
          {!a ? (
            <Skeleton className="h-40 w-full" />
          ) : a.topWorkers.length === 0 ? (
            <EmptyState icon={HardHat} title="No verified workers yet">
              Approved workers with ratings will appear here.
            </EmptyState>
          ) : (
            <ol className="-my-1 divide-y divide-slate-100">
              {a.topWorkers.map((w) => (
                <li key={w.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={w.fullName} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-ink">{w.fullName}</p>
                    <p className="truncate text-xs text-ink-muted">
                      {w.city ?? '—'} · {w.totalJobs} jobs
                    </p>
                  </div>
                  <Pill tone="amber">★ {w.avgRating.toFixed(1)}</Pill>
                </li>
              ))}
            </ol>
          )}
        </Panel>
        <Panel title="Top cities" subtitle="Customers and workers">
          {a ? (
            <HBars
              title="Users per city"
              color={SERIES.violet}
              empty="No city data yet"
              items={a.usersByCity.map((c) => ({ label: c.city, value: c.users }))}
              formatValue={compactNumber}
            />
          ) : (
            <Skeleton className="h-40 w-full" />
          )}
        </Panel>
      </div>
      {s && s.openComplaints > 0 ? (
        <p className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />{' '}
          {s.openComplaints} open complaint{s.openComplaints > 1 ? 's' : ''} need attention.
        </p>
      ) : null}
    </>
  );
}
