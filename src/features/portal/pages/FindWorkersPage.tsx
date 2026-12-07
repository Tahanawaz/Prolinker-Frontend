import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, MapPin, Search, Star, UserSearch } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { siteConfig } from '@/config/site';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { useFeedback } from '@/components/app/feedbackContext';
import { errorText, useDebounced } from '@/components/app/hooks';
import {
  Avatar,
  EmptyState,
  FilterSelect,
  Modal,
  Pagination,
  Panel,
  PageHeader,
  SearchField,
  Skeleton,
  Toolbar,
} from '@/components/app/ui';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import type { Category, Paginated, PublicWorker } from '@/types/api';

const inFuture = (v: string) => new Date(v).getTime() > Date.now() || 'Choose a time in the future';

interface BookForm {
  categoryId: string;
  description: string;
  address: string;
  when: string;
}

function BookModal({
  worker,
  categories,
  onClose,
}: {
  worker: PublicWorker;
  categories: Category[];
  onClose: () => void;
}) {
  const { toast } = useFeedback();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const options = categories.filter((c) => worker.categoryIds.includes(c.id));
  const { register, handleSubmit, formState } = useForm<BookForm>({
    defaultValues: { categoryId: options[0]?.id ?? '' },
  });
  const book = useMutation({
    mutationFn: (v: BookForm) =>
      api.post('/bookings', {
        workerId: worker.id,
        categoryId: v.categoryId,
        description: v.description.trim(),
        address: v.address.trim(),
        scheduledAt: new Date(v.when).toISOString(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['bookings'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast('Booking request sent');
      onClose();
      void navigate('/dashboard/bookings');
    },
    onError: (e) => {
      toast(errorText(e), 'error');
    },
  });
  return (
    <Modal title={`Book ${worker.fullName}`} onClose={onClose}>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          void handleSubmit((v) => {
            book.mutate(v);
          })(e);
        }}
        noValidate
      >
        <Field id="bk-cat" label="Service" error={formState.errors.categoryId?.message} required>
          <FilterSelect id="bk-cat" {...register('categoryId', { required: 'Choose a service' })}>
            {options.length === 0 ? <option value="">No services listed</option> : null}
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </FilterSelect>
        </Field>
        <Field
          id="bk-desc"
          label="What do you need done?"
          error={formState.errors.description?.message}
          required
        >
          <Textarea
            id="bk-desc"
            rows={3}
            {...register('description', {
              required: 'Describe the job',
              minLength: { value: 10, message: 'At least 10 characters' },
            })}
          />
        </Field>
        <Field id="bk-addr" label="Address" error={formState.errors.address?.message} required>
          <Input
            id="bk-addr"
            {...register('address', {
              required: 'Enter the address',
              minLength: { value: 5, message: 'Too short' },
            })}
          />
        </Field>
        <Field id="bk-when" label="When" error={formState.errors.when?.message} required>
          <Input
            id="bk-when"
            type="datetime-local"
            {...register('when', { required: 'Choose a time', validate: inFuture })}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={book.isPending || options.length === 0}>
            {book.isPending ? 'Sending…' : 'Send request'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function FindWorkersPage() {
  const [q, setQ] = useState('');
  const [params] = useSearchParams();
  const [categoryId, setCategoryId] = useState(params.get('category') ?? '');
  const [city, setCity] = useState('');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<PublicWorker | null>(null);
  const dq = useDebounced(q, 300);

  const cats = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get<Category[]>('/categories'),
    staleTime: 300_000,
  });
  const workers = useQuery({
    queryKey: ['workers', dq, categoryId, city, page],
    queryFn: () =>
      api.get<Paginated<PublicWorker>>('/workers', {
        params: {
          page,
          pageSize: 12,
          ...(dq ? { q: dq } : {}),
          ...(categoryId ? { categoryId } : {}),
          ...(city ? { city } : {}),
        },
      }),
    placeholderData: (prev) => prev,
  });
  const categories = cats.data ?? [];

  return (
    <>
      <PageHeader title="Find workers" subtitle="Verified professionals near you" />
      <Toolbar>
        <SearchField
          className="!w-64"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Search by skill or name"
          aria-label="Search workers"
        />
        <FilterSelect
          className="!w-44"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          aria-label="Category"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect
          className="!w-40"
          value={city}
          onChange={(e) => {
            setCity(e.target.value);
            setPage(1);
          }}
          aria-label="City"
        >
          <option value="">All cities</option>
          {siteConfig.cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </FilterSelect>
      </Toolbar>
      {workers.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : workers.isError ? (
        <Panel>
          <EmptyState icon={Search} title="Couldn't load workers">
            {errorText(workers.error)}
          </EmptyState>
        </Panel>
      ) : workers.data.items.length === 0 ? (
        <Panel>
          <EmptyState icon={UserSearch} title="No workers found">
            Try another category or city. Workers appear here once an admin verifies them.
          </EmptyState>
        </Panel>
      ) : (
        <>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {workers.data.items.map((w) => (
              <li
                key={w.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start gap-3">
                  <Avatar name={w.fullName} src={w.avatarUrl} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1 truncate text-sm font-semibold text-ink">
                      {w.fullName}
                      {w.tevtaCertified ? (
                        <BadgeCheck
                          className="h-4 w-4 shrink-0 text-brand-600"
                          aria-label="TEVTA certified"
                        />
                      ) : null}
                    </p>
                    <p className="flex items-center gap-1 text-xs text-ink-muted">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {w.city ?? 'Pakistan'}
                    </p>
                  </div>
                  <span className="flex items-center gap-1 text-xs font-semibold text-ink">
                    <Star
                      className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                      aria-hidden="true"
                    />
                    {w.avgRating.toFixed(1)}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-[13px] text-ink-soft">
                  {w.bio ?? w.skills.join(', ')}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {w.skills.slice(0, 4).map((s) => (
                    <span
                      key={s}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-ink-soft"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex items-center justify-between pt-4">
                  <span className="text-xs text-ink-muted">
                    {w.experienceYears} yrs ·{' '}
                    {w.hourlyRate ? `${formatPKR(w.hourlyRate)}/hr` : 'Quote on request'}
                  </span>
                  <Button
                    size="sm"
                    onClick={() => {
                      setTarget(w);
                    }}
                    disabled={!w.isAvailable}
                  >
                    {w.isAvailable ? 'Book' : 'Unavailable'}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <Pagination
            page={workers.data.page}
            pageSize={workers.data.pageSize}
            total={workers.data.total}
            onPage={setPage}
          />
        </>
      )}
      {target ? (
        <BookModal
          worker={target}
          categories={categories}
          onClose={() => {
            setTarget(null);
          }}
        />
      ) : null}
    </>
  );
}
