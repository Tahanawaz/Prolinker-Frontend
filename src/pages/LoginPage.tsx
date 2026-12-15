import { ArrowRight, Mail } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { z } from 'zod';

import { AuthShell } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { FormAlert } from '@/components/ui/FormAlert';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useContent } from '@/content';
import { safeRedirectPath, useAuth } from '@/features/auth/authContext';
import { authErrorMessage } from '@/features/auth/authErrors';
import { GuestOnly } from '@/features/auth/RouteGuards';
import { translatedResolver } from '@/lib/forms';
import { loginSchema, type LoginInput } from '@/shared/schemas/auth';

function LoginForm() {
  const { auth } = useContent();
  const copy = auth.login;
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);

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
      const user = await login(values.email, values.password);
      const home = user.role === 'admin' || user.role === 'super_admin' ? '/admin' : '/dashboard';
      void navigate(safeRedirectPath(params.get('next'), home), { replace: true });
    } catch (error) {
      setFormError(authErrorMessage(error, auth.errors));
    }
  };

  return (
    <AuthShell mode="login" title={copy.title} subtitle={copy.subtitle}>
      <form noValidate onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
        {params.get('confirmed') ? (
          <FormAlert tone="success">{copy.confirmedNotice}</FormAlert>
        ) : null}
        {formError ? <FormAlert>{formError}</FormAlert> : null}

        <Field id="login-email" label={copy.email} error={errors.email?.message} required>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            dir="ltr"
            icon={Mail}
            placeholder="you@example.com"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            {...register('email')}
          />
        </Field>

        <div>
          <Field
            id="login-password"
            label={copy.password}
            error={errors.password?.message}
            required
          >
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              showLabel={auth.showPassword}
              hideLabel={auth.hidePassword}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
              {...register('password')}
            />
          </Field>
          <div className="mt-2 text-end">
            <Link
              to="/forgot-password"
              className="inline-flex min-h-11 items-center text-[13px] font-medium text-brand-700 hover:text-brand-900 hover:underline"
            >
              {copy.forgot}
            </Link>
          </div>
        </div>

        <Button type="submit" className="h-12 w-full text-[15px]" disabled={isSubmitting}>
          {isSubmitting ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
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

export default function LoginPage() {
  return (
    <GuestOnly>
      <LoginForm />
    </GuestOnly>
  );
}
