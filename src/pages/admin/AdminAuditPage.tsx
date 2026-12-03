import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';

import { errorText, useDebounced } from '@/features/admin/hooks';
import type { AuditLogEntry, Paginated } from '@/features/admin/types';
import {
  DataTable,
  EmptyState,
  PageHeader,
  Pagination,
  Panel,
  Pill,
  SearchField,
  TableSkeleton,
  Td,
  Toolbar,
} from '@/features/admin/ui';
import { useAuth } from '@/features/auth/authContext';
import { api } from '@/lib/api';

const PAGE_SIZE = 20;

export default function AdminAuditPage() {
  const isSuper = useAuth().user?.role === 'super_admin';
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const debounced = useDebounced(action);
  const valid = /^[a-z_]+\.[a-z_]+$/.test(debounced);

  const list = useQuery({
    queryKey: ['admin', 'audit', { page, action: valid ? debounced : '' }],
    queryFn: () =>
      api.get<Paginated<AuditLogEntry>>('/admin/audit-logs', {
        params: { page, pageSize: PAGE_SIZE, ...(valid ? { action: debounced } : {}) },
      }),
    placeholderData: keepPreviousData,
    enabled: isSuper,
  });
  if (!isSuper) return <Navigate to="/admin" replace />;

  return (
    <>
      <PageHeader title="Audit log" subtitle="Every sensitive admin action, newest first." />
      <Panel>
        <Toolbar>
          <div className="w-full max-w-xs">
            <SearchField
              aria-label="Filter by action"
              placeholder="Filter by action, e.g. user.deactivated"
              dir="ltr"
              value={action}
              onChange={(e) => {
                setAction(e.target.value.trim().toLowerCase());
                setPage(1);
              }}
            />
          </div>
        </Toolbar>
        {list.isPending ? (
          <TableSkeleton />
        ) : list.isError ? (
          <EmptyState>{errorText(list.error)}</EmptyState>
        ) : list.data.items.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No audit entries">
            Sensitive admin actions will be recorded here.
          </EmptyState>
        ) : (
          <>
            <DataTable head={['When', 'Action', 'Target', 'Details']}>
              {list.data.items.map((l) => (
                <tr key={l.id} className="align-top hover:bg-slate-50/70">
                  <Td className="whitespace-nowrap text-ink-muted">
                    {new Date(l.createdAt).toLocaleString('en', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </Td>
                  <Td>
                    <Pill tone="blue">{l.action}</Pill>
                  </Td>
                  <Td className="text-ink-soft">
                    {l.targetType}
                    {l.targetId ? (
                      <span className="block font-mono text-[11px] text-ink-muted">
                        {l.targetId.slice(0, 8)}…
                      </span>
                    ) : null}
                  </Td>
                  <Td className="max-w-[18rem] truncate font-mono text-xs text-ink-muted">
                    {Object.keys(l.metadata).length ? JSON.stringify(l.metadata) : '—'}
                  </Td>
                </tr>
              ))}
            </DataTable>
            <Pagination page={page} pageSize={PAGE_SIZE} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Panel>
    </>
  );
}
