import { CircleCheck, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/Badge';
import { useContent } from '@/content';
import { cn } from '@/lib/cn';

interface AuthShellProps {
  title: string;
  subtitle?: string | undefined;
  /** Shows the Log in | Sign up switch when set. */
  mode?: 'login' | 'signup' | undefined;
  children: ReactNode;
  footer?: ReactNode;
}

/** Log in | Sign up segmented switch with a sliding indicator. */
function AuthTabs({ mode }: { mode: 'login' | 'signup' }) {
  const { auth } = useContent();
  const tabs = [
    { key: 'login', to: '/login', label: auth.tabs.login },
    { key: 'signup', to: '/signup', label: auth.tabs.signup },
  ] as const;

  return (
    <div
      className={cn(
        'relative grid grid-cols-2 rounded-2xl bg-slate-100 p-1',
        mode === 'login'
          ? 'mb-3 [@media(max-height:35rem)]:mb-2 sm:[@media(max-height:35rem)]:order-last sm:[@media(max-height:35rem)]:mb-0'
          : 'mb-7',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-y-1 start-1 w-[calc(50%-0.25rem)] rounded-xl bg-white shadow-sm ring-1 ring-black/5 transition-transform duration-300 ease-out',
          mode === 'signup' && 'translate-x-full rtl:-translate-x-full',
        )}
      />
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          to={tab.to}
          replace
          aria-current={mode === tab.key ? 'page' : undefined}
          className={cn(
            'relative z-10 flex min-h-11 items-center justify-center rounded-xl py-2.5 text-center text-sm font-semibold transition-colors',
            mode === tab.key ? 'text-ink' : 'text-ink-muted hover:text-ink',
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

/**
 * Auth layout: brand story on the dark side (desktop), the form on a white card.
 * Typography is deliberately light and compact so forms read well on phones.
 */
export function AuthShell({ title, subtitle, mode, children, footer }: AuthShellProps) {
  const { auth, home } = useContent();
  const stats = home.stats.slice(0, 3);
  const compact = mode === 'login';

  return (
    <section
      className={cn(
        'relative isolate min-h-dvh overflow-hidden bg-brand-950',
        compact
          ? 'grid items-center pb-3 pt-[5.25rem] [@media(max-height:35rem)]:pb-2 [@media(max-height:35rem)]:pt-[4.75rem]'
          : 'pb-12 pt-24 sm:pb-16 sm:pt-28 lg:pt-32',
      )}
    >
      <div aria-hidden="true" className="bg-grid-dark mask-fade-b absolute inset-0 -z-10" />
      <div
        aria-hidden="true"
        className="absolute -top-32 start-[-10%] -z-10 h-[30rem] w-[30rem] animate-blob rounded-full bg-brand-500/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 end-[-10%] -z-10 h-80 w-80 animate-blob-slow rounded-full bg-accent-400/15 blur-3xl"
      />

      <div
        className={cn(
          'container grid items-center gap-12 lg:gap-16 xl:gap-24',
          compact
            ? 'lg:[@media(min-height:36rem)]:grid-cols-[1fr_minmax(0,29rem)]'
            : 'lg:grid-cols-[1fr_minmax(0,29rem)]',
        )}
      >
        {/* Brand story (desktop only) */}
        <div
          className={cn(
            'hidden animate-fade-left text-white rtl:animate-fade-right',
            compact ? 'lg:[@media(min-height:36rem)]:block' : 'lg:block',
          )}
        >
          <Badge tone="dark">{auth.panel.eyebrow}</Badge>
          <p className="mt-6 max-w-md text-balance font-display text-3xl font-bold leading-snug xl:text-[2.1rem]">
            {auth.panel.title}
          </p>
          <ul className="mt-8 space-y-3.5">
            {auth.panel.points.map((point, index) => (
              <li
                key={point}
                className="flex animate-item-in items-center gap-3 text-[15px] text-brand-100/85"
                style={{ animationDelay: `${200 + index * 100}ms` }}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-accent-300 ring-1 ring-white/15">
                  <CircleCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                {point}
              </li>
            ))}
          </ul>
          <dl className="mt-12 grid max-w-md grid-cols-3 gap-3">
            {stats.map((stat, index) => (
              <div
                key={stat.label}
                className="flex animate-item-in flex-col-reverse rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                style={{ animationDelay: `${500 + index * 100}ms` }}
              >
                <dt className="mt-1 text-xs leading-snug text-brand-100/60">{stat.label}</dt>
                <dd className="font-display text-2xl font-bold text-white" dir="ltr">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Form card */}
        <div className="mx-auto w-full max-w-[29rem] animate-scale-in">
          <div
            className={cn(
              'rounded-[1.75rem] bg-white shadow-lift ring-1 ring-black/5',
              compact ? 'p-4 sm:px-6 [@media(max-height:35rem)]:py-3' : 'p-5 xs:p-6 sm:p-8',
            )}
          >
            <div
              className={cn(
                compact &&
                  'sm:[@media(max-height:35rem)]:grid sm:[@media(max-height:35rem)]:grid-cols-[1fr_minmax(9rem,0.8fr)] sm:[@media(max-height:35rem)]:items-center sm:[@media(max-height:35rem)]:gap-4',
              )}
            >
              {mode ? <AuthTabs mode={mode} /> : null}
              <div>
                <h1 className="text-[1.4rem] font-bold leading-tight tracking-tight text-ink sm:text-[1.65rem]">
                  {title}
                </h1>
                {subtitle ? (
                  <p
                    className={cn(
                      'mt-1.5 text-sm leading-relaxed text-ink-muted sm:text-[15px]',
                      compact && '[@media(max-height:35rem)]:hidden',
                    )}
                  >
                    {subtitle}
                  </p>
                ) : null}
              </div>
            </div>
            <div className={compact ? 'mt-3 [@media(max-height:35rem)]:mt-2' : 'mt-6'}>
              {children}
            </div>
            {compact ? null : (
              <p className="mt-6 flex items-start gap-2 border-t border-slate-100 pt-5 text-xs leading-relaxed text-ink-muted">
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                {auth.secureNote}
              </p>
            )}
          </div>

          {footer ? (
            <div className="mt-5 text-center text-sm text-brand-100/80">{footer}</div>
          ) : null}

          {/* Compact trust chips on phones (the brand panel is hidden there) */}
          {compact ? null : (
            <ul className="mt-6 flex flex-wrap justify-center gap-2 lg:hidden">
              {auth.panel.points.map((point) => (
                <li
                  key={point}
                  className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-brand-100/75"
                >
                  <CircleCheck className="h-3.5 w-3.5 text-accent-300" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
