import type { LucideIcon } from 'lucide-react';
import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

import { cn } from '@/lib/cn';

/**
 * Text stays 16px on every screen: smaller inputs make iOS Safari zoom in on focus.
 * Soft resting state, crisp white + brand ring when focused.
 */
const control =
  'block w-full rounded-xl border-slate-200 bg-slate-50/70 text-base text-ink transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-500/15 disabled:bg-slate-100 aria-[invalid=true]:border-red-400 aria-[invalid=true]:bg-red-50/40 aria-[invalid=true]:focus:ring-red-500/15';

interface FieldProps {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

/** Label + control + hint/error wiring with proper aria attributes. */
export function Field({ id, label, error, hint, required, children, className }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-ink-soft">
        {label}
        {required ? (
          <span className="text-red-500" aria-hidden="true">
            {' '}
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 animate-fade-in text-[13px] text-red-600"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Leading icon for inputs/selects; purely decorative. */
function LeadingIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <Icon
      aria-hidden="true"
      className="pointer-events-none absolute start-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400 transition-colors peer-focus:text-brand-600"
    />
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { icon?: LucideIcon };

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, icon, ...props },
  ref,
) {
  const input = (
    <input
      ref={ref}
      className={cn(control, 'peer h-12', icon ? 'pe-4 ps-11' : 'px-4', className)}
      {...props}
    />
  );
  if (!icon) return input;
  return (
    <div className="relative">
      {input}
      <LeadingIcon icon={icon} />
    </div>
  );
});

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { icon?: LucideIcon };

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, icon, ...props },
  ref,
) {
  const select = (
    <select
      ref={ref}
      className={cn(control, 'peer h-12 pe-10', icon ? 'ps-11' : 'ps-4', className)}
      {...props}
    />
  );
  if (!icon) return select;
  return (
    <div className="relative">
      {select}
      <LeadingIcon icon={icon} />
    </div>
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(control, 'min-h-36 px-4 py-3', className)} {...props} />;
});
