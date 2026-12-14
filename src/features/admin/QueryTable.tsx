import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { errorText } from '@/components/app/hooks';
import { DataTable, EmptyState, Pagination, TableSkeleton } from '@/components/app/ui';
import type { Page } from '@/types/finance';

/** A paged admin list with its loading, error and empty states. */
export function QueryTable<T>({
  query,
  head,
  icon,
  empty,
  onPage,
  row,
}: {
  query: { data: Page<T> | undefined; error: unknown };
  head: ReactNode[];
  icon: LucideIcon;
  empty: string;
  onPage: (page: number) => void;
  row: (item: T) => ReactNode;
}) {
  if (query.error) {
    return (
      <EmptyState icon={icon} title="Couldn't load this list">
        {errorText(query.error)}
      </EmptyState>
    );
  }
  if (!query.data) return <TableSkeleton />;
  if (query.data.items.length === 0) return <EmptyState icon={icon} title={empty} />;
  const { items, page, pageSize, total } = query.data;
  return (
    <>
      <DataTable head={head}>{items.map(row)}</DataTable>
      <Pagination page={page} pageSize={pageSize} total={total} onPage={onPage} />
    </>
  );
}
