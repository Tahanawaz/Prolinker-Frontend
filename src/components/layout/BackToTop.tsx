import { ArrowUp } from 'lucide-react';

import { useScrolled } from '@/hooks/useScrolled';
import { cn } from '@/lib/cn';

/** Floating "back to top" button that pops in after scrolling down a screen or so. */
export function BackToTop() {
  const visible = useScrolled(700);

  return (
    <button
      type="button"
      aria-label="Back to top"
      tabIndex={visible ? 0 : -1}
      onClick={() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      className={cn(
        'fixed bottom-5 end-5 z-40 grid h-12 w-12 place-items-center rounded-full bg-brand-700 text-white shadow-lift ring-4 ring-white/70 transition-all duration-300 hover:-translate-y-1 hover:bg-brand-800 sm:bottom-8 sm:end-8',
        visible
          ? 'pointer-events-auto scale-100 opacity-100'
          : 'pointer-events-none invisible scale-75 opacity-0',
      )}
    >
      <ArrowUp className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
