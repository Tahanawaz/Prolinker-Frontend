import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, Percent, Wallet } from 'lucide-react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { useFeedback } from '@/components/app/feedbackContext';
import { errorText, fmtDate } from '@/components/app/hooks';
import { Kpi, PageHeader, Panel, Pill, Skeleton } from '@/components/app/ui';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { fundFormSchema } from '@/features/forms/schemas';
import { ReviewList } from '@/features/portal/ReviewList';
import { useAuth } from '@/features/auth/authContext';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import type { Earnings, WorkerBonuses, WorkerFund } from '@/types/finance';

const TONE = { pending: 'amber', approved: 'blue', paid: 'green', rejected: 'red' } as const;

function Bonuses() {
  const bonuses = useQuery({
    queryKey: ['worker', 'bonuses'],
    queryFn: () => api.get<WorkerBonuses>('/worker/bonuses'),
  });
  return (
    <Panel title="Bonus progress">
      {bonuses.isPending ? (
        <Skeleton className="h-24" />
      ) : bonuses.isError ? (
        <p className="text-[13px] text-ink-muted">{errorText(bonuses.error)}</p>
      ) : (
        <div className="grid gap-4">
          {bonuses.data.progress.length === 0 ? (
            <p className="text-[13px] text-ink-muted">No bonus rules are active right now.</p>
          ) : null}
          {bonuses.data.progress.map((r) => (
            <div key={r.id}>
              <div className="flex justify-between gap-3 text-[13px]">
                <span className="font-semibold text-ink">{r.name}</span>
                <span className="text-ink-muted">{formatPKR(r.bonusAmount)}</span>
              </div>
              <progress
                className="mt-1 h-2 w-full accent-brand-600"
                max={r.minJobs}
                value={Math.min(r.jobsDone, r.minJobs)}
                aria-label={`${r.name} progress`}
              />
              <p className="text-xs text-ink-muted">
                {r.jobsDone} of {r.minJobs} jobs this {r.period === 'monthly' ? 'month' : 'year'}
                {r.minRating > 0 ? ` · rating ${r.minRating}+ (yours ${r.rating.toFixed(1)})` : ''}
              </p>
            </div>
          ))}
          {bonuses.data.awarded.items.map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-2 text-[13px]">
              <span>
                {formatPKR(b.amount)} · {fmtDate(b.periodStart)}
              </span>
              <Pill tone={TONE[b.status]}>{b.status}</Pill>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

function EmergencyFund() {
  const { toast } = useFeedback();
  const queryClient = useQueryClient();
  const fund = useQuery({
    queryKey: ['worker', 'fund'],
    queryFn: () => api.get<WorkerFund>('/worker/emergency-fund'),
  });
  const { register, handleSubmit, reset, setError, formState } = useForm<
    z.input<typeof fundFormSchema>,
    unknown,
    z.output<typeof fundFormSchema>
  >({ resolver: zodResolver(fundFormSchema), defaultValues: { amount: '', reason: '' } });
  const send = useMutation({
    mutationFn: (body: z.output<typeof fundFormSchema>) => api.post('/worker/emergency-fund', body),
    onSuccess: async () => {
      reset();
      await queryClient.invalidateQueries({ queryKey: ['worker', 'fund'] });
      toast('Request sent');
    },
    onError: (e) => {
      if (!applyServerErrors(e, setError, ['amount', 'reason'])) toast(errorText(e), 'error');
    },
  });

  if (fund.isPending) return <Skeleton className="h-40" />;
  if (fund.isError) {
    return (
      <Panel title="Emergency fund">
        <p className="text-[13px] text-ink-muted">{errorText(fund.error)}</p>
      </Panel>
    );
  }
  const { eligibility, requests } = fund.data;
  const waiting = requests.items.some((r) => r.status === 'pending');
  return (
    <Panel title="Emergency fund" subtitle="Help in a genuine emergency">
      {!eligibility.eligible ? (
        <p className="text-[13px] text-ink-muted">
          You can apply once your profile is verified and you have {eligibility.requiredJobs}{' '}
          completed jobs (you have {eligibility.completedJobs}).
        </p>
      ) : waiting ? (
        <p className="text-[13px] text-ink-muted">Your request is waiting for review.</p>
      ) : (
        <form
          noValidate
          className="grid gap-4"
          onSubmit={(e) => {
            void handleSubmit((v) => {
              send.mutate(v);
            })(e);
          }}
        >
          <Field
            id="ef-amount"
            label="Amount (PKR)"
            error={formState.errors.amount?.message}
            required
          >
            <Input id="ef-amount" inputMode="decimal" {...register('amount')} />
          </Field>
          <Field
            id="ef-reason"
            label="Why do you need it?"
            error={formState.errors.reason?.message}
            required
          >
            <Textarea id="ef-reason" rows={3} {...register('reason')} />
          </Field>
          <Button type="submit" size="sm" disabled={send.isPending}>
            {send.isPending ? 'Sending…' : 'Submit request'}
          </Button>
        </form>
      )}
      <ul className="mt-4 divide-y divide-slate-100">
        {requests.items.map((r) => (
          <li key={r.id} className="flex items-start justify-between gap-3 py-2 text-[13px]">
            <span>
              {formatPKR(r.amount)} · {fmtDate(r.createdAt)}
              {r.adminNote ? <span className="block text-ink-muted">{r.adminNote}</span> : null}
            </span>
            <Pill tone={TONE[r.status]}>{r.status}</Pill>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export default function EarningsPage() {
  const { user } = useAuth();
  const earnings = useQuery({
    queryKey: ['worker', 'earnings'],
    queryFn: () => api.get<Earnings>('/worker/earnings'),
  });
  const all = earnings.data?.allTime;
  const month = earnings.data?.thisMonth;
  return (
    <>
      <PageHeader title="Earnings" subtitle="Confirmed payments, commission and bonuses" />
      {earnings.isError ? (
        <Panel className="mb-4">
          <p className="text-[13px] text-ink-muted">{errorText(earnings.error)}</p>
        </Panel>
      ) : (
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Kpi
            label="Gross"
            icon={Banknote}
            loading={earnings.isPending}
            value={formatPKR(all?.gross ?? 0)}
            hint={`This month ${formatPKR(month?.gross ?? 0)} · ${all?.jobs ?? 0} paid jobs`}
          />
          <Kpi
            label="Commission deducted"
            icon={Percent}
            loading={earnings.isPending}
            value={formatPKR(all?.commission ?? 0)}
            hint={`This month ${formatPKR(month?.commission ?? 0)}`}
          />
          <Kpi
            label="Net payout"
            icon={Wallet}
            loading={earnings.isPending}
            value={formatPKR(all?.net ?? 0)}
            hint={`This month ${formatPKR(month?.net ?? 0)}`}
          />
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Bonuses />
        <EmergencyFund />
        {user ? <ReviewList workerId={user.id} /> : null}
      </div>
    </>
  );
}
