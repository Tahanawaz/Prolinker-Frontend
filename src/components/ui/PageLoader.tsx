interface PageLoaderProps {
  label?: string;
}

/** Full-height centered spinner for route-level loading states. */
export function PageLoader({ label = 'Loading…' }: PageLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[70vh] flex-col items-center justify-center gap-4 bg-slate-50 pt-20"
    >
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-700" />
      <span className="text-sm text-ink-muted">{label}</span>
    </div>
  );
}
