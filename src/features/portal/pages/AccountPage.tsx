import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Field';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import { PageHeader, Panel, Pill } from '@/components/app/ui';
import { useAuth } from '@/features/auth/authContext';
import { PhotoCard } from '@/features/auth/PhotoCard';
import { api } from '@/lib/api';
import { siteConfig } from '@/config/site';

interface ProfileForm {
  fullName: string;
  phone: string;
  city: string;
}
interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirm: string;
}

const PK_PHONE = /^(\+92|0)3\d{9}$/;

function ProfileCard() {
  const { user, refreshUser } = useAuth();
  const { toast } = useFeedback();
  const { register, handleSubmit, formState } = useForm<ProfileForm>({
    defaultValues: {
      fullName: user?.fullName ?? '',
      phone: user?.phone ?? '',
      city: user?.city ?? '',
    },
  });
  const save = useMutation({
    mutationFn: (v: ProfileForm) =>
      api.patch('/auth/me', {
        fullName: v.fullName.trim(),
        phone: v.phone.trim() || null,
        city: v.city || null,
      }),
    onSuccess: async () => {
      await refreshUser();
      toast('Profile updated');
    },
    onError: (e) => {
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
          <Input
            id="acc-name"
            {...register('fullName', {
              required: 'Enter your name',
              minLength: { value: 2, message: 'Too short' },
            })}
          />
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
          <Input
            id="acc-phone"
            inputMode="tel"
            {...register('phone', {
              validate: (v) =>
                v.trim() === '' ||
                PK_PHONE.test(v.trim()) ||
                'Enter a valid Pakistani mobile number',
            })}
          />
        </Field>
        <Field id="acc-city" label="City">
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
  const { register, handleSubmit, reset, formState } = useForm<{
    newEmail: string;
    currentPassword: string;
  }>();
  const change = useMutation({
    mutationFn: (v: { newEmail: string; currentPassword: string }) =>
      api.patch('/auth/email', {
        newEmail: v.newEmail.trim().toLowerCase(),
        currentPassword: v.currentPassword,
      }),
    onSuccess: async (_d, v) => {
      reset();
      await login(v.newEmail.trim().toLowerCase(), v.currentPassword);
      toast('Email changed. Use it the next time you sign in.');
    },
    onError: (e) => {
      toast(errorText(e), 'error');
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
          <Input
            id="em-new"
            type="email"
            autoComplete="email"
            {...register('newEmail', {
              required: 'Required',
              pattern: { value: /^[^@ ]+@[^@ ]+[.][^@ ]+$/, message: 'Enter a valid email' },
            })}
          />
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
            {...register('currentPassword', { required: 'Required' })}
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
  const { register, handleSubmit, reset, getValues, formState } = useForm<PasswordForm>();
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
      toast(errorText(e), 'error');
    },
  });
  return (
    <Panel
      title="Password"
      subtitle="Use at least 8 characters with upper, lower case and a number"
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
            {...register('currentPassword', { required: 'Required' })}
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
            {...register('newPassword', {
              required: 'Required',
              validate: (v) =>
                (v.length >= 8 &&
                  v.length <= 72 &&
                  /[a-z]/.test(v) &&
                  /[A-Z]/.test(v) &&
                  /\d/.test(v)) ||
                '8+ chars with upper, lower case and a number',
            })}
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
            {...register('confirm', {
              validate: (v) => v === getValues('newPassword') || 'Passwords do not match',
            })}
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
