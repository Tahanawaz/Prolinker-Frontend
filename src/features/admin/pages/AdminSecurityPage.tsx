import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';

import { useFeedback } from '@/components/app/feedbackContext';
import { errorText, timeAgo } from '@/components/app/hooks';
import {
  Avatar,
  DataTable,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
  Skeleton,
  Td,
} from '@/components/app/ui';
import { Button } from '@/components/ui/Button';
import { ACTIVITY } from '@/features/admin/activity';
import type { SecurityOverview } from '@/features/admin/types';
import { useAuth } from '@/features/auth/authContext';
import { api } from '@/lib/api';

type Admin = SecurityOverview['admins'][number];

export default function AdminSecurityPage() {
  const me = useAuth().user;
  const isSuper = me?.role === 'super_admin';
  const { toast, confirm } = useFeedback();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['admin', 'security'],
    queryFn: () => api.get<SecurityOverview>('/admin/security'),
    enabled: isSuper,
    refetchInterval: 60_000,
  });

  const setActive = useMutation({
    mutationFn: (a: Admin) => api.patch(`/admin/users/${a.id}/status`, { isActive: !a.isActive }),
    onSuccess: async (_d, a) => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast(a.isActive ? `${a.fullName} can no longer sign in` : `${a.fullName} reactivated`);
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });

  const toggle = async (a: Admin) => {
    if (a.isActive) {
      const ok = await confirm({
        title: `Deactivate ${a.fullName}?`,
        body: 'They are signed out and cannot log in until you reactivate them.',
        confirmLabel: 'Deactivate',
        tone: 'danger',
      });
      if (!ok) return;
    }
    setActive.mutate(a);
  };

  if (!isSuper) return <Navigate to="/admin" replace />;

  const data = query.data;

  return (
    <>
      <PageHeader
        title="Security"
        subtitle="Who can access the admin portal, and recent sign-ins"
      />
      {query.isPending ? (
        <Skeleton className="h-72 w-full" />
      ) : query.isError || !data ? (
        <Panel>
          <EmptyState icon={ShieldCheck} title="Couldn't load security status">
            {errorText(query.error)}
          </EmptyState>
        </Panel>
      ) : (
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="grid content-start gap-4 xl:col-span-2">
            <Panel
              title="Admin accounts"
              subtitle="Who has privileged access"
              action={
                <Link
                  to="/admin/users"
                  className="text-xs font-semibold text-brand-700 hover:underline"
                >
                  Add admin
                </Link>
              }
            >
              <DataTable head={['Admin', 'Role', 'Last sign-in', 'Status', '']}>
                {data.admins.map((a) => (
                  <tr key={a.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar name={a.fullName} src={a.avatarUrl} />
                        <div className="min-w-0">
                          <p className="font-medium text-ink">{a.fullName}</p>
                          <p className="truncate text-xs text-ink-muted">{a.email}</p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <Pill tone={a.role === 'super_admin' ? 'violet' : 'blue'}>
                        {a.role.replace('_', ' ')}
                      </Pill>
                    </Td>
                    <Td className="whitespace-nowrap text-ink-muted">
                      {a.lastSignInAt ? timeAgo(a.lastSignInAt) : 'Never'}
                    </Td>
                    <Td>
                      <Pill tone={a.isActive ? 'green' : 'slate'}>
                        {a.isActive ? 'Active' : 'Disabled'}
                      </Pill>
                    </Td>
                    <Td className="text-end">
                      {a.role !== 'super_admin' && a.id !== me.id ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="!h-8"
                          disabled={setActive.isPending}
                          onClick={() => void toggle(a)}
                        >
                          {a.isActive ? 'Deactivate' : 'Reactivate'}
                        </Button>
                      ) : null}
                    </Td>
                  </tr>
                ))}
              </DataTable>
            </Panel>
          </div>

          <Panel
            className="self-start"
            title="Security events"
            subtitle={`${data.failedAdminLogins24h} failed admin sign-ins in 24h`}
            action={
              <Link
                to="/admin/audit"
                className="text-xs font-semibold text-brand-700 hover:underline"
              >
                Full log
              </Link>
            }
          >
            {data.events.length === 0 ? (
              <EmptyState icon={ShieldCheck} title="No events yet">
                Sign-ins and access changes appear here.
              </EmptyState>
            ) : (
              <ul className="-my-2 divide-y divide-slate-100">
                {data.events.map((e) => (
                  <li key={e.id} className="py-2.5">
                    <p
                      className={`text-[13px] font-semibold ${e.action === 'auth.admin_login_failed' ? 'text-rose-700' : 'text-ink'}`}
                    >
                      {ACTIVITY[e.action] ?? e.action}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {[e.who, timeAgo(e.createdAt)].filter(Boolean).join(' · ')}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}
