import { useId, useMemo, useRef, useState, type PointerEvent } from 'react';

import { cn } from '@/lib/cn';

import { SERIES, compactNumber } from './palette';

/**
 * Lightweight, dependency-free charts (responsive SVG/HTML).
 * Palette: validated categorical slots (blue, orange, aqua, yellow, magenta,
 * green, violet, red), assigned in fixed order. Text always uses text tokens;
 * colour only appears on marks. Every chart has a legend, hover tooltips and a
 * screen-reader table.
 */

const niceMax = (max: number): number => {
  if (max <= 0) return 4;
  const exp = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * exp * 4 >= max) ?? 10;
  return step * exp * 4;
};

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-ink-soft">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: item.color }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** Visually hidden data table: the accessible alternative to the plot. */
function SrTable({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  rows: (string | number)[][];
}) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={String(row[0])}>
            {row.map((cell, i) => (
              <td key={i}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ---------------------------------------------------------------------------
// Line/area chart over time, any number of series, crosshair + tooltip.
// ---------------------------------------------------------------------------
export interface LineSeries {
  name: string;
  color: string;
  values: number[];
}

const W = 640;
const PAD = { top: 12, right: 12, bottom: 26, left: 40 };

export function TimeChart({
  title,
  labels,
  series,
  formatValue = (n) => n.toLocaleString(),
  height: H = 240,
}: {
  title: string;
  labels: string[];
  series: LineSeries[];
  formatValue?: (n: number) => string;
  height?: number;
}) {
  const uid = useId();
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const { yMax, x, y } = useMemo(() => {
    const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;
    return {
      yMax: max,
      x: (i: number) => PAD.left + (labels.length <= 1 ? 0 : (i / (labels.length - 1)) * innerW),
      y: (v: number) => PAD.top + innerH - (v / max) * innerH,
    };
  }, [series, labels.length, H]);

  const isEmpty = series.every((s) => s.values.every((v) => v === 0));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * yMax);
  const xTickIdx = useMemo(() => {
    const count = Math.min(5, labels.length);
    return Array.from({ length: count }, (_, i) =>
      Math.round((i * (labels.length - 1)) / Math.max(1, count - 1)),
    );
  }, [labels.length]);

  const onMove = (event: PointerEvent<SVGRectElement>) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box || labels.length === 0) return;
    const px = ((event.clientX - box.left) / box.width) * W;
    const idx = Math.round(((px - PAD.left) / (W - PAD.left - PAD.right)) * (labels.length - 1));
    setHover(Math.min(labels.length - 1, Math.max(0, idx)));
  };

  const fmtDate = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString('en', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });

  return (
    <div>
      <Legend items={series.map((s) => ({ label: s.name, color: s.color }))} />
      <div className="relative mt-3">
        <svg
          ref={ref}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={title}
          className="block h-auto w-full touch-pan-y select-none"
        >
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.name} id={`${uid}-g${i}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity="0.22" />
                <stop offset="100%" stopColor={s.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={y(t)}
                y2={y(t)}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#64748b">
                {compactNumber(t)}
              </text>
            </g>
          ))}
          {xTickIdx.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={H - 6}
              textAnchor={i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'}
              fontSize="11"
              fill="#64748b"
            >
              {fmtDate(labels[i] ?? '')}
            </text>
          ))}
          {series.map((s, si) => {
            const pts = s.values.map((v, i) => `${x(i)},${y(v)}`);
            return (
              <g key={s.name}>
                {s.values.length > 1 ? (
                  <polygon
                    points={`${x(0)},${y(0)} ${pts.join(' ')} ${x(s.values.length - 1)},${y(0)}`}
                    fill={`url(#${uid}-g${si})`}
                  />
                ) : null}
                <polyline
                  points={pts.join(' ')}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
          {hover !== null ? (
            <g>
              <line
                x1={x(hover)}
                x2={x(hover)}
                y1={PAD.top}
                y2={H - PAD.bottom}
                stroke="#94a3b8"
                strokeDasharray="3 3"
              />
              {series.map((s) => (
                <circle
                  key={s.name}
                  cx={x(hover)}
                  cy={y(s.values[hover] ?? 0)}
                  r="4.5"
                  fill={s.color}
                  stroke="#fff"
                  strokeWidth="2"
                />
              ))}
            </g>
          ) : null}
          <rect
            x={PAD.left}
            y={0}
            width={W - PAD.left - PAD.right}
            height={H}
            fill="transparent"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => {
              setHover(null);
            }}
          />
        </svg>
        {isEmpty ? (
          <div className="pointer-events-none absolute inset-0 grid place-items-center pb-6 ps-10">
            <p className="rounded-lg bg-white/90 px-3 py-1.5 text-xs font-medium text-ink-muted ring-1 ring-slate-200">
              No activity in this period yet
            </p>
          </div>
        ) : null}
        {hover !== null ? (
          <div
            className="pointer-events-none absolute top-0 z-10 min-w-[8rem] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lift"
            style={{
              left: `${(x(hover) / W) * 100}%`,
              transform: `translateX(${hover > labels.length / 2 ? '-105%' : '5%'})`,
            }}
          >
            <p className="font-semibold text-ink">{fmtDate(labels[hover] ?? '')}</p>
            {series.map((s) => (
              <p
                key={s.name}
                className="mt-1 flex items-center justify-between gap-4 text-ink-soft"
              >
                <span className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-sm"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.name}
                </span>
                <span className="font-semibold tabular-nums text-ink">
                  {formatValue(s.values[hover] ?? 0)}
                </span>
              </p>
            ))}
          </div>
        ) : null}
      </div>
      <SrTable
        caption={title}
        head={['Date', ...series.map((s) => s.name)]}
        rows={labels.map((l, i) => [l, ...series.map((s) => s.values[i] ?? 0)])}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Donut with a legend that carries the values (identity never colour-only).
// ---------------------------------------------------------------------------
export interface Slice {
  label: string;
  value: number;
  color: string;
}

export function Donut({
  title,
  slices,
  centerLabel,
  stacked = false,
}: {
  title: string;
  slices: Slice[];
  centerLabel: string;
  stacked?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const total = slices.reduce((t, s) => t + s.value, 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const activeSlice = active === null ? undefined : slices[active];

  return (
    <div className={cn('flex flex-col items-center gap-4', !stacked && 'sm:flex-row sm:gap-5')}>
      <div className="relative h-36 w-36 shrink-0">
        <svg
          viewBox="0 0 140 140"
          role="img"
          aria-label={title}
          className="h-full w-full -rotate-90"
        >
          <circle cx="70" cy="70" r={R} fill="none" stroke="#f1f5f9" strokeWidth="16" />
          {total > 0
            ? slices.map((s, i) => {
                const len = (s.value / total) * C;
                const dash = Math.max(0, len - (slices.length > 1 ? 2 : 0));
                const el = (
                  <circle
                    key={s.label}
                    cx="70"
                    cy="70"
                    r={R}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={active === i ? 19 : 16}
                    strokeDasharray={`${dash} ${C - dash}`}
                    strokeDashoffset={-offset}
                    className="cursor-default transition-all duration-200"
                    opacity={active === null || active === i ? 1 : 0.35}
                    onPointerEnter={() => {
                      setActive(i);
                    }}
                    onPointerLeave={() => {
                      setActive(null);
                    }}
                  />
                );
                offset += len;
                return el;
              })
            : null}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="font-display text-2xl font-extrabold tabular-nums text-ink">
              {(activeSlice ? activeSlice.value : total).toLocaleString()}
            </p>
            <p className="max-w-[5.5rem] truncate text-[11px] text-ink-muted">
              {activeSlice ? activeSlice.label : centerLabel}
            </p>
          </div>
        </div>
      </div>
      {total === 0 ? <p className="text-center text-xs text-ink-muted">No data yet</p> : null}
      <ul className="w-full min-w-0 flex-1 space-y-1 text-sm">
        {slices.map((s, i) => (
          <li
            key={s.label}
            className={cn(
              'flex items-center justify-between gap-3 rounded-lg px-2 py-1 transition-colors',
              active === i && 'bg-slate-50',
            )}
            onPointerEnter={() => {
              setActive(i);
            }}
            onPointerLeave={() => {
              setActive(null);
            }}
          >
            <span className="flex min-w-0 items-center gap-2 text-ink-soft">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: s.color }}
              />
              <span className="truncate">{s.label}</span>
            </span>
            <span className="shrink-0 tabular-nums text-ink">
              <strong>{s.value.toLocaleString()}</strong>
              <span className="ms-1.5 text-xs text-ink-muted">
                {total > 0 ? `${Math.round((s.value / total) * 100)}%` : '0%'}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <SrTable
        caption={title}
        head={['Segment', 'Count']}
        rows={slices.map((s) => [s.label, s.value])}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Horizontal bars (ranked list): rounded data-end, baseline-anchored.
// ---------------------------------------------------------------------------
export function HBars({
  title,
  items,
  color = SERIES.blue,
  empty = 'No data yet',
  formatValue = (n) => n.toLocaleString(),
}: {
  title: string;
  items: { label: string; value: number }[];
  color?: string;
  empty?: string;
  formatValue?: (n: number) => string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (items.length === 0) {
    return <p className="py-6 text-center text-sm text-ink-muted">{empty}</p>;
  }
  return (
    <ul aria-label={title} className="space-y-3">
      {items.map((item) => (
        <li key={item.label} className="group">
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-ink-soft">{item.label}</span>
            <span className="shrink-0 font-semibold tabular-nums text-ink">
              {formatValue(item.value)}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-[width] duration-700 ease-out group-hover:brightness-110"
              style={{ width: `${Math.max(2, (item.value / max) * 100)}%`, backgroundColor: color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
