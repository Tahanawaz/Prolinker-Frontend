import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { AuthShell } from '@/components/auth/AuthShell';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { FormAlert } from '@/components/ui/FormAlert';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useContent } from '@/content';
import { authErrorMessage } from '@/features/auth/authErrors';
import { api } from '@/lib/api';
import { translatedResolver } from '@/lib/forms';
import { passwordSchema } from '@/shared/schemas/auth';

const schema = z
  .object({ newPassword: passwordSchema, confirm: z.string() })
  .refine((d) => d.newPassword === d.confirm, { path: ['confirm'] });

/** The emailed link lands here with the session in the URL fragment. */
export default function ResetPasswordPage() {
  const { auth } = useContent();
  const copy = auth.reset;
  const [token] = useState(
    () => new URLSearchParams(window.location.hash.slice(1)).get('access_token') ?? '',
  );
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const resolver = useMemo(
    () =>
      translatedResolver(schema, {
        newPassword: auth.errors.passwordRules,
        confirm: auth.errors.passwordMismatch,
      }),
    [auth.errors],
  );
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({
    resolver,
    defaultValues: { newPassword: '', confirm: '' },
  });

  const onSubmit = async ({ newPassword }: z.infer<typeof schema>) => {
    setFormError(null);
    try {
      await api.post('/auth/reset-password', { accessToken: token, newPassword });
      // Drop the single-use session from the address bar and history.
      window.history.replaceState(null, '', window.location.pathname);
      setDone(true);
    } catch (error) {
      setFormError(authErrorMessage(error, auth.errors));
    }
  };

  if (done || !token) {
    return (
      <AuthShell title={copy.title} subtitle={done ? copy.done : copy.invalid}>
        <ButtonLink to={done ? '/login' : '/forgot-password'} className="h-12 w-full text-[15px]">
          {done ? copy.login : auth.forgot.submit}
        </ButtonLink>
      </AuthShell>
    );
  }

  const fields = [
    ['newPassword', auth.signup.password],
    ['confirm', auth.signup.confirmPassword],
  ] as const;
  return (
    <AuthShell title={copy.title} subtitle={copy.subtitle}>
      <form noValidate onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        {fields.map(([name, label]) => (
          <Field
            key={name}
            id={`rp-${name}`}
            label={label}
            error={formState.errors[name]?.message}
            required
          >
            <PasswordInput
              id={`rp-${name}`}
              autoComplete="new-password"
              showLabel={auth.showPassword}
              hideLabel={auth.hidePassword}
              {...register(name)}
            />
          </Field>
        ))}
        <Button type="submit" className="h-12 w-full text-[15px]" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? copy.submitting : copy.submit}
        </Button>
      </form>
    </AuthShell>
  );
}
