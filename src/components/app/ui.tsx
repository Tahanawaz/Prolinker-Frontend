import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';

import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { cn } from '@/lib/cn';

// ---- Layout -----------------------------------------------------------------
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-[1.75rem]">
          {title}
        </h1>
        {subtitle ? <p className="mt-0.5 text-[13px] text-ink-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

const CARD =
  'rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.10)]';

/** Greeting banner at the top of each overview. */
export function HeroBanner({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  const today = new Date().toLocaleDateString('en', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return (
    <div className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-800 to-brand-600 p-6 text-white shadow-[0_20px_40px_-20px_rgba(6,78,59,0.55)] sm:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-16 -top-24 h-72 w-72 rounded-full bg-brand-300/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 end-1/3 h-56 w-56 rounded-full bg-amber-300/15 blur-3xl"
      />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-200">{today}</p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-brand-50/85">{subtitle}</p>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}

/** Raised, softly shadowed surface: the building block of every screen. */
export function Panel({
  title,
  subtitle,
  action,
  className,
  bodyClassName,
  children,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn(CARD, className)}>
      {title ? (
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-ink">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      <div className={cn('p-4 sm:p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-slate-100', className)} />
  );
}

// ---- Data display -------------------------------------------------------------
export function Sparkline({ values, color = '#10b981' }: { values: number[]; color?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(1, ...values);
  const w = 100;
  const h = 28;
  const pts = values.map(
    (v, i) => `${(i / (values.length - 1)) * w},${h - 2 - (v / max) * (h - 6)}`,
  );
  const flat = values.every((v) => v === 0);
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="h-7 w-full"
    >
      {flat ? (
        <line x1="0" x2={w} y1={h - 2} y2={h - 2} stroke="#e2e8f0" strokeWidth="1.5" />
      ) : (
        <>
          <polygon points={`0,${h} ${pts.join(' ')} ${w},${h}`} fill={color} opacity="0.1" />
          <polyline
            points={pts.join(' ')}
            fill="none"
            stroke={color}
            strokeWidth="1.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </>
      )}
    </svg>
  );
}

export function Kpi({
  label,
  value,
  hint,
  icon: Icon,
  trend,
  spark,
  sparkColor,
  loading,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  /** Percentage change; undefined hides the badge. */
  trend?: number | undefined;
  spark?: number[] | undefined;
  sparkColor?: string;
  loading?: boolean;
}) {
  return (
    <div
      className={cn(
        CARD,
        'flex h-full min-h-[9.5rem] flex-col p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_18px_32px_-16px_rgba(15,23,42,0.18)]',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="flex min-w-0 items-center gap-2 truncate text-xs font-medium text-ink-muted">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-[0_6px_14px_-6px_rgba(4,120,87,0.7)]">
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          {label}
        </p>
        {trend !== undefined && Number.isFinite(trend) ? (
          <span
            title="Second half of the selected range vs the first half"
            className={cn(
              'inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
              trend >= 0 ? 'bg-brand-50 text-brand-700' : 'bg-rose-50 text-rose-700',
            )}
          >
            {trend >= 0 ? (
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            ) : (
              <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
            )}
            {Math.abs(Math.round(trend))}%
          </span>
        ) : null}
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-24" />
      ) : (
        <p
          className="mt-4 truncate font-display text-3xl font-bold tabular-nums leading-none tracking-tight text-ink"
          dir="ltr"
        >
          {value}
        </p>
      )}
      <div className="mt-auto pt-3">
        {spark ? <Sparkline values={spark} color={sparkColor ?? '#10b981'} /> : null}
        <p className="mt-1.5 truncate text-xs text-ink-muted" title={hint}>
          {hint ?? ' '}
        </p>
      </div>
    </div>
  );
}

export function Pill({
  tone,
  children,
}: {
  tone: 'green' | 'amber' | 'red' | 'slate' | 'blue' | 'violet';
  children: ReactNode;
}) {
  const dot = {
    green: 'bg-brand-500',
    amber: 'bg-amber-500',
    red: 'bg-rose-500',
    slate: 'bg-slate-400',
    blue: 'bg-sky-500',
    violet: 'bg-violet-500',
  };
  const text = {
    green: 'text-brand-700 bg-brand-50',
    amber: 'text-amber-700 bg-amber-50',
    red: 'text-rose-700 bg-rose-50',
    slate: 'text-slate-600 bg-slate-100',
    blue: 'text-sky-700 bg-sky-50',
    violet: 'text-violet-700 bg-violet-50',
  };
  return (
    <span
      className={cn(
        'ring-current/10 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset',
        text[tone],
      )}
    >
      <span aria-hidden="true" className={cn('h-1.5 w-1.5 rounded-full', dot[tone])} />
      {children}
    </span>
  );
}

const AVATAR_TONES = [
  'bg-sky-100 text-sky-700',
  'bg-violet-100 text-violet-700',
  'bg-brand-100 text-brand-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
];
export function Avatar({
  name,
  src,
  className,
}: {
  name: string;
  /** Profile photo; initials are shown when there is none. */
  src?: string | null | undefined;
  className?: string;
}) {
  const tone =
    AVATAR_TONES[
      Array.from({ length: name.length }, (_, i) => name.charCodeAt(i)).reduce((t, c) => t + c, 0) %
        AVATAR_TONES.length
    ] ?? AVATAR_TONES[0];
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  if (src) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        className={cn('h-8 w-8 shrink-0 rounded-full bg-slate-200 object-cover', className)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold',
        tone,
        className,
      )}
    >
      {initials || '?'}
    </span>
  );
}

/** Give every cell its column name, shown when the table is stacked into cards. */
function withLabels(head: ReactNode[], rows: ReactNode): ReactNode {
  return Children.map(rows, (row) => {
    if (!isValidElement<{ children?: ReactNode }>(row) || row.type !== 'tr') return row;
    const cells = Children.toArray(row.props.children).map((cell, index) => {
      const label = head[index];
      return isValidElement<{ label?: string }>(cell) && typeof label === 'string'
        ? cloneElement(cell, { label })
        : cell;
    });
    return cloneElement(row, {}, ...cells);
  });
}

export function DataTable({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="data-table-wrap -mx-4 overflow-x-auto sm:-mx-5">
      <table className="data-table min-w-full text-start text-[13px]">
        <thead>
          <tr className="border-y border-slate-100 bg-slate-50/70 text-[11px] uppercase tracking-wider text-slate-500">
            {head.map((h, i) => (
              <th
                key={i}
                scope="col"
                className="whitespace-nowrap px-4 py-3 text-start font-semibold first:ps-4 last:pe-4 sm:first:ps-5 sm:last:pe-5"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{withLabels(head, children)}</tbody>
      </table>
    </div>
  );
}
export const Td = ({
  className,
  children,
  label,
}: {
  className?: string;
  children?: ReactNode;
  /** Column name, supplied by DataTable for the stacked card layout. */
  label?: string;
}) => (
  <td
    data-label={label}
    className={cn(
      'px-4 py-2.5 align-middle first:ps-4 last:pe-4 sm:first:ps-5 sm:last:pe-5',
      className,
    )}
  >
    <div className="contents">{children}</div>
  </td>
);

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon?: LucideIcon;
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      {Icon ? (
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-500">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      ) : null}
      {title ? <p className="text-sm font-semibold text-ink">{title}</p> : null}
      <p className="max-w-xs text-[13px] text-ink-muted">{children}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-3 py-1" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-3.5 w-1/4" />
          <Skeleton className="ms-auto h-3.5 w-1/5" />
        </div>
      ))}
    </div>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="-mb-1 mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-ink-muted">
      <span>
        Showing{' '}
        <strong className="text-ink">
          {from}–{to}
        </strong>{' '}
        of {total.toLocaleString()}
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          className="!h-8 !px-2"
          disabled={page <= 1}
          aria-label="Previous page"
          onClick={() => {
            onPage(page - 1);
          }}
        >
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </Button>
        <span className="px-2 tabular-nums">
          {page} / {pages}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="!h-8 !px-2"
          disabled={page >= pages}
          aria-label="Next page"
          onClick={() => {
            onPage(page + 1);
          }}
        >
          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

// ---- Compact form controls (toolbar-sized) -------------------------------------
export function SearchField(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Input icon={Search} {...props} className={cn('!h-9 !rounded-lg !text-sm', props.className)} />
  );
}
export function FilterSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <Select {...props} className={cn('!h-9 !rounded-lg !text-sm', props.className)} />;
}
export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center gap-2.5">{children}</div>;
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { id: T; label: string }[];
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex max-w-full overflow-x-auto rounded-lg bg-slate-100 p-0.5"
    >
      {items.map((it) => (
        <button
          key={it.id}
          role="tab"
          type="button"
          aria-selected={value === it.id}
          onClick={() => {
            onChange(it.id);
          }}
          className={cn(
            'whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors',
            value === it.id ? 'bg-white text-ink shadow-sm' : 'text-ink-muted hover:text-ink',
          )}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({
  title,
  description,
  onClose,
  children,
  footer,
  size = 'md',
}: {
  title: string;
  description?: string | undefined;
  onClose: () => void;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!dialogRef.current?.contains(previousFocus)) dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
      if (e.key !== 'Tab') return;
      const dialog = dialogRef.current;
      const controls = Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'a[href], button, input, select, textarea, [tabindex]',
        ) ?? [],
      ).filter((control) => control.tabIndex >= 0 && !control.matches(':disabled, [hidden]'));
      const first = controls[0];
      const last = controls.at(-1);
      const focus = document.activeElement;
      if (
        !dialog?.contains(focus) ||
        focus === dialog ||
        (e.shiftKey ? focus === first : focus === last)
      ) {
        e.preventDefault();
        ((e.shiftKey ? last : first) ?? dialog)?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[60] grid place-items-end sm:place-items-center sm:p-5">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-[3px]"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'relative flex max-h-[92dvh] w-full animate-fade-up flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift outline-none ring-1 ring-black/10 sm:rounded-3xl',
          { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-3xl' }[size],
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-brand-100 bg-brand-50/65 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id={titleId} className="break-words font-display text-lg font-bold text-ink">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-1 text-sm leading-5 text-ink-soft">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-brand-100 bg-white text-ink-muted hover:border-brand-200 hover:text-brand-800 focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <X className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </header>
        {children ? (
          <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
            {children}
          </div>
        ) : null}
        {footer ? (
          <footer className="shrink-0 border-t border-slate-200 bg-white px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
