import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { useState } from 'react';

import { errorText, fmtDate } from '@/components/app/hooks';
import { EmptyState, Pagination, Panel, Skeleton } from '@/components/app/ui';
import { api } from '@/lib/api';
import type { Page, Review } from '@/types/finance';

export function ReviewList({ workerId }: { workerId: string }) {
  const [page, setPage] = useState(1);
  const reviews = useQuery({
    queryKey: ['reviews', workerId, page],
    queryFn: () =>
      api.get<Page<Review>>(`/workers/${workerId}/reviews`, { params: { page, pageSize: 5 } }),
  });
  return (
    <Panel title="Reviews">
      {reviews.isPending ? (
        <Skeleton className="h-24" />
      ) : reviews.isError ? (
        <p className="text-[13px] text-ink-muted">{errorText(reviews.error)}</p>
      ) : reviews.data.items.length === 0 ? (
        <EmptyState icon={Star} title="No reviews yet">
          Reviews appear after completed jobs.
        </EmptyState>
      ) : (
        <>
          <ul className="divide-y divide-slate-100">
            {reviews.data.items.map((r) => (
              <li key={r.id} className="py-3 first:pt-0">
                <p className="text-amber-500" aria-label={`${r.rating} out of 5`}>
                  {'★'.repeat(r.rating)}
                  <span className="text-slate-300">{'★'.repeat(5 - r.rating)}</span>
                </p>
                <p className="mt-1 text-[13px] text-ink-soft">{r.comment}</p>
                <p className="mt-1 text-xs text-ink-muted">{fmtDate(r.createdAt)}</p>
              </li>
            ))}
          </ul>
          <Pagination
            page={reviews.data.page}
            pageSize={reviews.data.pageSize}
            total={reviews.data.total}
            onPage={setPage}
          />
        </>
      )}
    </Panel>
  );
}
