import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  CalendarCheck,
  ClipboardList,
  HardHat,
  LayoutDashboard,
  Lock,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Tags,
  UserRound,
  Users,
  Banknote,
  Gift,
  HeartHandshake,
  ShieldQuestion,
} from 'lucide-react';
import { useCallback } from 'react';
import { Link } from 'react-router-dom';

import { AppShell, Popover, type NavGroup, type ShellConfig } from '@/features/shell/AppShell';
import { api } from '@/lib/api';
import { useAuth } from '@/features/auth/authContext';
import { useIdleLogout } from '@/features/auth/useIdleLogout';

import type { AdminStats } from './types';

/** Privileged sessions are not left open on an unattended screen. */
const ADMIN_IDLE_MINUTES = 20;

const GROUPS: NavGroup[] = [
  { items: [{ to: '/admin', label: 'Overview', Icon: LayoutDashboard, end: true }] },
  {
    title: 'Operations',
    items: [
      { to: '/admin/verification', label: 'Verification', Icon: ShieldCheck },
      { to: '/admin/bookings', label: 'Bookings', Icon: CalendarCheck },
      { to: '/admin/disputes', label: 'Disputes', Icon: ShieldQuestion },
    ],
  },
  {
    title: 'Money',
    items: [
      { to: '/admin/payments', label: 'Payments', Icon: Banknote },
      { to: '/admin/bonuses', label: 'Bonuses', Icon: Gift },
      { to: '/admin/emergency-fund', label: 'Emergency fund', Icon: HeartHandshake },
    ],
  },
  {
    title: 'People',
    items: [
      { to: '/admin/users', label: 'Users', Icon: Users },
      { to: '/admin/workers', label: 'Workers', Icon: HardHat },
    ],
  },
  { title: 'Catalog', items: [{ to: '/admin/categories', label: 'Categories', Icon: Tags }] },
  {
    title: 'Platform',
    items: [
      { to: '/admin/security', label: 'Security', Icon: Lock, roles: ['super_admin'] },
      { to: '/admin/account', label: 'My account', Icon: UserRound },
      { to: '/admin/settings', label: 'Settings', Icon: Settings },
      { to: '/admin/audit', label: 'Activity log', Icon: ClipboardList, roles: ['super_admin'] },
    ],
  },
];

const CRUMBS: Record<string, string> = {
  '/admin/verification': 'Verification',
  '/admin/bookings': 'Bookings',
  '/admin/disputes': 'Disputes',
  '/admin/payments': 'Payments',
  '/admin/bonuses': 'Bonuses',
  '/admin/emergency-fund': 'Emergency fund',
  '/admin/users': 'Users',
  '/admin/workers': 'Workers',
  '/admin/categories': 'Categories',
  '/admin/security': 'Security',
  '/admin/account': 'My account',
  '/admin/settings': 'Settings',
  '/admin/audit': 'Activity log',
};

function AdminBell() {
  const { user } = useAuth();
  const enabled = user?.role === 'admin' || user?.role === 'super_admin';
  const stats = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api.get<AdminStats>('/admin/stats'),
    enabled,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const pending = stats.data?.workersByVerification.pending ?? 0;
  const complaints = stats.data?.openComplaints ?? 0;
  return (
    <Popover
      label="Notifications"
      icon={<Bell className="h-[18px] w-[18px]" aria-hidden="true" />}
      badge={pending + complaints}
    >
      {(close) => (
        <div>
          <p className="px-2.5 py-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Needs attention
          </p>
          {pending + complaints === 0 ? (
            <p className="px-2.5 pb-3 text-sm text-ink-muted">You're all caught up.</p>
          ) : (
            <ul>
              {pending > 0 ? (
                <li>
                  <Link
                    to="/admin/verification"
                    onClick={close}
                    className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm hover:bg-slate-50"
                  >
                    <HardHat className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    <span className="flex-1">
                      {pending} worker{pending > 1 ? 's' : ''} awaiting verification
                    </span>
                  </Link>
                </li>
              ) : null}
              {complaints > 0 ? (
                <li className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm">
                  <ShieldAlert className="h-4 w-4 text-rose-600" aria-hidden="true" />
                  <span className="flex-1">
                    {complaints} open complaint{complaints > 1 ? 's' : ''}
                  </span>
                </li>
              ) : null}
            </ul>
          )}
        </div>
      )}
    </Popover>
  );
}

/** Admin portal: only admin / super_admin sessions get through. */
export default function AdminLayout() {
  const { logout } = useAuth();
  const signOutIdle = useCallback(() => {
    void logout();
  }, [logout]);
  useIdleLogout(ADMIN_IDLE_MINUTES, signOutIdle);
  const pending = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api.get<AdminStats>('/admin/stats'),
    enabled: false,
  });
  const pendingCount = pending.data?.workersByVerification.pending;
  const config: ShellConfig = {
    rootLabel: 'Admin',
    rootPath: '/admin',
    tag: 'Admin',
    groups: GROUPS,
    crumbs: CRUMBS,
    allow: (role) => role === 'admin' || role === 'super_admin',
    deniedTo: () => '/dashboard',
    ...(pendingCount
      ? { badge: (to: string) => (to === '/admin/verification' ? pendingCount : undefined) }
      : {}),
    bell: <AdminBell />,
  };
  return <AppShell config={config} />;
}
