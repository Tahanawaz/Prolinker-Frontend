import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  HardHat,
  House,
  Mail,
  MailCheck,
  MapPin,
  Phone,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';

import { AuthShell } from '@/components/auth/AuthShell';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Field';
import { FormAlert } from '@/components/ui/FormAlert';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { siteConfig } from '@/config/site';
import { useContent } from '@/content';
import { useAuth } from '@/features/auth/authContext';
import { authErrorMessage } from '@/features/auth/authErrors';
import { GuestOnly } from '@/features/auth/RouteGuards';
import { ApiClientError } from '@/lib/api';
import { cn } from '@/lib/cn';

type Role = 'customer' | 'worker';

function SignupForm() {
  const { auth } = useContent();
  const copy = auth.signup;
  const e = auth.errors;
  const { register: signUp, verifyEmail, resendCode } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Same rules as the API (backend/shared), so users see problems before submitting.
  const schema = useMemo(
    () =>
      z
        .object({
          role: z.enum(['customer', 'worker']),
          fullName: z.string().trim().min(2, e.name).max(120, e.name),
          email: z.string().trim().toLowerCase().pipe(z.email(e.email)),
          phone: z
            .string()
            .trim()
            .refine((v) => v === '' || /^(\+92|0)3\d{2}\s?\d{7}$/.test(v), e.phone),
          city: z.string().min(1, e.city),
          password: z
            .string()
            .min(8, e.passwordRules)
            .max(72, e.passwordRules)
            .regex(/[a-z]/, e.passwordRules)
            .regex(/[A-Z]/, e.passwordRules)
            .regex(/\d/, e.passwordRules),
          confirmPassword: z.string(),
          acceptTerms: z.boolean().refine((v) => v, e.terms),
        })
        .refine((d) => d.password === d.confirmPassword, {
          path: ['confirmPassword'],
          error: e.passwordMismatch,
        }),
    [e],
  );
  type SignupForm = z.infer<typeof schema>;

  const initialRole: Role = params.get('role') === 'worker' ? 'worker' : 'customer';
  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      role: initialRole,
      fullName: '',
      email: '',
      phone: '',
      city: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });
  const role = useWatch({ control, name: 'role' });
  const password = useWatch({ control, name: 'password' });

  const onSubmit = async (values: SignupForm) => {
    setFormError(null);
    try {
      const result = await signUp({
        role: values.role,
        fullName: values.fullName,
        email: values.email,
        city: values.city,
        password: values.password,
        ...(values.phone ? { phone: values.phone.replace(/\s/g, '') } : {}),
      });
      if (result.requiresEmailConfirmation) {
        setSentTo(result.email);
      } else {
        void navigate('/dashboard', { replace: true });
      }
    } catch (error) {
      // Surface server-side field errors next to the right input.
      if (error instanceof ApiClientError && error.details) {
        for (const key of Object.keys(error.details)) {
          const field = key.replace(/^body\./, '');
          if (field === 'email') setError('email', { message: e.email });
          if (field === 'phone') setError('phone', { message: e.phone });
          if (field === 'password') setError('password', { message: e.passwordRules });
        }
      }
      setFormError(authErrorMessage(error, e));
    }
  };

  const onVerify = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!sentTo) return;
    setFormError(null);
    setNotice(null);
    if (!/^d{6,10}$/.test(code)) {
      setFormError(copy.codeInvalid);
      return;
    }
    setVerifying(true);
    try {
      await verifyEmail(sentTo, code);
      void navigate('/dashboard', { replace: true });
    } catch (error) {
      setFormError(authErrorMessage(error, e));
    } finally {
      setVerifying(false);
    }
  };

  const onResend = async () => {
    if (!sentTo) return;
    setFormError(null);
    setNotice(null);
    try {
      await resendCode(sentTo);
      setNotice(copy.resent);
    } catch (error) {
      setFormError(authErrorMessage(error, e));
    }
  };

  if (sentTo) {
    return (
      <AuthShell title={copy.checkEmailTitle}>
        <div className="text-center">
          <span className="mx-auto grid h-14 w-14 animate-pop-in place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
            <MailCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-5 text-[15px] leading-relaxed text-ink-soft">
            {copy.checkEmailBody.replace('{email}', sentTo)}
          </p>
          <form
            noValidate
            onSubmit={(ev) => void onVerify(ev)}
            className="mt-6 space-y-4 text-start"
          >
            {formError ? <FormAlert>{formError}</FormAlert> : null}
            {notice ? (
              <p role="status" className="text-center text-[13px] text-brand-700">
                {notice}
              </p>
            ) : null}
            <Field id="su-code" label={copy.codeLabel} required>
              <Input
                id="su-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={10}
                dir="ltr"
                placeholder="123456"
                value={code}
                onChange={(ev) => {
                  setCode(ev.target.value.replace(/D/g, ''));
                }}
                className="text-center text-xl tracking-[0.4em]"
              />
            </Field>
            <Button
              type="submit"
              variant="accent"
              className="h-12 w-full text-[15px]"
              disabled={verifying}
            >
              {verifying ? copy.verifying : copy.verify}
            </Button>
            <button
              type="button"
              onClick={() => void onResend()}
              className="block w-full text-center text-[13px] font-medium text-brand-700 hover:underline"
            >
              {copy.resend}
            </button>
          </form>
          <ButtonLink to="/login" variant="ghost" className="mt-4 h-11 w-full text-[14px]">
            {copy.backToLogin}
          </ButtonLink>
        </div>
      </AuthShell>
    );
  }

  const roles: { value: Role; title: string; body: string; Icon: LucideIcon }[] = [
    { value: 'customer', ...copy.customer, Icon: House },
    { value: 'worker', ...copy.worker, Icon: HardHat },
  ];

  return (
    <AuthShell mode="signup" title={copy.title} subtitle={copy.subtitle}>
      <form noValidate onSubmit={(ev) => void handleSubmit(onSubmit)(ev)} className="space-y-4">
        {formError ? <FormAlert>{formError}</FormAlert> : null}

        {/* Role picker: compact cards, icon beside text */}
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium text-ink-soft">{copy.roleLabel}</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {roles.map(({ value, title, body, Icon }) => {
              const active = role === value;
              return (
                <label
                  key={value}
                  className={cn(
                    'relative flex cursor-pointer items-center gap-2.5 rounded-2xl border p-3 transition-all duration-200 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-500/20',
                    active
                      ? 'border-brand-600 bg-brand-50/70 ring-1 ring-brand-600'
                      : 'border-slate-200 hover:border-brand-300 hover:bg-slate-50',
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    value={value}
                    checked={active}
                    onChange={() => {
                      setValue('role', value);
                    }}
                    className="sr-only"
                  />
                  <span
                    className={cn(
                      'grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-all duration-300',
                      active ? 'scale-105 bg-brand-700 text-white' : 'bg-slate-100 text-ink-muted',
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-tight text-ink">
                      {title}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-ink-muted">
                      {body}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <Field id="su-name" label={copy.fullName} error={errors.fullName?.message} required>
          <Input
            id="su-name"
            autoComplete="name"
            icon={UserRound}
            aria-invalid={errors.fullName ? true : undefined}
            {...register('fullName')}
          />
        </Field>

        <Field id="su-email" label={copy.email} error={errors.email?.message} required>
          <Input
            id="su-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            dir="ltr"
            icon={Mail}
            placeholder="you@example.com"
            aria-invalid={errors.email ? true : undefined}
            {...register('email')}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="su-phone" label={copy.phone} error={errors.phone?.message}>
            <Input
              id="su-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              icon={Phone}
              placeholder={copy.phoneHint.replace(/^\D*/, '')}
              aria-invalid={errors.phone ? true : undefined}
              {...register('phone')}
            />
          </Field>
          <Field id="su-city" label={copy.city} error={errors.city?.message} required>
            <Select
              id="su-city"
              icon={MapPin}
              aria-invalid={errors.city ? true : undefined}
              {...register('city')}
            >
              <option value="">{copy.cityPlaceholder}</option>
              {siteConfig.cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field id="su-password" label={copy.password} error={errors.password?.message} required>
          <PasswordInput
            id="su-password"
            autoComplete="new-password"
            showLabel={auth.showPassword}
            hideLabel={auth.hidePassword}
            aria-invalid={errors.password ? true : undefined}
            {...register('password')}
          />
          <PasswordStrength password={password} />
        </Field>

        <Field
          id="su-confirm"
          label={copy.confirmPassword}
          error={errors.confirmPassword?.message}
          required
        >
          <PasswordInput
            id="su-confirm"
            autoComplete="new-password"
            showLabel={auth.showPassword}
            hideLabel={auth.hidePassword}
            aria-invalid={errors.confirmPassword ? true : undefined}
            {...register('confirmPassword')}
          />
        </Field>

        <div className="pt-1">
          <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-relaxed text-ink-soft">
            <input
              type="checkbox"
              className="mt-0.5 h-[18px] w-[18px] shrink-0 rounded-md border-slate-300 text-brand-700 transition focus:ring-brand-500"
              {...register('acceptTerms')}
            />
            <span>
              {copy.termsPrefix}{' '}
              <Link
                to="/terms"
                target="_blank"
                className="font-medium text-brand-700 hover:underline"
              >
                {copy.termsLink}
              </Link>{' '}
              {copy.and}{' '}
              <Link
                to="/privacy"
                target="_blank"
                className="font-medium text-brand-700 hover:underline"
              >
                {copy.privacyLink}
              </Link>
            </span>
          </label>
          {errors.acceptTerms ? (
            <p role="alert" className="mt-1.5 animate-fade-in text-[13px] text-red-600">
              {errors.acceptTerms.message}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          variant="accent"
          className="h-12 w-full text-[15px]"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-950/30 border-t-brand-950" />
          ) : null}
          {isSubmitting ? copy.submitting : copy.submit}
          {isSubmitting ? null : (
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          )}
        </Button>
      </form>
    </AuthShell>
  );
}

export default function SignupPage() {
  return (
    <GuestOnly>
      <SignupForm />
    </GuestOnly>
  );
}
