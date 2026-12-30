import {
  ChevronRight,
  CornerDownLeft,
  ExternalLink,
  LogOut,
  Menu,
  Search,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { FeedbackProvider } from '@/components/app/Feedback';
import { Avatar, Modal } from '@/components/app/ui';
import { PageLoader } from '@/components/ui/PageLoader';
import { useAuth } from '@/features/auth/authContext';
import { useConfirmSignOut } from '@/features/auth/useConfirmSignOut';
import { useDismiss } from '@/hooks/useDismiss';
import { cn } from '@/lib/cn';
import type { UserRole } from '@/types/api';

export interface NavItem {
  to: string;
  label: string;
  Icon: LucideIcon;
  end?: boolean;
  roles?: UserRole[];
}
export interface NavGroup {
  /** Optional section heading; the first group usually has none. */
  title?: string;
  items: NavItem[];
}

export interface ShellConfig {
  /** Crumb root label and its link, e.g. "Admin" → /admin. */
  rootLabel: string;
  rootPath: string;
  groups: NavGroup[];
  crumbs: Record<string, string>;
  /** Small tag next to the logo, e.g. "Admin". */
  tag?: string;
  allow: (role: UserRole) => boolean;
  /** Where a signed-in but disallowed role is sent. */
  deniedTo: (role: UserRole) => string;
  badge?: (to: string) => number | undefined;
  bell?: ReactNode;
  /** Role pill under the user's name. */
  accountNote?: string;
}

function Logo({ tag }: { tag?: string | undefined }) {
  return (
    <div
      className="flex h-[4.5rem] shrink-0 items-center gap-3 px-5 [@media(max-height:760px)]:h-14"
      dir="ltr"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-300 to-brand-600 text-white shadow-[0_8px_20px_-6px_rgba(16,185,129,0.8)] ring-1 ring-white/20 [@media(max-height:760px)]:h-8 [@media(max-height:760px)]:w-8">
        <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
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
      <span className="font-display text-[17px] font-bold tracking-tight text-white">
        ProLinker
        {tag ? (
          <span className="ms-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-2 py-0.5 align-middle text-[9px] font-bold uppercase tracking-widest text-brand-300">
            {tag}
          </span>
        ) : null}
      </span>
    </div>
  );
}

/** Signed-in identity with the two things people look for here: the website and log out. */
function SidebarUser() {
  const { user } = useAuth();
  const confirmSignOut = useConfirmSignOut();
  if (!user) return null;
  const action =
    'grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors';
  return (
    <div className="m-3 flex shrink-0 items-center gap-2.5 rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.02] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] [@media(max-height:760px)]:m-2 [@media(max-height:760px)]:p-2">
      <Avatar
        name={user.fullName}
        src={user.avatarUrl}
        className="h-9 w-9 ring-2 ring-brand-400/40"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-white">{user.fullName}</p>
        <p className="truncate text-[11px] capitalize text-brand-300">
          {user.role.replace('_', ' ')}
        </p>
      </div>
      <a
        href="/"
        target="_blank"
        rel="noreferrer"
        title="View website"
        aria-label="View website"
        className={cn(action, 'hover:bg-white/10 hover:text-white')}
      >
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
      <button
        type="button"
        title="Log out"
        aria-label="Sign out"
        onClick={() => void confirmSignOut()}
        className={cn(action, 'hover:bg-rose-500/15 hover:text-rose-300')}
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function Sidebar({
  config,
  role,
  onNavigate,
}: {
  config: ShellConfig;
  role: UserRole;
  onNavigate?: () => void;
}) {
  return (
    <nav
      aria-label={config.rootLabel}
      className="relative flex h-full flex-col overflow-hidden border-e border-white/5 bg-gradient-to-b from-brand-950 via-[#041a14] to-slate-950 text-slate-300"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -start-20 -top-24 h-64 w-64 rounded-full bg-brand-500/20 blur-3xl"
      />
      <div className="relative">
        <Logo tag={config.tag} />
      </div>
      {/* No visible scrollbar; wheel and keyboard still reach items on very short screens. */}
      <div className="relative min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [@media(max-height:760px)]:space-y-1.5 [@media(max-height:760px)]:py-0">
        {config.groups.map((group, index) => {
          const items = group.items.filter((i) => !i.roles || i.roles.includes(role));
          if (items.length === 0) return null;
          return (
            <div key={group.title ?? index}>
              {group.title ? (
                <>
                  <p className="mb-1.5 flex items-center gap-2 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-200/45 [@media(max-height:760px)]:hidden">
                    {group.title}
                    <span aria-hidden="true" className="h-px flex-1 bg-white/[0.07]" />
                  </p>
                  <div className="mx-2 mb-1.5 hidden h-px bg-white/[0.07] [@media(max-height:760px)]:block" />
                </>
              ) : null}
              <ul className="space-y-0.5">
                {items.map(({ to, label, Icon, end }) => {
                  const badge = config.badge?.(to);
                  return (
                    <li key={to}>
                      <NavLink
                        to={to}
                        end={end ?? false}
                        {...(onNavigate ? { onClick: onNavigate } : {})}
                        className={({ isActive }) =>
                          cn(
                            'group flex items-center gap-3 rounded-xl p-1.5 text-[13px] font-medium transition-all duration-200 [@media(max-height:760px)]:py-0.5',
                            isActive
                              ? 'bg-gradient-to-r from-brand-500/25 to-brand-500/[0.04] text-white shadow-[inset_0_0_0_1px_rgba(52,211,153,0.2)]'
                              : 'text-slate-400 hover:bg-white/[0.05] hover:text-white',
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <span
                              className={cn(
                                'grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-all duration-200 [@media(max-height:760px)]:h-7 [@media(max-height:760px)]:w-7',
                                isActive
                                  ? 'bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-[0_6px_16px_-6px_rgba(16,185,129,0.9)]'
                                  : 'bg-white/[0.04] group-hover:bg-white/10',
                              )}
                            >
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span className="flex-1">{label}</span>
                            {badge ? (
                              <span className="me-1.5 min-w-5 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-1.5 text-center text-[10px] font-bold leading-5 text-amber-950 shadow-[0_4px_10px_-3px_rgba(245,158,11,0.8)]">
                                {badge}
                              </span>
                            ) : null}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      <div className="relative shrink-0">
        <SidebarUser />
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

export function Popover({
  label,
  icon,
  badge,
  onOpen,
  children,
}: {
  label: string;
  icon: ReactNode;
  badge?: number;
  onOpen?: () => void;
  children: (close: () => void) => ReactNode;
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
          if (!open) onOpen?.();
          setOpen(!open);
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
        <div className="absolute end-0 top-11 z-50 w-72 animate-slide-down rounded-xl border border-slate-200 bg-white p-1.5 shadow-lift">
          {children(() => {
            setOpen(false);
          })}
        </div>
      ) : null}
    </div>
  );
}

/** App shell: fixed sidebar + top bar, only the content area scrolls. */
export function AppShell({ config }: { config: ShellConfig }) {
  return (
    <FeedbackProvider>
      <AppShellContent config={config} />
    </FeedbackProvider>
  );
}

function AppShellContent({ config }: { config: ShellConfig }) {
  const { status, user } = useAuth();
  const confirmSignOut = useConfirmSignOut();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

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

  const role = user?.role;
  const flat = useMemo(
    () =>
      config.groups
        .flatMap((g) => g.items)
        .filter((i) => !i.roles || (role && i.roles.includes(role))),
    [config.groups, role],
  );

  if (status === 'loading') return <PageLoader />;
  if (status !== 'authenticated' || !user || !role)
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (!config.allow(role)) return <Navigate to={config.deniedTo(role)} replace />;

  const crumb = config.crumbs[location.pathname.replace(/\/$/, '')] ?? config.rootLabel;
  return (
    <>
      <a href="#app-main" className="skip-link">
        Skip to content
      </a>
      <div className="relative flex h-dvh overflow-hidden bg-[#f6f8f7]">
        <aside className="hidden w-64 shrink-0 lg:block">
          <Sidebar config={config} role={role} />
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
                config={config}
                role={role}
                onNavigate={() => {
                  setMobileOpen(false);
                }}
              />
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="relative z-20 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200/70 bg-white/80 px-3 backdrop-blur-xl sm:px-6">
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
              <Link to={config.rootPath} className="hover:text-ink">
                {config.rootLabel}
              </Link>
              {crumb !== config.rootLabel ? (
                <>
                  <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  <span className="font-medium text-ink">{crumb}</span>
                </>
              ) : null}
            </nav>
            <button
              type="button"
              onClick={() => {
                setPaletteOpen(true);
              }}
              className="ms-auto flex h-10 min-w-0 items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-100/60 px-3.5 text-[13px] text-ink-muted transition-all hover:border-brand-300 hover:bg-white hover:shadow-sm sm:w-72"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden flex-1 truncate text-start sm:block">Search or jump to…</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 text-[10px] font-semibold text-ink-muted sm:block">
                Ctrl K
              </kbd>
              <span className="sr-only sm:hidden">Search</span>
            </button>
            {config.bell}
            <Popover
              label="Account menu"
              icon={<Avatar name={user.fullName} src={user.avatarUrl} className="h-8 w-8" />}
            >
              {(close) => (
                <div>
                  <div className="flex items-center gap-3 px-2.5 py-2.5">
                    <Avatar name={user.fullName} src={user.avatarUrl} className="h-9 w-9" />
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
                      void confirmSignOut();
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
            id="app-main"
            tabIndex={-1}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[radial-gradient(900px_320px_at_85%_-80px,rgba(16,185,129,0.09),transparent)] p-3 sm:p-6 lg:p-8"
          >
            <div key={location.pathname} className="mx-auto w-full max-w-[1400px] animate-fade-in">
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
    </>
  );
}
