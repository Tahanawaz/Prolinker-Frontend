import { CircleAlert, CircleCheck } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface FormAlertProps {
  tone?: 'error' | 'success';
  children: ReactNode;
  className?: string;
}

/** Announced message box for form-level errors and confirmations. */
export function FormAlert({ tone = 'error', children, className }: FormAlertProps) {
  const Icon = tone === 'error' ? CircleAlert : CircleCheck;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex animate-fade-in items-start gap-3 rounded-2xl px-4 py-3 text-sm ring-1 ring-inset',
        tone === 'error'
          ? 'bg-red-50 text-red-700 ring-red-200'
          : 'bg-brand-50 text-brand-800 ring-brand-200',
        className,
      )}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
