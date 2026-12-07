import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';

import { errorText, timeAgo } from '@/components/app/hooks';
import {
  EmptyState,
  FilterSelect,
  PageHeader,
  Pagination,
  Panel,
  TableSkeleton,
  Toolbar,
} from '@/components/app/ui';
import { activityDetail, ACTIVITY } from '@/features/admin/activity';
import type { AuditLogEntry, Paginated } from '@/features/admin/types';
import { useAuth } from '@/features/auth/authContext';
import { api } from '@/lib/api';

const PAGE_SIZE = 20;

export default function AdminAuditPage() {
  const isSuper = useAuth().user?.role === 'super_admin';
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');

  const list = useQuery({
    queryKey: ['admin', 'audit', { page, action }],
    queryFn: () =>
      api.get<Paginated<AuditLogEntry>>('/admin/audit-logs', {
        params: { page, pageSize: PAGE_SIZE, ...(action ? { action } : {}) },
      }),
    placeholderData: keepPreviousData,
    enabled: isSuper,
  });
  if (!isSuper) return <Navigate to="/admin" replace />;

  return (
    <>
      <PageHeader title="Activity log" subtitle="What admins did, newest first." />
      <Panel>
        <Toolbar>
          <FilterSelect
            aria-label="Filter by activity"
            className="!w-64"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All activity</option>
            {Object.entries(ACTIVITY).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </FilterSelect>
        </Toolbar>
        {list.isPending ? (
          <TableSkeleton />
        ) : list.isError ? (
          <EmptyState>{errorText(list.error)}</EmptyState>
        ) : list.data.items.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No activity yet">
            Approvals, account changes and settings updates are recorded here.
          </EmptyState>
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {list.data.items.map((l) => (
                <li key={l.id} className="flex items-start gap-3 py-3">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${/failed|deactivated|rejected/.test(l.action) ? 'bg-rose-500' : 'bg-brand-500'}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-ink">
                      {ACTIVITY[l.action] ?? l.action.replace(/[._]/g, ' ')}
                    </p>
                    <p className="truncate text-xs text-ink-muted">{activityDetail(l.metadata)}</p>
                  </div>
                  <time
                    dateTime={l.createdAt}
                    title={new Date(l.createdAt).toLocaleString('en')}
                    className="shrink-0 text-xs text-ink-muted"
                  >
                    {timeAgo(l.createdAt)}
                  </time>
                </li>
              ))}
            </ul>
            <Pagination page={page} pageSize={PAGE_SIZE} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Panel>
    </>
  );
}
