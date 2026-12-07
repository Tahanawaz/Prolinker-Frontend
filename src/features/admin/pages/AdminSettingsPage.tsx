import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import { useFeedback } from '@/components/app/feedbackContext';

import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { FormAlert } from '@/components/ui/FormAlert';
import { errorText, fmtDate } from '@/components/app/hooks';
import type { PlatformSettings } from '@/features/admin/types';
import { PageHeader, Panel, Skeleton } from '@/components/app/ui';
import { useAuth } from '@/features/auth/authContext';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';

const pct = (rate: number) => (rate * 100).toFixed(2).replace(/.?0+$/, '');

export default function AdminSettingsPage() {
  const settings = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: () => api.get<PlatformSettings>('/admin/settings'),
  });
  return (
    <>
      <PageHeader
        title="Platform settings"
        subtitle="Commission and emergency-fund rates applied to new payments."
      />
      <Panel className="max-w-xl">
        {settings.isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : settings.isError ? (
          <FormAlert>{errorText(settings.error)}</FormAlert>
        ) : (
          <SettingsForm settings={settings.data} />
        )}
      </Panel>
    </>
  );
}

function SettingsForm({ settings }: { settings: PlatformSettings }) {
  const isSuper = useAuth().user?.role === 'super_admin';
  const queryClient = useQueryClient();
  const [commission, setCommission] = useState(pct(settings.commissionRate));
  const [fund, setFund] = useState(pct(settings.emergencyFundRate));
  const { toast } = useFeedback();
  const save = useMutation({
    mutationFn: () =>
      api.patch('/admin/settings', {
        commissionRate: Number(commission) / 100,
        emergencyFundRate: Number(fund) / 100,
      }),
    onSuccess: () => {
      toast('Settings saved');
      void queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      {save.isError ? <FormAlert>{errorText(save.error)}</FormAlert> : null}
      <Field
        id="set-comm"
        label="Platform commission (%)"
        hint="Share of each paid booking kept by ProLinker (0–50%)."
      >
        <Input
          id="set-comm"
          type="number"
          step="0.01"
          min={0}
          max={50}
          dir="ltr"
          value={commission}
          disabled={!isSuper}
          onChange={(e) => {
            setCommission(e.target.value);
          }}
        />
      </Field>
      <Field
        id="set-fund"
        label="Emergency fund share (% of commission)"
        hint="Portion of the commission set aside for the emergency fund (0–100%)."
      >
        <Input
          id="set-fund"
          type="number"
          step="0.01"
          min={0}
          max={100}
          dir="ltr"
          value={fund}
          disabled={!isSuper}
          onChange={(e) => {
            setFund(e.target.value);
          }}
        />
      </Field>
      <RatePreview commission={Number(commission) / 100} fund={Number(fund) / 100} />
      <p className="text-xs text-ink-muted">Last updated {fmtDate(settings.updatedAt)}.</p>
      {isSuper ? (
        <Button size="sm" type="submit" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save settings'}
        </Button>
      ) : (
        <p className="text-sm text-ink-muted">Only a super admin can change these values.</p>
      )}
    </form>
  );
}

function RatePreview({ commission, fund }: { commission: number; fund: number }) {
  const job = 1000;
  const fee = job * commission;
  const rows = [
    ['Worker receives', job - fee],
    ['ProLinker keeps', fee - fee * fund],
    ['Goes to emergency fund', fee * fund],
  ] as const;
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-xs font-semibold text-ink">On a {formatPKR(job)} job</p>
      <dl className="mt-2 space-y-1">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between text-[13px]">
            <dt className="text-ink-muted">{label}</dt>
            <dd className="font-semibold tabular-nums text-ink">{formatPKR(value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
