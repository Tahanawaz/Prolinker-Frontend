import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Eye, HardHat } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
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
import { AccountDetailsModal } from '@/features/admin/AccountDetailsModal';
import { api } from '@/lib/api';

const TONE = { pending: 'amber', approved: 'green', rejected: 'red' } as const;
const PAGE_SIZE = 12;
type Filter = '' | 'pending' | 'approved' | 'rejected';

export default function AdminWorkersPage() {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as Filter;
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<string | null>(null);

  const list = useQuery({
    queryKey: ['admin', 'workers', { page, status }],
    queryFn: () =>
      api.get<Paginated<AdminWorker>>('/admin/workers', {
        params: { page, pageSize: PAGE_SIZE, ...(status ? { verificationStatus: status } : {}) },
      }),
    placeholderData: keepPreviousData,
  });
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
            <DataTable head={['Worker', 'Skills', 'Verification', '']}>
              {list.data.items.map((w) => (
                <tr key={w.id} className="transition-colors hover:bg-slate-50/70">
                  <Td>
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={w.fullName} src={w.avatarUrl} />
                      <div className="min-w-0">
                        <p className="font-medium text-ink">{w.fullName}</p>
                        <p className="text-xs text-ink-muted">
                          {w.city ?? '—'} · {w.experienceYears} yrs exp.
                        </p>
                      </div>
                    </div>
                  </Td>
                  <Td className="max-w-[13rem]">
                    <p className="line-clamp-1 text-ink-soft">
                      {w.skills.length ? w.skills.slice(0, 2).join(', ') : '—'}
                    </p>
                  </Td>
                  <Td>
                    <Pill tone={TONE[w.verificationStatus]}>{w.verificationStatus}</Pill>
                  </Td>
                  <Td className="text-end">
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`View ${w.fullName}`}
                      onClick={() => {
                        setViewing(w.id);
                      }}
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" /> View
                    </Button>
                  </Td>
                </tr>
              ))}
            </DataTable>
            <Pagination page={page} pageSize={PAGE_SIZE} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Panel>
      {viewing ? (
        <AccountDetailsModal
          key={viewing}
          id={viewing}
          onClose={() => {
            setViewing(null);
          }}
        />
      ) : null}
    </>
  );
}
