import { Check } from 'lucide-react';

import { useContent } from '@/content';
import { cn } from '@/lib/cn';

interface PasswordStrengthProps {
  password: string;
}

const BAR_TONES = ['bg-red-500', 'bg-amber-500', 'bg-lime-500', 'bg-brand-600'] as const;
const TEXT_TONES = ['text-red-600', 'text-amber-600', 'text-lime-700', 'text-brand-700'] as const;

/** Live password feedback: a 4-step bar plus the rules the API enforces, ticked as they pass. */
export function PasswordStrength({ password }: PasswordStrengthProps) {
  const { auth } = useContent();
  const copy = auth.strength;

  const rules = [
    { key: 'length', label: copy.rules.length, ok: password.length >= 8 },
    { key: 'lower', label: copy.rules.lower, ok: /[a-z]/.test(password) },
    { key: 'upper', label: copy.rules.upper, ok: /[A-Z]/.test(password) },
    { key: 'number', label: copy.rules.number, ok: /\d/.test(password) },
    { key: 'special', label: copy.rules.special, ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const passed = rules.filter((rule) => rule.ok).length;
  // Weak: 0–1 rules · Fair: 2–4 rules · Good: all rules · Strong: all rules and 12+ characters.
  const level = passed <= 1 ? 0 : passed < rules.length ? 1 : password.length >= 12 ? 3 : 2;

  if (!password) return null;

  return (
    <div className="mt-2.5 animate-fade-in" aria-live="polite">
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1" aria-hidden="true">
          {[0, 1, 2, 3].map((step) => (
            <span
              key={step}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors duration-300',
                step <= level && passed > 0 ? BAR_TONES[level] : 'bg-slate-200',
              )}
            />
          ))}
        </div>
        <span className={cn('text-xs font-semibold', TEXT_TONES[level])}>
          <span className="sr-only">{copy.label}: </span>
          {copy.levels[level]}
        </span>
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
        {rules.map((rule) => (
          <li
            key={rule.key}
            className={cn(
              'flex items-center gap-1.5 text-xs transition-colors',
              rule.ok ? 'text-brand-700' : 'text-ink-muted',
            )}
          >
            <span
              className={cn(
                'grid h-3.5 w-3.5 place-items-center rounded-full transition-all duration-300',
                rule.ok
                  ? 'scale-100 bg-brand-600 text-white'
                  : 'scale-90 bg-slate-200 text-transparent',
              )}
              aria-hidden="true"
            >
              <Check className="h-2.5 w-2.5" strokeWidth={3} />
            </span>
            {rule.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
