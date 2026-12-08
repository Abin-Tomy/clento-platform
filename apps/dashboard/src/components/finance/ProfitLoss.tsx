import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { formatINR } from '@/lib/format';
import type { FinancePnlRow } from '@/types/finance';

/** Profit and loss for the 30-day window (17): revenue, the costs, then net profit in bold. */
export function ProfitLoss({
  rows,
  label,
  windowText,
}: {
  rows: FinancePnlRow[];
  label: string;
  windowText: string;
}) {
  const revenue = rows.find((r) => r.key === 'revenue')?.amount ?? 0;
  const costs = rows.filter((r) => r.key !== 'revenue').reduce((s, r) => s + r.amount, 0);
  const net = revenue - costs;
  return (
    <Card as="section" aria-labelledby="pnl-title" className="min-w-0">
      <div className="flex items-center justify-between gap-4">
        <h2 id="pnl-title" className="text-[15px] leading-tight font-bold">
          Profit and loss, {label}
          <span className="sr-only"> ({windowText})</span>
        </h2>
        {/* TODO(finance): download the statement. */}
        <span
          aria-disabled="true"
          className="text-xs font-semibold text-violet-ink underline underline-offset-[3px] opacity-60"
        >
          Download
        </span>
      </div>
      <table className="mt-[22px] w-full border-collapse text-[13px]">
        <caption className="sr-only">Profit and loss, {windowText}</caption>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="h-[43px] border-b border-line-soft">
              <th
                scope="row"
                className={cn(
                  'px-2.5 text-left font-normal',
                  r.key === 'revenue' ? 'font-semibold text-ink' : 'text-muted',
                )}
              >
                {r.label}
              </th>
              <td
                className={cn(
                  'px-2.5 text-right tabular-nums',
                  r.key === 'revenue' && 'font-semibold',
                )}
              >
                {/* Expenses are taken off revenue: a minus sign (U+2212), not a dash. */}
                {r.key === 'revenue' ? formatINR(r.amount) : `−${formatINR(r.amount)}`}
              </td>
            </tr>
          ))}
          <tr className="h-[47px]">
            <th scope="row" className="px-2.5 text-left font-bold">
              Net profit
            </th>
            <td className="px-2.5 text-right font-bold tabular-nums">{formatINR(net)}</td>
          </tr>
        </tbody>
      </table>
    </Card>
  );
}
