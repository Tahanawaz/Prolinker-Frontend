import { zodResolver } from '@hookform/resolvers/zod';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Plus, UserX, Users } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { FormAlert } from '@/components/ui/FormAlert';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText, useDebounced } from '@/components/app/hooks';
import { AccountDetailsModal } from '@/features/admin/AccountDetailsModal';
import type { AdminUser, Paginated } from '@/features/admin/types';
import {
  Avatar,
  DataTable,
  EmptyState,
  FilterSelect,
  Modal,
  PageHeader,
  Pagination,
  Panel,
  Pill,
  SearchField,
  TableSkeleton,
  Td,
  Toolbar,
} from '@/components/app/ui';
import { useAuth } from '@/features/auth/authContext';
import { api } from '@/lib/api';
import { applyServerErrors } from '@/lib/forms';
import { createAdminSchema, type CreateAdminInput } from '@/shared/schemas/admin';
import type { UserRole } from '@/types/api';

const ROLE_TONE = {
  customer: 'blue',
  worker: 'violet',
  admin: 'amber',
  super_admin: 'red',
} as const;
const PAGE_SIZE = 15;

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const isSuper = me?.role === 'super_admin';
  const { toast, confirm } = useFeedback();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [active, setActive] = useState('');
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const search = useDebounced(q);
  const filtered = Boolean(search || role || active);

  const list = useQuery({
    queryKey: ['admin', 'users', { page, search, role, active }],
    queryFn: () =>
      api.get<Paginated<AdminUser>>('/admin/users', {
        params: {
          page,
          pageSize: PAGE_SIZE,
          ...(search ? { q: search } : {}),
          ...(role ? { role } : {}),
          ...(active ? { isActive: active } : {}),
        },
      }),
    placeholderData: keepPreviousData,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] });
  const setStatus = useMutation({
    mutationFn: (u: AdminUser) =>
      api.patch(`/admin/users/${u.id}/status`, { isActive: !u.isActive }),
    onSuccess: async (_d, u) => {
      await refresh();
      toast(u.isActive ? `${u.fullName} was deactivated` : `${u.fullName} was activated`);
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });
  const setUserRole = useMutation({
    mutationFn: (v: { id: string; role: string }) =>
      api.patch(`/admin/users/${v.id}/role`, { role: v.role }),
    onSuccess: async () => {
      await refresh();
      toast('Role updated');
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });

  const remove = useMutation({
    mutationFn: (u: AdminUser) => api.delete(`/admin/users/${u.id}`),
    onSuccess: async (_d, u) => {
      await refresh();
      toast(`${u.fullName} was deleted`);
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });

  const onDelete = async (u: AdminUser) => {
    const ok = await confirm({
      title: `Delete ${u.fullName}?`,
      body: 'The account is hidden and can no longer sign in. Bookings and payment history are kept.',
      confirmLabel: 'Delete account',
      tone: 'danger',
    });
    if (ok) remove.mutate(u);
  };

  const onToggle = async (u: AdminUser) => {
    if (u.isActive) {
      const ok = await confirm({
        title: `Deactivate ${u.fullName}?`,
        body: 'They will be signed out immediately and will not be able to log in until you reactivate the account.',
        confirmLabel: 'Deactivate',
        tone: 'danger',
      });
      if (!ok) return;
    }
    setStatus.mutate(u);
  };

  return (
    <>
      <PageHeader
        title="Users"
        subtitle={
          list.data
            ? `${list.data.total.toLocaleString()} ${filtered ? 'matching' : 'total'} accounts`
            : 'Customers, workers and administrators'
        }
        actions={
          isSuper ? (
            <Button
              size="sm"
              onClick={() => {
                setAdding(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Add admin
            </Button>
          ) : null
        }
      />
      <Panel>
        <Toolbar>
          <div className="min-w-[14rem] flex-1">
            <SearchField
              placeholder="Search name, email or phone"
              aria-label="Search users"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <FilterSelect
            aria-label="Filter by role"
            className="!w-36"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All roles</option>
            <option value="customer">Customers</option>
            <option value="worker">Workers</option>
            <option value="admin">Admins</option>
            <option value="super_admin">Super admins</option>
          </FilterSelect>
          <FilterSelect
            aria-label="Filter by status"
            className="!w-36"
            value={active}
            onChange={(e) => {
              setActive(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Any status</option>
            <option value="true">Active</option>
            <option value="false">Deactivated</option>
          </FilterSelect>
          {filtered ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQ('');
                setRole('');
                setActive('');
                setPage(1);
              }}
            >
              Clear
            </Button>
          ) : null}
        </Toolbar>

        {list.isPending ? (
          <TableSkeleton />
        ) : list.isError ? (
          <EmptyState icon={UserX} title="Couldn't load users">
            {errorText(list.error)}
          </EmptyState>
        ) : list.data.items.length === 0 ? (
          <EmptyState
            icon={Users}
            title={filtered ? 'No users match your filters' : 'No users yet'}
          >
            {filtered
              ? 'Try a different search or clear the filters.'
              : 'Accounts appear here as people register.'}
          </EmptyState>
        ) : (
          <>
            <DataTable head={['User', 'Role', 'City', 'Status', '']}>
              {list.data.items.map((u) => {
                const locked =
                  u.id === me?.id || u.role === 'super_admin' || (u.role === 'admin' && !isSuper);
                return (
                  <tr key={u.id} className="transition-colors hover:bg-slate-50/70">
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.fullName} src={u.avatarUrl} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">
                            {u.fullName}
                            {u.id === me?.id ? (
                              <span className="ms-1.5 text-[11px] font-normal text-ink-muted">
                                (you)
                              </span>
                            ) : null}
                          </p>
                          <p className="max-w-[15rem] truncate text-xs text-ink-muted">
                            {u.email ?? u.phone ?? '—'}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      {isSuper && !locked ? (
                        <FilterSelect
                          aria-label={`Role for ${u.fullName}`}
                          className="!w-28 !py-1"
                          value={u.role}
                          onChange={(e) => {
                            setUserRole.mutate({ id: u.id, role: e.target.value });
                          }}
                        >
                          {(['customer', 'worker', 'admin'] as UserRole[]).map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </FilterSelect>
                      ) : (
                        <Pill tone={ROLE_TONE[u.role]}>{u.role.replace('_', ' ')}</Pill>
                      )}
                    </Td>
                    <Td className="text-ink-soft">{u.city ?? '—'}</Td>
                    <Td>
                      <Pill tone={u.isActive ? 'green' : 'slate'}>
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </Pill>
                    </Td>
                    <Td className="text-end">
                      <div className="inline-flex flex-nowrap items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="px-2.5"
                          aria-label={`View ${u.fullName}`}
                          onClick={() => {
                            setViewing(u.id);
                          }}
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" /> View
                        </Button>
                        {locked ? null : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="px-2.5"
                            disabled={setStatus.isPending}
                            onClick={() => void onToggle(u)}
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        )}
                        {locked || !isSuper ? null : (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="px-2.5 text-red-600"
                            disabled={remove.isPending}
                            onClick={() => void onDelete(u)}
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}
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
      {adding ? (
        <AddAdminModal
          onClose={() => {
            setAdding(false);
          }}
          onDone={() => {
            setAdding(false);
            toast('Administrator created');
            void refresh();
          }}
        />
      ) : null}
    </>
  );
}

function AddAdminModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { register, handleSubmit, setError, formState } = useForm<
    z.input<typeof createAdminSchema>,
    unknown,
    CreateAdminInput
  >({
    resolver: zodResolver(createAdminSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });
  const create = useMutation({
    mutationFn: (v: CreateAdminInput) => api.post('/admin/admins', v),
    onSuccess: onDone,
    onError: (e) => {
      applyServerErrors(e, setError, ['fullName', 'email', 'password']);
    },
  });
  return (
    <Modal title="Add administrator" onClose={onClose}>
      <form
        noValidate
        onSubmit={(e) => {
          void handleSubmit((v) => {
            create.mutate(v);
          })(e);
        }}
        className="space-y-4"
      >
        {create.isError ? <FormAlert>{errorText(create.error)}</FormAlert> : null}
        <Field id="ad-name" label="Full name" error={formState.errors.fullName?.message} required>
          <Input id="ad-name" className="!h-10 !text-sm" {...register('fullName')} />
        </Field>
        <Field id="ad-email" label="Email" error={formState.errors.email?.message} required>
          <Input
            id="ad-email"
            className="!h-10 !text-sm"
            type="email"
            dir="ltr"
            {...register('email')}
          />
        </Field>
        <Field
          id="ad-pass"
          label="Temporary password"
          hint="At least 12 characters with upper and lower case, a number and a symbol."
          error={formState.errors.password?.message}
          required
        >
          <PasswordInput
            id="ad-pass"
            className="!h-10 !text-sm"
            showLabel="Show"
            hideLabel="Hide"
            autoComplete="new-password"
            {...register('password')}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" disabled={create.isPending}>
            {create.isPending ? 'Creating…' : 'Create admin'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
