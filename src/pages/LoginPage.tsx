import { ArrowRight, Mail } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { FormAlert } from '@/components/ui/FormAlert';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useContent } from '@/content';
import { safeRedirectPath, useAuth } from '@/features/auth/authContext';
import { authErrorMessage } from '@/features/auth/authErrors';
import { translatedResolver } from '@/lib/forms';
import { loginSchema, type LoginInput } from '@/shared/schemas/auth';

export default function LoginPage() {
  const { auth } = useContent();
  const copy = auth.login;
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(false);

  const resolver = useMemo(
    () =>
      translatedResolver(loginSchema, {
        email: auth.errors.email,
        password: auth.errors.passwordRequired,
      }),
    [auth.errors],
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof loginSchema>, unknown, LoginInput>({
    resolver,
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginInput) => {
    setFormError(null);
    try {
      const user = await login(values.email, values.password, rememberMe);
      const home = user.role === 'admin' || user.role === 'super_admin' ? '/admin' : '/dashboard';
      void navigate(safeRedirectPath(params.get('next'), home), { replace: true });
    } catch (error) {
      setFormError(authErrorMessage(error, auth.errors));
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => void handleSubmit(onSubmit)(e)}
      className="space-y-2.5 [@media(max-height:35rem)]:space-y-1.5"
    >
      {params.get('confirmed') ? (
        <FormAlert tone="success">{copy.confirmedNotice}</FormAlert>
      ) : null}
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <div className="grid gap-2.5 [@media(max-height:35rem)]:gap-1.5 sm:[@media(max-height:35rem)]:grid-cols-2 sm:[@media(max-height:35rem)]:gap-2.5 [@media(max-height:35rem)]:[&_label]:leading-normal">
        <Field id="login-email" label={copy.email} error={errors.email?.message} required>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            dir="ltr"
            icon={Mail}
            className="h-11"
            placeholder="you@example.com"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            {...register('email')}
          />
        </Field>

        <Field id="login-password" label={copy.password} error={errors.password?.message} required>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            showLabel={auth.showPassword}
            hideLabel={auth.hidePassword}
            className="h-11"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
            {...register('password')}
          />
        </Field>
      </div>

      <div className="grid items-center gap-2.5 [@media(max-height:35rem)]:gap-1.5 sm:[@media(max-height:35rem)]:grid-cols-[1fr_auto]">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-[13px] text-ink-soft">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => {
                setRememberMe(event.target.checked);
              }}
              className="h-[18px] w-[18px] shrink-0 rounded-md border-slate-300 text-brand-700 focus:ring-brand-500"
            />
            {copy.rememberMe}
          </label>
          <Link
            to="/forgot-password"
            className="inline-flex min-h-11 items-center text-[13px] font-medium text-brand-700 hover:text-brand-900 hover:underline"
          >
            {copy.forgot}
          </Link>
        </div>
        <Button type="submit" className="h-11 w-full text-[15px]" disabled={isSubmitting}>
          {isSubmitting ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : null}
          {isSubmitting ? copy.submitting : copy.submit}
          {isSubmitting ? null : (
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          )}
        </Button>
      </div>
    </form>
  );
}
