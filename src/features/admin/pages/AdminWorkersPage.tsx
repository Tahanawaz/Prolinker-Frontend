import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { BadgeCheck, FileText, HardHat, X } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import type { AdminWorker, Paginated } from '@/features/admin/types';
import {
  Avatar,
  DataTable,
  EmptyState,
  PageHeader,
  Pagination,
  Panel,
  Pill,
  TableSkeleton,
  Tabs,
  Td,
} from '@/components/app/ui';
import { missingForApproval, useWorkerActions } from '@/features/admin/workerActions';
import { RejectModal } from '@/features/admin/workerReview';
import { api } from '@/lib/api';

const TONE = { pending: 'amber', approved: 'green', rejected: 'red' } as const;
const PAGE_SIZE = 12;
type Filter = '' | 'pending' | 'approved' | 'rejected';

export default function AdminWorkersPage() {
  const { toast } = useFeedback();
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as Filter;
  const [page, setPage] = useState(1);
  const [rejecting, setRejecting] = useState<AdminWorker | null>(null);

  const list = useQuery({
    queryKey: ['admin', 'workers', { page, status }],
    queryFn: () =>
      api.get<Paginated<AdminWorker>>('/admin/workers', {
        params: { page, pageSize: PAGE_SIZE, ...(status ? { verificationStatus: status } : {}) },
      }),
    placeholderData: keepPreviousData,
  });
  const { approve, tevta, openDoc, refresh } = useWorkerActions();
  const setFilter = (v: Filter) => {
    const next = new URLSearchParams(params);
    if (v) next.set('status', v);
    else next.delete('status');
    setParams(next);
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Workers"
        subtitle="Review identity documents, approve applications and manage TEVTA certification."
      />
      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Tabs
            label="Verification status"
            value={status}
            onChange={setFilter}
            items={[
              { id: '', label: 'All' },
              { id: 'pending', label: 'Pending' },
              { id: 'approved', label: 'Approved' },
              { id: 'rejected', label: 'Rejected' },
            ]}
          />
          {list.data ? (
            <p className="text-xs text-ink-muted">
              {list.data.total.toLocaleString()} worker{list.data.total === 1 ? '' : 's'}
            </p>
          ) : null}
        </div>

        {list.isPending ? (
          <TableSkeleton />
        ) : list.isError ? (
          <EmptyState icon={HardHat} title="Couldn't load workers">
            {errorText(list.error)}
          </EmptyState>
        ) : list.data.items.length === 0 ? (
          <EmptyState
            icon={HardHat}
            title={status === 'pending' ? 'Nothing to review' : 'No workers found'}
          >
            {status === 'pending'
              ? 'All worker applications have been reviewed.'
              : 'Workers appear here once they register and complete their profile.'}
          </EmptyState>
        ) : (
          <>
            <DataTable head={['Worker', 'Skills', 'Rating', 'Documents', 'Status', 'TEVTA', '']}>
              {list.data.items.map((w) => (
                <tr key={w.id} className="align-top transition-colors hover:bg-slate-50/70">
                  <Td>
                    <div className="flex items-start gap-3">
                      <Avatar name={w.fullName} src={w.avatarUrl} />
                      <div className="min-w-0">
                        <p className="font-medium text-ink">{w.fullName}</p>
                        <p className="text-xs text-ink-muted">
                          {w.city ?? '—'} · {w.experienceYears} yrs exp.
                        </p>
                        <p className="truncate text-xs text-ink-muted">
                          {w.email ?? w.phone ?? ''}
                        </p>
                      </div>
                    </div>
                  </Td>
                  <Td className="max-w-[13rem]">
                    <p className="line-clamp-2 text-ink-soft">
                      {w.skills.length ? w.skills.join(', ') : '—'}
                    </p>
                  </Td>
                  <Td className="whitespace-nowrap tabular-nums text-ink-soft">
                    ★ {w.avgRating.toFixed(1)}{' '}
                    <span className="text-xs text-ink-muted">({w.totalJobs})</span>
                  </Td>
                  <Td>
                    <div className="flex flex-col items-start gap-1">
                      {(['cnic', 'tevta'] as const).map((t) => {
                        const has = t === 'cnic' ? w.hasCnicDocument : w.hasTevtaCertificate;
                        return (
                          <button
                            key={t}
                            type="button"
                            disabled={!has}
                            onClick={() => void openDoc(w, t)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />{' '}
                            {t.toUpperCase()}
                            {has ? '' : ' · none'}
                          </button>
                        );
                      })}
                    </div>
                  </Td>
                  <Td>
                    <Pill tone={TONE[w.verificationStatus]}>{w.verificationStatus}</Pill>
                    {w.verificationNote ? (
                      <p className="mt-1 max-w-[11rem] text-xs text-ink-muted">
                        {w.verificationNote}
                      </p>
                    ) : null}
                  </Td>
                  <Td>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={w.tevtaCertified}
                      aria-label={`TEVTA certified: ${w.fullName}`}
                      disabled={tevta.isPending}
                      onClick={() => {
                        tevta.mutate(w);
                      }}
                      className={`relative h-5 w-9 rounded-full transition-colors ${w.tevtaCertified ? 'bg-brand-600' : 'bg-slate-300'}`}
                    >
                      <span
                        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${w.tevtaCertified ? 'start-[1.125rem]' : 'start-0.5'}`}
                      />
                    </button>
                  </Td>
                  <Td className="text-end">
                    <div className="flex justify-end gap-1.5">
                      {w.verificationStatus !== 'approved' ? (
                        <Button
                          size="sm"
                          className="!h-8"
                          disabled={approve.isPending || missingForApproval(w).length > 0}
                          title={
                            missingForApproval(w).length > 0
                              ? `Missing: ${missingForApproval(w).join(', ')}`
                              : undefined
                          }
                          onClick={() => {
                            approve.mutate(w);
                          }}
                        >
                          <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Approve
                        </Button>
                      ) : null}
                      {w.verificationStatus !== 'rejected' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="!h-8"
                          onClick={() => {
                            setRejecting(w);
                          }}
                        >
                          <X className="h-4 w-4" aria-hidden="true" /> Reject
                        </Button>
                      ) : null}
                    </div>
                  </Td>
                </tr>
              ))}
            </DataTable>
            <Pagination page={page} pageSize={PAGE_SIZE} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Panel>
      {rejecting ? (
        <RejectModal
          worker={rejecting}
          onClose={() => {
            setRejecting(null);
          }}
          onDone={() => {
            toast(`${rejecting.fullName} rejected`);
            setRejecting(null);
            void refresh();
          }}
        />
      ) : null}
    </>
  );
}
