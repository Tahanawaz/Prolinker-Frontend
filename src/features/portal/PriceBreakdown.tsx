import { formatPKR } from '@/lib/format';

/** What the customer pays, and how it is split. The fee is inside the price, not added. */
export function PriceBreakdown({
  amount,
  commission,
  rate,
}: {
  amount: number;
  commission?: number | undefined;
  rate: number;
}) {
  const fee = commission ?? Math.round(amount * rate * 100) / 100;
  const percent = amount > 0 ? Math.round((fee / amount) * 1000) / 10 : rate * 100;
  return (
    <dl className="space-y-1 rounded-xl bg-slate-50 p-3 text-[13px]">
      <Row label="Worker receives" value={formatPKR(amount - fee)} />
      <Row label={`ProLinker commission (${percent}%)`} value={formatPKR(fee)} />
      <div className="flex justify-between border-t border-slate-200 pt-1 font-semibold text-ink">
        <dt>You pay</dt>
        <dd className="tabular-nums">{formatPKR(amount)}</dd>
      </div>
    </dl>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-ink-muted">
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
