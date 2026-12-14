import { zodResolver } from '@hookform/resolvers/zod';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Gift } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { useFeedback } from '@/components/app/feedbackContext';
import { errorText, fmtDate } from '@/components/app/hooks';
import { PageHeader, Panel, Pill, Td } from '@/components/app/ui';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Field';
import { QueryTable } from '@/features/admin/QueryTable';
import { useAuth } from '@/features/auth/authContext';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import { bonusRuleSchema, type BonusRuleInput } from '@/shared/schemas/finance';
import type { Bonus, BonusRule, Page } from '@/types/finance';

const TONE = { pending: 'amber', approved: 'blue', paid: 'green', rejected: 'red' } as const;

function useAction(done: string) {
  const { toast } = useFeedback();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast(done);
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });
}

function RuleForm() {
  const queryClient = useQueryClient();
  const { toast } = useFeedback();
  const { register, handleSubmit, reset, setError, formState } = useForm<BonusRuleInput>({
    resolver: zodResolver(bonusRuleSchema),
    defaultValues: { name: '', period: 'monthly', minJobs: 10, minRating: 4, bonusAmount: 1000 },
  });
  const create = useMutation({
    mutationFn: (v: BonusRuleInput) => api.post('/admin/bonus-rules', v),
    onSuccess: async () => {
      reset();
      await queryClient.invalidateQueries({ queryKey: ['admin', 'bonus-rules'] });
      toast('Rule added');
    },
    onError: (e) => {
      const fields = ['name', 'minJobs', 'minRating', 'bonusAmount'] as const;
      if (!applyServerErrors(e, setError, fields)) toast(errorText(e), 'error');
    },
  });
  const numbers = [
    ['minJobs', 'Jobs needed', 1],
    ['minRating', 'Minimum rating', 0.1],
    ['bonusAmount', 'Bonus (PKR)', 1],
  ] as const;
  return (
    <form
      noValidate
      className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
      onSubmit={(e) => {
        void handleSubmit((v) => {
          create.mutate(v);
        })(e);
      }}
    >
      <Field id="br-name" label="Rule name" error={formState.errors.name?.message} required>
        <Input id="br-name" {...register('name')} />
      </Field>
      <Field id="br-period" label="Period">
        <Select id="br-period" {...register('period')}>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </Select>
      </Field>
      {numbers.map(([name, label, step]) => (
        <Field key={name} id={`br-${name}`} label={label} error={formState.errors[name]?.message}>
          <Input
            id={`br-${name}`}
            type="number"
            step={step}
            {...register(name, { valueAsNumber: true })}
          />
        </Field>
      ))}
      <div className="sm:col-span-2 lg:col-span-5">
        <Button type="submit" size="sm" disabled={create.isPending}>
          {create.isPending ? 'Adding…' : 'Add rule'}
        </Button>
      </div>
    </form>
  );
}

export default function AdminBonusesPage() {
  const isSuper = useAuth().user?.role === 'super_admin';
  const [page, setPage] = useState(1);
  const rules = useQuery({
    queryKey: ['admin', 'bonus-rules'],
    queryFn: () => api.get<BonusRule[]>('/admin/bonus-rules'),
  });
  const bonuses = useQuery({
    queryKey: ['admin', 'bonuses', page],
    queryFn: () => api.get<Page<Bonus>>('/admin/bonuses', { params: { page, pageSize: 15 } }),
    placeholderData: keepPreviousData,
  });
  const action = useAction('Saved');
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageHeader
        title="Bonuses"
        subtitle="Monthly and yearly rewards for workers"
        actions={
          isSuper
            ? (['monthly', 'yearly'] as const).map((period) => (
                <Button
                  key={period}
                  size="sm"
                  variant="outline"
                  disabled={action.isPending}
                  onClick={() => {
                    action.mutate(() =>
                      api.post('/admin/bonuses/compute', { period, date: today }),
                    );
                  }}
                >
                  Calculate {period}
                </Button>
              ))
            : null
        }
      />
      <div className="grid gap-4">
        <Panel title="Rules">
          {rules.isError ? (
            <p className="text-[13px] text-ink-muted">{errorText(rules.error)}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {(rules.data ?? []).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="text-[13px]">
                    <strong>{r.name}</strong> · {r.minJobs} jobs / {r.period}, rating {r.minRating}+
                    → {formatPKR(r.bonusAmount)}
                  </span>
                  {isSuper ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        action.mutate(() =>
                          api.patch(`/admin/bonus-rules/${r.id}`, { isActive: !r.isActive }),
                        );
                      }}
                    >
                      {r.isActive ? 'Turn off' : 'Turn on'}
                    </Button>
                  ) : (
                    <Pill tone={r.isActive ? 'green' : 'slate'}>{r.isActive ? 'On' : 'Off'}</Pill>
                  )}
                </li>
              ))}
            </ul>
          )}
          {isSuper ? <RuleForm /> : null}
        </Panel>
        <Panel title="Eligible workers">
          <QueryTable
            query={bonuses}
            head={['Worker', 'Period', 'Jobs', 'Bonus', 'Status', '']}
            icon={Gift}
            empty="No bonuses yet. Calculate a period to find eligible workers."
            onPage={setPage}
            row={(b) => (
              <tr key={b.id}>
                <Td>{b.workerName ?? '—'}</Td>
                <Td className="whitespace-nowrap">
                  {fmtDate(b.periodStart)} – {fmtDate(b.periodEnd)}
                </Td>
                <Td className="tabular-nums">{b.jobsCompleted}</Td>
                <Td className="tabular-nums">{formatPKR(b.amount)}</Td>
                <Td>
                  <Pill tone={TONE[b.status]}>{b.status}</Pill>
                </Td>
                <Td className="text-end">
                  {isSuper && (b.status === 'pending' || b.status === 'approved') ? (
                    <Button
                      size="sm"
                      disabled={action.isPending}
                      onClick={() => {
                        action.mutate(() =>
                          api.patch(`/admin/bonuses/${b.id}`, { status: 'paid' }),
                        );
                      }}
                    >
                      Mark paid
                    </Button>
                  ) : null}
                </Td>
              </tr>
            )}
          />
        </Panel>
      </div>
    </>
  );
}
