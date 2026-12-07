import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Tags } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { FormAlert } from '@/components/ui/FormAlert';
import { HBars } from '@/features/admin/charts';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText } from '@/components/app/hooks';
import { SERIES } from '@/features/admin/palette';
import type { AdminAnalytics, AdminCategory } from '@/features/admin/types';
import {
  DataTable,
  EmptyState,
  Modal,
  PageHeader,
  Panel,
  Pill,
  TableSkeleton,
  Td,
} from '@/components/app/ui';
import { api } from '@/lib/api';

const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const DEFAULTS = [
  'Plumber',
  'Electrician',
  'Carpenter',
  'Painter',
  'AC Technician',
  'Cleaner',
  'Mason',
  'Labourer',
];

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const { toast } = useFeedback();
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null);

  const categories = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => api.get<AdminCategory[]>('/admin/categories'),
  });
  const analytics = useQuery({
    queryKey: ['admin', 'analytics', 30],
    queryFn: () => api.get<AdminAnalytics>('/admin/analytics', { params: { days: 30 } }),
    staleTime: 60_000,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] });
  const toggle = useMutation({
    mutationFn: (c: AdminCategory) =>
      api.patch(`/admin/categories/${c.id}`, { isActive: !c.isActive }),
    onSuccess: async (_d, c) => {
      await refresh();
      toast(c.isActive ? `${c.name} hidden from customers` : `${c.name} is now visible`);
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });
  const seed = useMutation({
    mutationFn: async () => {
      for (const [i, name] of DEFAULTS.entries()) {
        await api.post('/admin/categories', {
          name,
          slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          sortOrder: i + 1,
        });
      }
    },
    onSuccess: async () => {
      await refresh();
      toast('Default categories added');
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });
  const counts = new Map(analytics.data?.workersByCategory.map((c) => [c.categoryId, c.workers]));

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="Service categories customers can book."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing('new');
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> New category
          </Button>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_20rem]">
        <Panel>
          {categories.isPending ? (
            <TableSkeleton rows={5} />
          ) : categories.isError ? (
            <EmptyState icon={Tags} title="Couldn't load categories">
              {errorText(categories.error)}
            </EmptyState>
          ) : categories.data.length === 0 ? (
            <EmptyState
              icon={Tags}
              title="No categories yet"
              action={
                <Button
                  size="sm"
                  onClick={() => {
                    setEditing('new');
                  }}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" /> Create first category
                </Button>
              }
            >
              Create categories like Plumber or Electrician so workers and customers can find each
              other.
              <span className="mt-3 block">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={seed.isPending}
                  onClick={() => {
                    seed.mutate();
                  }}
                >
                  {seed.isPending ? 'Adding…' : 'Add default categories'}
                </Button>
              </span>
            </EmptyState>
          ) : (
            <DataTable head={['Category', 'Workers', 'Order', 'Status', '']}>
              {categories.data.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-slate-50/70">
                  <Td>
                    <p className="font-medium text-ink">{c.name}</p>
                    {c.nameUr ? (
                      <p className="text-xs text-ink-muted" dir="rtl">
                        {c.nameUr}
                      </p>
                    ) : null}
                  </Td>
                  <Td className="tabular-nums">{counts.get(c.id) ?? 0}</Td>
                  <Td className="tabular-nums text-ink-muted">{c.sortOrder}</Td>
                  <Td>
                    <Pill tone={c.isActive ? 'green' : 'slate'}>
                      {c.isActive ? 'Active' : 'Hidden'}
                    </Pill>
                  </Td>
                  <Td className="text-end">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="!h-8"
                        onClick={() => {
                          setEditing(c);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="!h-8"
                        disabled={toggle.isPending}
                        onClick={() => {
                          toggle.mutate(c);
                        }}
                      >
                        {c.isActive ? 'Hide' : 'Show'}
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </DataTable>
          )}
        </Panel>
        <Panel title="Workers per category" subtitle="Service coverage">
          <HBars
            title="Workers per category"
            color={SERIES.aqua}
            empty="No categories yet"
            items={(analytics.data?.workersByCategory ?? []).map((c) => ({
              label: c.name,
              value: c.workers,
            }))}
          />
        </Panel>
      </div>
      {editing ? (
        <CategoryModal
          category={editing === 'new' ? null : editing}
          onClose={() => {
            setEditing(null);
          }}
          onDone={() => {
            toast(editing === 'new' ? 'Category created' : 'Category saved');
            setEditing(null);
            void refresh();
          }}
        />
      ) : null}
    </>
  );
}

function CategoryModal({
  category,
  onClose,
  onDone,
}: {
  category: AdminCategory | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [form, setForm] = useState({
    name: category?.name ?? '',
    nameUr: category?.nameUr ?? '',
    slug: category?.slug ?? '',
    icon: category?.icon ?? '',
    sortOrder: category?.sortOrder ?? 0,
  });
  const save = useMutation({
    mutationFn: () => {
      const body = {
        name: form.name.trim(),
        slug: form.slug,
        sortOrder: form.sortOrder,
        ...(form.nameUr.trim() ? { nameUr: form.nameUr.trim() } : {}),
        ...(form.icon.trim() ? { icon: form.icon.trim() } : {}),
      };
      return category
        ? api.patch(`/admin/categories/${category.id}`, body)
        : api.post('/admin/categories', body);
    },
    onSuccess: onDone,
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };
  const c = '!h-10 !text-sm';
  return (
    <Modal title={category ? 'Edit category' : 'New category'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {save.isError ? <FormAlert>{errorText(save.error)}</FormAlert> : null}
        <Field id="cat-name" label="Name" required>
          <Input
            id="cat-name"
            className={c}
            value={form.name}
            maxLength={60}
            onChange={(e) => {
              const name = e.target.value;
              setForm({ ...form, name, slug: category ? form.slug : slugify(name) });
            }}
            required
          />
        </Field>
        <Field id="cat-ur" label="Name (Urdu)">
          <Input
            id="cat-ur"
            className={c}
            dir="rtl"
            value={form.nameUr}
            maxLength={60}
            onChange={(e) => {
              setForm({ ...form, nameUr: e.target.value });
            }}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="cat-order" label="Display order" hint="Lower numbers show first.">
            <Input
              id="cat-order"
              className={c}
              type="number"
              min={0}
              max={1000}
              value={form.sortOrder}
              onChange={(e) => {
                setForm({ ...form, sortOrder: Number(e.target.value) });
              }}
            />
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save category'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
