import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Field';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import { PageHeader, Panel, Pill } from '@/components/app/ui';
import { useAuth } from '@/features/auth/authContext';
import { PhotoCard } from '@/features/auth/PhotoCard';
import { passwordFormSchema, profileFormSchema } from '@/features/forms/schemas';
import { api } from '@/lib/api';
import { applyServerErrors } from '@/lib/forms';
import { changeEmailSchema } from '@/shared/schemas/auth';
import { siteConfig } from '@/config/site';

type PasswordForm = z.input<typeof passwordFormSchema>;

function ProfileCard() {
  const { user, refreshUser } = useAuth();
  const { toast } = useFeedback();
  const { register, handleSubmit, setError, formState } = useForm<
    z.input<typeof profileFormSchema>,
    unknown,
    z.output<typeof profileFormSchema>
  >({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: user?.fullName ?? '',
      phone: user?.phone ?? '',
      city: user?.city ?? '',
    },
  });
  const save = useMutation({
    mutationFn: (v: z.output<typeof profileFormSchema>) => api.patch('/auth/me', v),
    onSuccess: async () => {
      await refreshUser();
      toast('Profile updated');
    },
    onError: (e) => {
      if (!applyServerErrors(e, setError, ['fullName', 'phone', 'city']))
        toast(errorText(e), 'error');
    },
  });
  return (
    <Panel title="Profile" subtitle="How you appear to others">
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          void handleSubmit((v) => {
            save.mutate(v);
          })(e);
        }}
        noValidate
      >
        <Field id="acc-name" label="Full name" error={formState.errors.fullName?.message} required>
          <Input id="acc-name" {...register('fullName')} />
        </Field>
        <Field
          id="acc-email"
          label="Email"
          hint={user?.role === 'super_admin' ? 'Change it below' : 'Email cannot be changed'}
        >
          <Input id="acc-email" value={user?.email ?? ''} disabled readOnly />
        </Field>
        <Field
          id="acc-phone"
          label="Mobile"
          error={formState.errors.phone?.message}
          hint="e.g. 03001234567"
        >
          <Input id="acc-phone" inputMode="tel" {...register('phone')} />
        </Field>
        <Field id="acc-city" label="City" error={formState.errors.city?.message}>
          <Select id="acc-city" {...register('city')}>
            <option value="">Select city</option>
            {siteConfig.cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" size="sm" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function EmailCard() {
  const { user, login } = useAuth();
  const { toast } = useFeedback();
  const { register, handleSubmit, reset, setError, formState } = useForm<
    z.input<typeof changeEmailSchema>,
    unknown,
    z.output<typeof changeEmailSchema>
  >({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: { newEmail: '', currentPassword: '' },
  });
  const change = useMutation({
    mutationFn: (v: z.output<typeof changeEmailSchema>) => api.patch('/auth/email', v),
    onSuccess: async (_d, v) => {
      reset();
      await login(v.newEmail, v.currentPassword);
      toast('Email changed. Use it the next time you sign in.');
    },
    onError: (e) => {
      if (!applyServerErrors(e, setError, ['newEmail', 'currentPassword'])) {
        toast(errorText(e), 'error');
      }
    },
  });
  return (
    <Panel title="Sign-in email" subtitle={`Currently ${user?.email ?? ''}`}>
      <form
        className="grid max-w-md gap-4"
        noValidate
        onSubmit={(e) => {
          void handleSubmit((v) => {
            change.mutate(v);
          })(e);
        }}
      >
        <Field id="em-new" label="New email" error={formState.errors.newEmail?.message} required>
          <Input id="em-new" type="email" autoComplete="email" {...register('newEmail')} />
        </Field>
        <Field
          id="em-pass"
          label="Current password"
          hint="Check the new address carefully: no confirmation email is sent."
          error={formState.errors.currentPassword?.message}
          required
        >
          <Input
            id="em-pass"
            type="password"
            autoComplete="current-password"
            {...register('currentPassword')}
          />
        </Field>
        <div>
          <Button type="submit" size="sm" variant="outline" disabled={change.isPending}>
            {change.isPending ? 'Changing…' : 'Change email'}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function PasswordCard() {
  const { user, login } = useAuth();
  const { toast } = useFeedback();
  const { register, handleSubmit, reset, setError, formState } = useForm<PasswordForm>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirm: '' },
  });
  const change = useMutation({
    mutationFn: (v: PasswordForm) =>
      api.patch('/auth/password', {
        currentPassword: v.currentPassword,
        newPassword: v.newPassword,
      }),
    onSuccess: async (_d, v) => {
      reset();
      if (user?.email) await login(user.email, v.newPassword);
      toast('Password changed');
    },
    onError: (e) => {
      if (!applyServerErrors(e, setError, ['currentPassword', 'newPassword'])) {
        toast(errorText(e), 'error');
      }
    },
  });
  return (
    <Panel
      title="Password"
      subtitle="At least 8 characters with upper and lower case, a number and a symbol"
    >
      <form
        className="grid max-w-md gap-4"
        onSubmit={(e) => {
          void handleSubmit((v) => {
            change.mutate(v);
          })(e);
        }}
        noValidate
      >
        <Field
          id="pw-cur"
          label="Current password"
          error={formState.errors.currentPassword?.message}
          required
        >
          <Input
            id="pw-cur"
            type="password"
            autoComplete="current-password"
            {...register('currentPassword')}
          />
        </Field>
        <Field
          id="pw-new"
          label="New password"
          error={formState.errors.newPassword?.message}
          required
        >
          <Input
            id="pw-new"
            type="password"
            autoComplete="new-password"
            {...register('newPassword')}
          />
        </Field>
        <Field
          id="pw-conf"
          label="Confirm new password"
          error={formState.errors.confirm?.message}
          required
        >
          <Input
            id="pw-conf"
            type="password"
            autoComplete="new-password"
            {...register('confirm')}
          />
        </Field>
        <div>
          <Button type="submit" size="sm" variant="outline" disabled={change.isPending}>
            {change.isPending ? 'Updating…' : 'Update password'}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

export default function AccountPage() {
  const { user } = useAuth();
  return (
    <>
      <PageHeader
        title="Account"
        subtitle="Manage your details and security"
        actions={user ? <Pill tone="green">{user.role}</Pill> : null}
      />
      <div className="grid gap-4">
        <PhotoCard />
        <ProfileCard />
        {user?.role === 'super_admin' ? <EmailCard /> : null}
        <PasswordCard />
      </div>
    </>
  );
}
