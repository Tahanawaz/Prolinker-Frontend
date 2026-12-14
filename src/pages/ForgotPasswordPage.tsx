import { ArrowLeft, Mail, MailCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import type { z } from 'zod';

import { AuthShell } from '@/components/auth/AuthShell';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { FormAlert } from '@/components/ui/FormAlert';
import { useContent } from '@/content';
import { authErrorMessage } from '@/features/auth/authErrors';
import { GuestOnly } from '@/features/auth/RouteGuards';
import { api } from '@/lib/api';
import { translatedResolver } from '@/lib/forms';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@/shared/schemas/auth';

function ForgotPasswordForm() {
  const { auth } = useContent();
  const copy = auth.forgot;
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const resolver = useMemo(
    () => translatedResolver(forgotPasswordSchema, { email: auth.errors.email }),
    [auth.errors.email],
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof forgotPasswordSchema>, unknown, ForgotPasswordInput>({
    resolver,
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setFormError(null);
    try {
      await api.post('/auth/forgot-password', values);
      setSent(true);
    } catch (error) {
      setFormError(authErrorMessage(error, auth.errors));
    }
  };

  if (sent) {
    return (
      <AuthShell title={copy.sentTitle} subtitle={copy.sentBody}>
        <div className="text-center">
          <span className="mx-auto grid h-14 w-14 animate-pop-in place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
            <MailCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <ButtonLink to="/login" className="mt-7 h-12 w-full text-[15px]">
            {copy.backToLogin}
          </ButtonLink>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={copy.title}
      subtitle={copy.subtitle}
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-accent-300 hover:text-accent-200"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          {copy.backToLogin}
        </Link>
      }
    >
      <form noValidate onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <Field id="fp-email" label={copy.email} error={errors.email?.message} required>
          <Input
            id="fp-email"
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
        <Button type="submit" className="h-12 w-full text-[15px]" disabled={isSubmitting}>
          {isSubmitting ? copy.submitting : copy.submit}
        </Button>
      </form>
    </AuthShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <GuestOnly>
      <ForgotPasswordForm />
    </GuestOnly>
  );
}
