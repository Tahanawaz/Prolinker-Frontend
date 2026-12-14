import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, UserSearch } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router-dom';

import { errorText } from '@/components/app/hooks';
import { Avatar, EmptyState, PageHeader, Panel, Skeleton } from '@/components/app/ui';
import { Button, ButtonLink } from '@/components/ui/Button';
import { BookModal } from '@/features/portal/BookModal';
import { ReviewList } from '@/features/portal/ReviewList';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import type { Category, PublicWorker } from '@/types/api';

export default function WorkerDetailPage() {
  const { id = '' } = useParams();
  const [booking, setBooking] = useState(false);
  const worker = useQuery({
    queryKey: ['worker', id],
    queryFn: () => api.get<PublicWorker>(`/workers/${id}`),
  });
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get<Category[]>('/categories'),
    staleTime: 300_000,
  });

  if (worker.isPending) return <Skeleton className="h-64" />;
  if (worker.isError) {
    return (
      <Panel>
        <EmptyState
          icon={UserSearch}
          title="Worker not available"
          action={<ButtonLink to="/dashboard/find">Back to search</ButtonLink>}
        >
          {errorText(worker.error)}
        </EmptyState>
      </Panel>
    );
  }

  const w = worker.data;
  const services = (categories.data ?? []).filter((c) => w.categoryIds.includes(c.id));
  const facts = [
    ['Rating', `${w.avgRating.toFixed(1)} ★`],
    ['Completed jobs', String(w.totalJobs)],
    ['Experience', `${w.experienceYears} years`],
    ['Rate', w.hourlyRate ? `${formatPKR(w.hourlyRate)}/hr` : 'Quote on request'],
    ['City', w.city ?? 'Pakistan'],
    ['Service area', w.serviceArea ?? '—'],
  ] as const;

  return (
    <>
      <PageHeader
        title={w.fullName}
        subtitle={services.map((c) => c.name).join(', ')}
        actions={
          <Button
            size="sm"
            disabled={!w.isAvailable}
            onClick={() => {
              setBooking(true);
            }}
          >
            {w.isAvailable ? 'Book now' : 'Unavailable'}
          </Button>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <Panel>
          <div className="flex items-center gap-4">
            <Avatar name={w.fullName} src={w.avatarUrl} className="h-16 w-16 !text-lg" />
            {w.tevtaCertified ? (
              <span className="flex items-center gap-1 text-[13px] font-medium text-brand-700">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" /> TEVTA certified
              </span>
            ) : null}
          </div>
          <p className="mt-3 text-[13px] text-ink-soft">{w.bio ?? w.skills.join(', ')}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-ink-muted">{label}</dt>
                <dd className="text-sm font-semibold text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <ReviewList workerId={w.id} />
      </div>
      {booking ? (
        <BookModal
          worker={w}
          categories={categories.data ?? []}
          onClose={() => {
            setBooking(false);
          }}
        />
      ) : null}
    </>
  );
}
