import { zodResolver } from '@hookform/resolvers/zod';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldQuestion } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';

import { useFeedback } from '@/components/app/feedbackContext';
import { errorText, fmtDate } from '@/components/app/hooks';
import { FilterSelect, Modal, PageHeader, Panel, Pill, Td, Toolbar } from '@/components/app/ui';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { QueryTable } from '@/features/admin/QueryTable';
import { resolveFormSchema } from '@/features/forms/schemas';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import type { Dispute, Page } from '@/types/finance';

function ResolveModal({ dispute, onClose }: { dispute: Dispute; onClose: () => void }) {
  const { toast } = useFeedback();
  const queryClient = useQueryClient();
  const { register, handleSubmit, setError, control, formState } = useForm<
    z.input<typeof resolveFormSchema>,
    unknown,
    z.output<typeof resolveFormSchema>
  >({
    resolver: zodResolver(resolveFormSchema),
    defaultValues: { outcome: 'pay', amount: dispute.amount?.toString() ?? '', resolution: '' },
  });
  const outcome = useWatch({ control, name: 'outcome' });
  const resolve = useMutation({
    mutationFn: (v: z.output<typeof resolveFormSchema>) =>
      api.patch(`/admin/disputes/${dispute.id}`, {
        payWorker: v.outcome === 'pay',
        resolution: v.resolution,
        ...(v.outcome === 'pay' && v.amount ? { amount: v.amount } : {}),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast('Dispute resolved');
      onClose();
    },
    onError: (e) => {
      if (!applyServerErrors(e, setError, ['amount', 'resolution'])) toast(errorText(e), 'error');
    },
  });
  return (
    <Modal title="Resolve dispute" onClose={onClose}>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(e) => {
          void handleSubmit((v) => {
            resolve.mutate(v);
          })(e);
        }}
      >
        <dl className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <dt className="text-xs font-medium text-ink-muted">Reported issue</dt>
          <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-ink-soft">
            {dispute.description}
          </dd>
        </dl>
        <Field id="rs-outcome" label="Decision">
          <Select id="rs-outcome" {...register('outcome')}>
            <option value="pay">Pay the worker (job stands)</option>
            <option value="cancel">Cancel the job (no payment)</option>
          </Select>
        </Field>
        {outcome === 'pay' ? (
          <Field id="rs-amount" label="Amount (PKR)" error={formState.errors.amount?.message}>
            <Input id="rs-amount" inputMode="decimal" {...register('amount')} />
          </Field>
        ) : null}
        <Field
          id="rs-note"
          label="Explanation (sent to both people)"
          error={formState.errors.resolution?.message}
          required
        >
          <Textarea id="rs-note" rows={3} {...register('resolution')} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={resolve.isPending}>
            {resolve.isPending ? 'Saving…' : 'Resolve'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminDisputesPage() {
  const [status, setStatus] = useState('open');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<Dispute | null>(null);
  const list = useQuery({
    queryKey: ['admin', 'disputes', status, page],
    queryFn: () =>
      api.get<Page<Dispute>>('/admin/disputes', {
        params: { page, pageSize: 15, ...(status ? { status } : {}) },
      }),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <PageHeader title="Disputes" subtitle="Problems customers reported on completed jobs" />
      <Panel>
        <Toolbar>
          <FilterSelect
            className="!w-44"
            aria-label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All disputes</option>
            <option value="open">Open</option>
            <option value="resolved">Resolved</option>
          </FilterSelect>
        </Toolbar>
        <QueryTable
          query={list}
          head={['Customer', 'Worker', 'Problem', 'Amount', 'Raised', '']}
          icon={ShieldQuestion}
          empty="No disputes"
          onPage={setPage}
          row={(d) => (
            <tr key={d.id}>
              <Td>{d.customerName ?? '—'}</Td>
              <Td>{d.workerName ?? '—'}</Td>
              <Td className="max-w-xs">
                <p className="line-clamp-2">{d.description}</p>
                {d.resolution ? (
                  <p className="text-xs text-ink-muted">Decision: {d.resolution}</p>
                ) : null}
              </Td>
              <Td className="tabular-nums">{d.amount ? formatPKR(d.amount) : '—'}</Td>
              <Td className="whitespace-nowrap text-ink-muted">{fmtDate(d.createdAt)}</Td>
              <Td className="text-end">
                {d.status === 'open' || d.status === 'in_review' ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      setTarget(d);
                    }}
                  >
                    Resolve
                  </Button>
                ) : (
                  <Pill tone="green">{d.status}</Pill>
                )}
              </Td>
            </tr>
          )}
        />
      </Panel>
      {target ? (
        <ResolveModal
          dispute={target}
          onClose={() => {
            setTarget(null);
          }}
        />
      ) : null}
    </>
  );
}
