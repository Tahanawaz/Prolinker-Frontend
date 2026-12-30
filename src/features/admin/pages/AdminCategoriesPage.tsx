import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Pencil, Plus, Tags } from 'lucide-react';
import { useId, useState, type ChangeEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Field';
import { FormAlert } from '@/components/ui/FormAlert';
import { CategoryIcon } from '@/components/marketing/CategoryIcon';
import { CATEGORY_ICON_CHOICES } from '@/components/marketing/categoryStyles';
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
  SearchField,
  TableSkeleton,
  Tabs,
  Td,
} from '@/components/app/ui';
import { categoryFormSchema } from '@/features/forms/schemas';
import { api } from '@/lib/api';
import { applyServerErrors } from '@/lib/forms';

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

type Visibility = 'all' | 'visible' | 'hidden';

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const { toast } = useFeedback();
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null);
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('all');

  const categories = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => api.get<AdminCategory[]>('/admin/categories'),
  });
  const analytics = useQuery({
    queryKey: ['admin', 'analytics', 30],
    queryFn: () => api.get<AdminAnalytics>('/admin/analytics', { params: { days: 30 } }),
    staleTime: 60_000,
  });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] }),
      queryClient.invalidateQueries({ queryKey: ['categories'] }),
    ]);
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
      const existing = await api.get<AdminCategory[]>('/admin/categories');
      const slugs = new Set(existing.map((category) => category.slug));
      for (const [i, name] of DEFAULTS.entries()) {
        const slug = slugify(name);
        if (slugs.has(slug)) continue;
        await api.post('/admin/categories', {
          name,
          slug,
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
      void refresh();
    },
  });
  const counts = new Map(analytics.data?.workersByCategory.map((c) => [c.categoryId, c.workers]));
  const items = categories.data ?? [];
  const visibleCount = items.filter((category) => category.isActive).length;
  const searchText = search.trim().toLowerCase();
  const filtered = items.filter((category) => {
    const matchesVisibility =
      visibility === 'all' || category.isActive === (visibility === 'visible');
    const matchesSearch = [category.name, category.nameUr ?? '', category.slug].some((value) =>
      value.toLowerCase().includes(searchText),
    );
    return matchesVisibility && matchesSearch;
  });
  const nextOrder = Math.min(1000, Math.max(0, ...items.map((category) => category.sortOrder)) + 1);
  const seedDefaults = (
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
  );

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="Manage the services customers see and the order they appear in."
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
      <div className="space-y-4">
        <Panel>
          {items.length > 0 ? (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="w-full sm:max-w-xs">
                <SearchField
                  aria-label="Search categories"
                  placeholder="Search name, Urdu name or slug"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                  }}
                />
              </div>
              <Tabs<Visibility>
                label="Category visibility"
                value={visibility}
                onChange={setVisibility}
                items={[
                  { id: 'all', label: `All (${items.length})` },
                  { id: 'visible', label: `Visible (${visibleCount})` },
                  { id: 'hidden', label: `Hidden (${items.length - visibleCount})` },
                ]}
              />
              {seed.isError ? seedDefaults : null}
            </div>
          ) : null}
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
              <span className="mt-3 block">{seedDefaults}</span>
            </EmptyState>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Tags}
              title="No matching categories"
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setVisibility('all');
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <DataTable head={['Category', 'Assigned workers', 'Display order', 'Visibility', '']}>
              {filtered.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-slate-50/70">
                  <Td>
                    <div className="flex min-w-0 items-center gap-3 text-start">
                      <CategoryIcon slug={c.slug} iconKey={c.icon} size="sm" />
                      <div className="min-w-0">
                        <p className="break-words font-semibold text-ink">{c.name}</p>
                        <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
                          {c.nameUr ? (
                            <span dir="rtl" lang="ur">
                              {c.nameUr}
                            </span>
                          ) : null}
                          <span className="break-all" dir="ltr">
                            /{c.slug}
                          </span>
                        </p>
                      </div>
                    </div>
                  </Td>
                  <Td className="tabular-nums">{counts.get(c.id) ?? '—'}</Td>
                  <Td className="tabular-nums text-ink-muted">{c.sortOrder}</Td>
                  <Td>
                    <Pill tone={c.isActive ? 'green' : 'slate'}>
                      {c.isActive ? 'Visible' : 'Hidden'}
                    </Pill>
                  </Td>
                  <Td className="text-end">
                    <div className="inline-flex flex-nowrap items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="px-2.5"
                        aria-label={`Edit ${c.name}`}
                        onClick={() => {
                          setEditing(c);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="px-2.5"
                        aria-label={`${c.isActive ? 'Hide' : 'Show'} ${c.name}`}
                        disabled={toggle.isPending}
                        onClick={() => {
                          toggle.mutate(c);
                        }}
                      >
                        {c.isActive ? (
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {c.isActive ? 'Hide' : 'Show'}
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </DataTable>
          )}
        </Panel>
        <Panel title="Worker coverage" subtitle="Worker assignments across visible categories">
          {analytics.isPending ? (
            <TableSkeleton rows={3} />
          ) : analytics.isError ? (
            <FormAlert>{errorText(analytics.error)}</FormAlert>
          ) : (
            <HBars
              title="Workers per visible category"
              color={SERIES.aqua}
              empty="No visible categories yet"
              items={analytics.data.workersByCategory.map((c) => ({
                label: c.name,
                value: c.workers,
              }))}
            />
          )}
        </Panel>
      </div>
      {editing ? (
        <CategoryModal
          category={editing === 'new' ? null : editing}
          nextOrder={nextOrder}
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

type CategoryForm = z.infer<typeof categoryFormSchema>;

function CategoryModal({
  category,
  nextOrder,
  onClose,
  onDone,
}: {
  category: AdminCategory | null;
  nextOrder: number;
  onClose: () => void;
  onDone: () => void;
}) {
  const formId = useId();
  const { register, handleSubmit, setValue, setError, control, formState } = useForm<CategoryForm>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: category?.name ?? '',
      nameUr: category?.nameUr ?? '',
      slug: category?.slug ?? '',
      icon: category?.icon ?? '',
      sortOrder: category?.sortOrder ?? nextOrder,
    },
  });
  const [name, slug, iconKey] = useWatch({ control, name: ['name', 'slug', 'icon'] });
  const save = useMutation({
    mutationFn: ({ nameUr, icon, ...rest }: CategoryForm) => {
      const body = {
        ...rest,
        ...(category || nameUr ? { nameUr } : {}),
        ...(category || icon ? { icon } : {}),
      };
      return category
        ? api.patch(`/admin/categories/${category.id}`, body)
        : api.post('/admin/categories', body);
    },
    onSuccess: onDone,
    onError: (e) => {
      applyServerErrors(e, setError, ['name', 'nameUr', 'slug', 'icon', 'sortOrder']);
    },
  });
  return (
    <Modal
      title={category ? 'Edit category' : 'New category'}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button form={formId} size="sm" type="submit" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save category'}
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={(e) => {
          void handleSubmit((v) => {
            save.mutate(v);
          })(e);
        }}
        className="space-y-4"
      >
        {save.isError ? <FormAlert>{errorText(save.error)}</FormAlert> : null}
        <div className="flex items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50/50 px-3 py-3">
          <CategoryIcon slug={slug} iconKey={iconKey} size="sm" />
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold text-ink">
              {name.trim() || 'Category preview'}
            </p>
            {slug ? (
              <p className="break-all text-xs text-ink-muted" dir="ltr">
                /{slug}
              </p>
            ) : null}
          </div>
        </div>
        <Field id="cat-name" label="Name (English)" error={formState.errors.name?.message} required>
          <Input
            id="cat-name"
            maxLength={60}
            {...register('name', {
              onChange: (e: ChangeEvent<HTMLInputElement>) => {
                if (!category && !formState.dirtyFields.slug) {
                  setValue('slug', slugify(e.target.value));
                }
              },
            })}
          />
        </Field>
        <Field id="cat-ur" label="Name (Urdu)" error={formState.errors.nameUr?.message}>
          <Input id="cat-ur" dir="rtl" lang="ur" maxLength={60} {...register('nameUr')} />
        </Field>
        <Field id="cat-slug" label="URL slug" error={formState.errors.slug?.message} required>
          <Input id="cat-slug" dir="ltr" readOnly={Boolean(category)} {...register('slug')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="cat-icon" label="Icon" error={formState.errors.icon?.message}>
            <Select id="cat-icon" {...register('icon')}>
              <option value="">Default</option>
              {category?.icon &&
              !CATEGORY_ICON_CHOICES.some((choice) => choice.value === category.icon) ? (
                <option value={category.icon}>{category.icon}</option>
              ) : null}
              {CATEGORY_ICON_CHOICES.map((choice) => (
                <option key={choice.value} value={choice.value}>
                  {choice.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            id="cat-order"
            label="Display order"
            hint="Lower numbers show first."
            error={formState.errors.sortOrder?.message}
          >
            <Input
              id="cat-order"
              type="number"
              min={0}
              max={1000}
              {...register('sortOrder', { valueAsNumber: true })}
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
