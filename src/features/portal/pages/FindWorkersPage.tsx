import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, MapPin, Search, Star, UserSearch } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { siteConfig } from '@/config/site';
import { Button } from '@/components/ui/Button';
import { errorText, useDebounced } from '@/components/app/hooks';
import {
  Avatar,
  EmptyState,
  FilterSelect,
  Pagination,
  Panel,
  PageHeader,
  SearchField,
  Skeleton,
  Toolbar,
} from '@/components/app/ui';
import { BookModal } from '@/features/portal/BookModal';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import type { Category, Paginated, PublicWorker } from '@/types/api';

export default function FindWorkersPage() {
  const [q, setQ] = useState('');
  const [params] = useSearchParams();
  const [categoryId, setCategoryId] = useState(params.get('category') ?? '');
  const [city, setCity] = useState('');
  const [minRating, setMinRating] = useState('');
  const [maxRate, setMaxRate] = useState('');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<PublicWorker | null>(null);
  const dq = useDebounced(q, 300);

  const cats = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get<Category[]>('/categories'),
    staleTime: 300_000,
  });
  const workers = useQuery({
    queryKey: ['workers', dq, categoryId, city, minRating, maxRate, page],
    queryFn: () =>
      api.get<Paginated<PublicWorker>>('/workers', {
        params: {
          page,
          pageSize: 12,
          ...(dq ? { q: dq } : {}),
          ...(categoryId ? { categoryId } : {}),
          ...(city ? { city } : {}),
          ...(minRating ? { minRating } : {}),
          ...(maxRate ? { maxRate } : {}),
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
        <FilterSelect
          className="!w-36"
          value={minRating}
          onChange={(e) => {
            setMinRating(e.target.value);
            setPage(1);
          }}
          aria-label="Minimum rating"
        >
          <option value="">Any rating</option>
          <option value="4">4★ and up</option>
          <option value="3">3★ and up</option>
        </FilterSelect>
        <FilterSelect
          className="!w-40"
          value={maxRate}
          onChange={(e) => {
            setMaxRate(e.target.value);
            setPage(1);
          }}
          aria-label="Maximum hourly rate"
        >
          <option value="">Any price</option>
          {[500, 1000, 2000, 5000].map((rate) => (
            <option key={rate} value={rate}>
              Up to {formatPKR(rate)}/hr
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
                      <Link to={`/dashboard/find/${w.id}`} className="truncate hover:underline">
                        {w.fullName}
                      </Link>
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
