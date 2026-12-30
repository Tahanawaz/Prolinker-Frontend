import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CalendarCheck,
  LayoutDashboard,
  Search,
  UserCog,
  UserRound,
  Wallet,
} from 'lucide-react';

import { timeAgo } from '@/components/app/hooks';
import { useAuth } from '@/features/auth/authContext';
import { AppShell, Popover, type NavGroup, type ShellConfig } from '@/features/shell/AppShell';
import { api } from '@/lib/api';
import type { AppNotification, Dashboard } from '@/types/api';

const GROUPS: NavGroup[] = [
  {
    title: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Home', Icon: LayoutDashboard, end: true },
      { to: '/dashboard/find', label: 'Find workers', Icon: Search, roles: ['customer'] },
      { to: '/dashboard/bookings', label: 'My bookings', Icon: CalendarCheck, roles: ['customer'] },
      { to: '/dashboard/bookings', label: 'My jobs', Icon: CalendarCheck, roles: ['worker'] },
      { to: '/dashboard/earnings', label: 'Earnings', Icon: Wallet, roles: ['worker'] },
      { to: '/dashboard/profile', label: 'Work profile', Icon: UserCog, roles: ['worker'] },
    ],
  },
  { title: 'Settings', items: [{ to: '/dashboard/account', label: 'Account', Icon: UserRound }] },
];

function NotificationsBell() {
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<AppNotification[]>('/notifications'),
    refetchInterval: 15_000,
  });
  const readAll = useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const items = Array.isArray(list.data) ? list.data : [];
  const unread = items.filter((n) => !n.isRead).length;
  return (
    <Popover
      label="Notifications"
      icon={<Bell className="h-[18px] w-[18px]" aria-hidden="true" />}
      badge={unread}
      onOpen={() => void list.refetch()}
    >
      {() => (
        <div>
          <div className="flex items-center justify-between gap-3 px-2.5 py-2">
            <p className="text-sm font-semibold text-ink">Notifications</p>
            {unread > 0 ? (
              <button
                type="button"
                onClick={() => {
                  readAll.mutate();
                }}
                className="text-xs font-semibold text-brand-700 hover:underline"
              >
                Mark all read
              </button>
            ) : null}
          </div>
          {items.length === 0 ? (
            <p className="px-2.5 pb-3 text-sm text-ink-muted">Nothing new yet.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {items.map((n) => (
                <li
                  key={n.id}
                  className={`rounded-lg px-2.5 py-2 ${n.isRead ? '' : 'bg-brand-50'}`}
                >
                  <p className="text-[13px] font-semibold text-ink">{n.title}</p>
                  <p className="text-xs text-ink-muted">{n.body}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{timeAgo(n.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Popover>
  );
}

/** Customer / worker app. Admins are redirected to the admin portal. */
export default function PortalLayout() {
  const { user } = useAuth();
  const dashboard = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: () => api.get<Dashboard>('/dashboard'),
    enabled: user?.role === 'worker',
  });
  const requests =
    dashboard.data?.role === 'worker' ? (dashboard.data.jobsByStatus.pending ?? 0) : 0;
  const config: ShellConfig = {
    rootLabel: 'Dashboard',
    rootPath: '/dashboard',
    groups: GROUPS,
    crumbs: {
      '/dashboard/find': 'Find workers',
      '/dashboard/profile': 'Work profile',
      '/dashboard/earnings': 'Earnings',
      '/dashboard/bookings': user?.role === 'worker' ? 'My jobs' : 'My bookings',
      '/dashboard/account': 'Account',
    },
    allow: (role) => role === 'customer' || role === 'worker',
    deniedTo: () => '/admin',
    ...(requests
      ? { badge: (to: string) => (to === '/dashboard/bookings' ? requests : undefined) }
      : {}),
    bell: <NotificationsBell />,
  };
  return <AppShell config={config} />;
}
