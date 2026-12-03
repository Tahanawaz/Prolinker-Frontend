import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  ChevronsLeft,
  ChevronsRight,
  ChevronRight,
  ClipboardList,
  CornerDownLeft,
  ExternalLink,
  HardHat,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldAlert,
  Tags,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { PageLoader } from '@/components/ui/PageLoader';
import { useAuth } from '@/features/auth/authContext';
import { useDismiss } from '@/hooks/useDismiss';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';

import { FeedbackProvider as FeedbackProviderRoot } from './Feedback';
import type { AdminStats } from './types';
import { Avatar, Modal } from './ui';

interface NavItem {
  to: string;
  label: string;
  Icon: LucideIcon;
  end?: boolean;
  superOnly?: boolean;
}
interface NavGroup {
  title: string;
  items: NavItem[];
}

const GROUPS: NavGroup[] = [
  {
    title: 'Analytics',
    items: [{ to: '/admin', label: 'Overview', Icon: LayoutDashboard, end: true }],
  },
  {
    title: 'Manage',
    items: [
      { to: '/admin/users', label: 'Users', Icon: Users },
      { to: '/admin/workers', label: 'Workers', Icon: HardHat },
      { to: '/admin/categories', label: 'Categories', Icon: Tags },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/admin/settings', label: 'Settings', Icon: Settings },
      { to: '/admin/audit', label: 'Audit log', Icon: ClipboardList, superOnly: true },
    ],
  },
];
const CRUMBS: Record<string, string> = {
  '/admin': 'Overview',
  '/admin/users': 'Users',
  '/admin/workers': 'Workers',
  '/admin/categories': 'Categories',
  '/admin/settings': 'Settings',
  '/admin/audit': 'Audit log',
};

function Logo({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="flex h-14 items-center gap-2.5 px-4" dir="ltr">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-500 text-white">
        <svg viewBox="0 0 32 32" className="h-[18px] w-[18px]" aria-hidden="true">
          <path
            d="M9 25V7h7.5a6 6 0 0 1 0 12H13v6"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {collapsed ? null : (
        <span className="font-display text-[15px] font-bold tracking-tight text-white">
          ProLinker
          <span className="ms-1.5 rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-brand-300">
            Admin
          </span>
        </span>
      )}
    </div>
  );
}

function Sidebar({
  superAdmin,
  collapsed,
  onToggle,
  onNavigate,
  pending,
}: {
  superAdmin: boolean;
  collapsed: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
  pending: number;
}) {
  return (
    <nav aria-label="Admin" className="flex h-full flex-col bg-slate-950 text-slate-300">
      <Logo collapsed={collapsed} />
      <div className="flex-1 space-y-5 overflow-y-auto px-2.5 py-3">
        {GROUPS.map((group) => {
          const items = group.items.filter((i) => !i.superOnly || superAdmin);
          if (items.length === 0) return null;
          return (
            <div key={group.title}>
              {collapsed ? (
                <div className="mx-2 mb-1.5 h-px bg-white/10" />
              ) : (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                  {group.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {items.map(({ to, label, Icon, end }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={end ?? false}
                      title={collapsed ? label : undefined}
                      {...(onNavigate ? { onClick: onNavigate } : {})}
                      className={({ isActive }) =>
                        cn(
                          'group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                          collapsed && 'justify-center',
                          isActive
                            ? 'bg-white/[0.08] text-white'
                            : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive ? (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-1.5 start-0 w-0.5 rounded-full bg-brand-400"
                            />
                          ) : null}
                          <Icon
                            className={cn(
                              'h-[17px] w-[17px] shrink-0',
                              isActive && 'text-brand-300',
                            )}
                            aria-hidden="true"
                          />
                          {collapsed ? (
                            <span className="sr-only">{label}</span>
                          ) : (
                            <span className="flex-1">{label}</span>
                          )}
                          {to === '/admin/workers' && pending > 0 && !collapsed ? (
                            <span className="rounded-full bg-amber-400/90 px-1.5 text-[10px] font-bold text-amber-950">
                              {pending}
                            </span>
                          ) : null}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <div className="space-y-0.5 border-t border-white/10 p-2.5">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          title={collapsed ? 'View website' : undefined}
          className={cn(
            'flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] text-slate-400 transition-colors hover:bg-white/[0.04] hover:text-slate-100',
            collapsed && 'justify-center',
          )}
        >
          <ExternalLink className="h-[17px] w-[17px]" aria-hidden="true" />
          {collapsed ? <span className="sr-only">View website</span> : 'View website'}
        </a>
        {onToggle ? (
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] text-slate-500 transition-colors hover:bg-white/[0.04] hover:text-slate-200',
              collapsed && 'justify-center',
            )}
          >
            {collapsed ? (
              <ChevronsRight className="h-[17px] w-[17px]" aria-hidden="true" />
            ) : (
              <ChevronsLeft className="h-[17px] w-[17px]" aria-hidden="true" />
            )}
            {collapsed ? null : 'Collapse'}
          </button>
        ) : null}
      </div>
    </nav>
  );
}

function CommandPalette({ items, onClose }: { items: NavItem[]; onClose: () => void }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  const results = items.filter((i) => i.label.toLowerCase().includes(q.trim().toLowerCase()));
  const go = (to: string) => {
    void navigate(to);
    onClose();
  };
  return (
    <Modal title="Quick navigation" onClose={onClose}>
      <div className="-mt-1">
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            aria-label="Jump to"
            placeholder="Jump to…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(results.length - 1, a + 1));
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              }
              if (e.key === 'Enter' && results[active]) go(results[active].to);
            }}
            className="h-10 w-full rounded-lg border-slate-200 bg-slate-50 ps-9 text-sm focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
        <ul className="mt-3 space-y-0.5">
          {results.map((r, i) => (
            <li key={r.to}>
              <button
                type="button"
                onMouseEnter={() => {
                  setActive(i);
                }}
                onClick={() => {
                  go(r.to);
                }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-start text-sm',
                  i === active ? 'bg-slate-100 text-ink' : 'text-ink-soft',
                )}
              >
                <r.Icon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                <span className="flex-1">{r.label}</span>
                {i === active ? (
                  <CornerDownLeft className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                ) : null}
              </button>
            </li>
          ))}
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-ink-muted">No matches</li>
          ) : null}
        </ul>
      </div>
    </Modal>
  );
}

function Popover({
  label,
  icon,
  badge,
  children,
  align = 'end',
}: {
  label: string;
  icon: React.ReactNode;
  badge?: number;
  children: (close: () => void) => React.ReactNode;
  align?: 'end' | 'start';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, () => {
    setOpen(false);
  });
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => {
          setOpen((o) => !o);
        }}
        className="relative grid h-9 w-9 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-slate-100"
      >
        {icon}
        {badge ? (
          <span className="absolute end-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {badge}
          </span>
        ) : null}
      </button>
      {open ? (
        <div
          className={cn(
            'absolute top-11 z-50 w-72 animate-slide-down rounded-xl border border-slate-200 bg-white p-1.5 shadow-lift',
            align === 'end' ? 'end-0' : 'start-0',
          )}
        >
          {children(() => {
            setOpen(false);
          })}
        </div>
      ) : null}
    </div>
  );
}

/** Admin portal shell: fixed sidebar + top bar, only the content area scrolls. */
export default function AdminLayout() {
  const { status, user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('admin.sidebar') === 'collapsed',
  );
  const isAdmin =
    status === 'authenticated' && (user?.role === 'admin' || user?.role === 'super_admin');

  const stats = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api.get<AdminStats>('/admin/stats'),
    enabled: isAdmin,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const pending = stats.data?.workersByVerification.pending ?? 0;
  const complaints = stats.data?.openComplaints ?? 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const superAdmin = user?.role === 'super_admin';
  const flat = useMemo(
    () => GROUPS.flatMap((g) => g.items).filter((i) => !i.superOnly || superAdmin),
    [superAdmin],
  );

  if (status === 'loading') return <PageLoader />;
  if (status !== 'authenticated' || !user)
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem('admin.sidebar', c ? 'expanded' : 'collapsed');
      return !c;
    });
  };
  const crumb = CRUMBS[location.pathname.replace(/\/$/, '')] ?? 'Admin';
  const onLogout = async () => {
    await logout();
    void navigate('/login', { replace: true });
  };

  return (
    <FeedbackProviderRoot>
      <a href="#admin-main" className="skip-link">
        Skip to content
      </a>
      <div className="flex h-dvh overflow-hidden bg-slate-50">
        <aside
          className={cn(
            'hidden shrink-0 transition-[width] duration-200 lg:block',
            collapsed ? 'w-[4.25rem]' : 'w-60',
          )}
        >
          <Sidebar
            superAdmin={superAdmin}
            collapsed={collapsed}
            onToggle={toggle}
            pending={pending}
          />
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-slate-950/50"
              onClick={() => {
                setMobileOpen(false);
              }}
            />
            <div className="relative h-full w-64 max-w-[82vw] animate-fade-in">
              <Sidebar
                superAdmin={superAdmin}
                collapsed={false}
                pending={pending}
                onNavigate={() => {
                  setMobileOpen(false);
                }}
              />
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-3 sm:px-5">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => {
                setMobileOpen(true);
              }}
              className="grid h-9 w-9 place-items-center rounded-lg text-ink hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <nav
              aria-label="Breadcrumb"
              className="hidden items-center gap-1.5 text-[13px] text-ink-muted sm:flex"
            >
              <Link to="/admin" className="hover:text-ink">
                Admin
              </Link>
              <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
              <span className="font-medium text-ink">{crumb}</span>
            </nav>
            <button
              type="button"
              onClick={() => {
                setPaletteOpen(true);
              }}
              className="ms-auto flex h-9 min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-[13px] text-ink-muted transition-colors hover:border-slate-300 sm:ms-auto sm:w-64"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden flex-1 truncate text-start sm:block">Search or jump to…</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 text-[10px] font-semibold text-ink-muted sm:block">
                Ctrl K
              </kbd>
              <span className="sr-only sm:hidden">Search</span>
            </button>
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
                            to="/admin/workers?status=pending"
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
            <Popover
              label="Account menu"
              icon={<Avatar name={user.fullName} className="h-8 w-8" />}
            >
              {(close) => (
                <div>
                  <div className="flex items-center gap-3 px-2.5 py-2.5">
                    <Avatar name={user.fullName} className="h-9 w-9" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{user.fullName}</p>
                      <p className="truncate text-xs text-ink-muted">{user.email}</p>
                    </div>
                  </div>
                  <p className="mx-2.5 mb-1.5 inline-block rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-brand-800">
                    {user.role.replace('_', ' ')}
                  </p>
                  <div className="my-1 h-px bg-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      void onLogout();
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
                  </button>
                </div>
              )}
            </Popover>
          </header>

          <main
            id="admin-main"
            tabIndex={-1}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5 lg:p-6"
          >
            <div className="mx-auto w-full max-w-[1400px]">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
      {paletteOpen ? (
        <CommandPalette
          items={flat}
          onClose={() => {
            setPaletteOpen(false);
          }}
        />
      ) : null}
    </FeedbackProviderRoot>
  );
}
