import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Banknote } from 'lucide-react';
import { useState } from 'react';

import { fmtDate } from '@/components/app/hooks';
import { PageHeader, Panel, Td, Toolbar } from '@/components/app/ui';
import { Input } from '@/components/ui/Field';
import { QueryTable } from '@/features/admin/QueryTable';
import { api } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import type { Page, PaymentRecord } from '@/types/finance';

export default function AdminPaymentsPage() {
  const [range, setRange] = useState({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ['admin', 'payments', range, page],
    queryFn: () =>
      api.get<Page<PaymentRecord>>('/admin/payments', {
        params: {
          page,
          pageSize: 20,
          ...(range.from ? { from: range.from } : {}),
          ...(range.to ? { to: range.to } : {}),
        },
      }),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <PageHeader title="Payments" subtitle="Commission earned and worker payouts" />
      <Panel>
        <Toolbar>
          {(['from', 'to'] as const).map((key) => (
            <label key={key} className="flex items-center gap-2 text-[13px] text-ink-muted">
              {key === 'from' ? 'From' : 'To'}
              <Input
                type="date"
                className="!h-11 !w-44 !text-sm"
                value={range[key]}
                onChange={(e) => {
                  setRange({ ...range, [key]: e.target.value });
                  setPage(1);
                }}
              />
            </label>
          ))}
        </Toolbar>
        <QueryTable
          query={list}
          head={['Paid', 'Worker', 'Amount', 'Commission', 'Worker payout', 'To fund']}
          icon={Banknote}
          empty="No payments in this period"
          onPage={setPage}
          row={(p) => (
            <tr key={p.id}>
              <Td className="whitespace-nowrap text-ink-muted">
                {p.paidAt ? fmtDate(p.paidAt) : '—'}
              </Td>
              <Td>{p.workerName ?? '—'}</Td>
              <Td className="tabular-nums">{formatPKR(p.amount)}</Td>
              <Td className="tabular-nums">{formatPKR(p.commission)}</Td>
              <Td className="tabular-nums">{formatPKR(p.workerAmount)}</Td>
              <Td className="tabular-nums text-ink-muted">{formatPKR(p.emergencyFund)}</Td>
            </tr>
          )}
        />
      </Panel>
    </>
  );
}
