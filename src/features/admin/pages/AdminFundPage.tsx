import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HeartHandshake } from 'lucide-react';
import { useState } from 'react';

import { useFeedback } from '@/components/app/feedbackContext';
import { errorText, fmtDate } from '@/components/app/hooks';
import { Kpi, Modal, PageHeader, Panel, Pill, Td } from '@/components/app/ui';
import { Button } from '@/components/ui/Button';
import { Field, Textarea } from '@/components/ui/Field';
import { QueryTable } from '@/features/admin/QueryTable';
import { useAuth } from '@/features/auth/authContext';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import { reviewFundRequestSchema } from '@/shared/schemas/finance';
import type { AdminFund, FundRequest } from '@/types/finance';

const TONE = { pending: 'amber', approved: 'green', rejected: 'red' } as const;

function ReviewModal({ request, onClose }: { request: FundRequest; onClose: () => void }) {
  const { toast } = useFeedback();
  const queryClient = useQueryClient();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const review = useMutation({
    mutationFn: (body: { approve: boolean; note?: string }) =>
      api.patch(`/admin/emergency-fund/${request.id}`, body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast('Request reviewed');
      onClose();
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });
  const decide = (approve: boolean) => {
    const parsed = reviewFundRequestSchema.safeParse({ approve, ...(note ? { note } : {}) });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the note');
      return;
    }
    review.mutate({ approve, ...(note.trim() ? { note: note.trim() } : {}) });
  };
  return (
    <Modal
      title="Review fund request"
      description={request.workerName ?? undefined}
      onClose={onClose}
    >
      <div className="grid gap-4">
        <dl className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <div>
            <dt className="text-xs font-medium text-ink-muted">Requested amount</dt>
            <dd className="mt-1 font-semibold text-ink">{formatPKR(request.amount)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-ink-muted">Reason</dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-ink-soft">{request.reason}</dd>
          </div>
        </dl>
        <Field id="fr-note" label="Note (required to reject)" error={error || undefined}>
          <Textarea
            id="fr-note"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setError('');
            }}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={review.isPending}
            onClick={() => {
              decide(false);
            }}
          >
            Reject
          </Button>
          <Button
            size="sm"
            disabled={review.isPending}
            onClick={() => {
              decide(true);
            }}
          >
            Approve and pay
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default function AdminFundPage() {
  const isSuper = useAuth().user?.role === 'super_admin';
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<FundRequest | null>(null);
  const fund = useQuery({
    queryKey: ['admin', 'fund', page],
    queryFn: () => api.get<AdminFund>('/admin/emergency-fund', { params: { page, pageSize: 15 } }),
    placeholderData: (previous) => previous,
  });
  return (
    <>
      <PageHeader title="Emergency fund" subtitle="Balance and requests from workers" />
      <div className="mb-4 max-w-sm">
        <Kpi
          label="Available balance"
          icon={HeartHandshake}
          loading={fund.isPending}
          value={formatPKR(fund.data?.balance ?? 0)}
        />
      </div>
      <Panel title="Requests">
        <QueryTable
          query={{ data: fund.data?.requests, error: fund.error }}
          head={['Worker', 'Amount', 'Reason', 'Asked', 'Status', '']}
          icon={HeartHandshake}
          empty="No requests"
          onPage={setPage}
          row={(r) => (
            <tr key={r.id}>
              <Td>{r.workerName ?? '—'}</Td>
              <Td className="tabular-nums">{formatPKR(r.amount)}</Td>
              <Td className="max-w-xs">
                <p className="line-clamp-2">{r.reason}</p>
              </Td>
              <Td className="whitespace-nowrap text-ink-muted">{fmtDate(r.createdAt)}</Td>
              <Td>
                <Pill tone={TONE[r.status]}>{r.status}</Pill>
              </Td>
              <Td className="text-end">
                {isSuper && r.status === 'pending' ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      setTarget(r);
                    }}
                  >
                    Review
                  </Button>
                ) : null}
              </Td>
            </tr>
          )}
        />
      </Panel>
      {target ? (
        <ReviewModal
          request={target}
          onClose={() => {
            setTarget(null);
          }}
        />
      ) : null}
    </>
  );
}
