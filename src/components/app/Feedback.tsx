import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

import {
  FeedbackContext,
  type ConfirmOptions,
  type Feedback,
  type ToastTone,
} from '@/components/app/feedbackContext';
import { Modal } from '@/components/app/ui';

interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

const ICONS = { success: CircleCheck, error: CircleAlert, info: Info } as const;
const TONES: Record<ToastTone, string> = {
  success: 'text-brand-600',
  error: 'text-rose-600',
  info: 'text-sky-600',
};

/** Toasts (non-blocking) and a promise-based confirm dialog (replaces window.confirm). */
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pending, setPending] = useState<
    (ConfirmOptions & { resolve: (ok: boolean) => void }) | null
  >(null);
  const nextId = useRef(1);
  const cancelButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (pending) cancelButton.current?.focus();
  }, [pending]);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback<Feedback['toast']>(
    (message, tone = 'success') => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-3), { id, message, tone }]);
      setTimeout(
        () => {
          dismiss(id);
        },
        tone === 'error' ? 6000 : 3500,
      );
    },
    [dismiss],
  );

  const confirm = useCallback<Feedback['confirm']>(
    (options) =>
      new Promise((resolve) => {
        setPending({ ...options, resolve });
      }),
    [],
  );

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);
  const settle = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 end-4 z-[70] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2"
      >
        {toasts.map((t) => {
          const Icon = ICONS[t.tone];
          return (
            <div
              key={t.id}
              role={t.tone === 'error' ? 'alert' : 'status'}
              className="pointer-events-auto flex animate-fade-up items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-lift"
            >
              <Icon
                className={cn('mt-0.5 h-[18px] w-[18px] shrink-0', TONES[t.tone])}
                aria-hidden="true"
              />
              <p className="min-w-0 flex-1 text-sm text-ink">{t.message}</p>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => {
                  dismiss(t.id);
                }}
                className="rounded p-0.5 text-ink-muted hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
      {pending ? (
        <Modal
          title={pending.title}
          description={pending.body}
          onClose={() => {
            settle(false);
          }}
          size="sm"
          footer={
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                ref={cancelButton}
                variant="ghost"
                size="sm"
                onClick={() => {
                  settle(false);
                }}
              >
                {pending.cancelLabel ?? 'Cancel'}
              </Button>
              <Button
                size="sm"
                className={
                  pending.tone === 'danger' ? '!bg-rose-600 !shadow-none hover:!bg-rose-700' : ''
                }
                onClick={() => {
                  settle(true);
                }}
              >
                {pending.confirmLabel ?? 'Confirm'}
              </Button>
            </div>
          }
        />
      ) : null}
    </FeedbackContext.Provider>
  );
}
