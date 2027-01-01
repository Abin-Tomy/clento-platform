import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus } from '@phosphor-icons/react/ssr';
import { DonutChart } from '@/components/charts/DonutChart';
import { LatestInvoices } from '@/components/finance/LatestInvoices';
import { MonthlyRevenue } from '@/components/finance/MonthlyRevenue';
import { ProfitLoss } from '@/components/finance/ProfitLoss';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { getPageMeta } from '@/config/pages';
import { cn } from '@/lib/cn';
import { getFinanceData } from '@/lib/data/finance';
import { FOCUS_RING } from '@/lib/ui';
import { formatDate, formatINR, formatNumber, formatPercent } from '@/lib/format';
import type { PaymentMethod } from '@/types/order';

const meta = getPageMeta('/finance');

export const metadata: Metadata = { title: meta.title };

const METHOD_COLOURS: Record<PaymentMethod, { stroke: string; dot: string }> = {
  cod: { stroke: 'stroke-control-border', dot: 'bg-control-border' },
  upi: { stroke: 'stroke-sky', dot: 'bg-sky' },
  'bank-transfer': { stroke: 'stroke-ink', dot: 'bg-ink' },
  razorpay: { stroke: 'stroke-muted', dot: 'bg-muted' },
};

const signed = (ratio: number) => formatPercent(ratio, { signed: true });

/** 17 at 1440, rail closed. Static: every figure is derived from the mock data at build. */
export default async function FinancePage() {
  const f = await getFinanceData();
  const { label } = f.window;
  const windowText = `${formatDate(f.window.start, 'day')} to ${formatDate(f.window.end)}`;
  const compact = (v: number) => formatINR(v, { compact: true });

  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          actions={
            <>
              <Button href="/finance/invoices/new">
                <Plus size={16} weight="bold" aria-hidden />
                Create invoice
              </Button>
            </>
          }
        />
      }
    >
      <section
        aria-label={`Finance figures, ${windowText}`}
        className="mt-[3px] grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
      >
        <StatCard
          shape="kpi"
          label={`Revenue, ${label}`}
          value={compact(f.revenue.total)}
          delta={signed(f.revenue.delta)}
          footnote={`Services ${compact(f.revenue.services)}\u00a0· Products ${compact(f.revenue.products)}`}
        />
        <StatCard
          shape="kpi"
          label={`Expenses, ${label}`}
          value={compact(f.expenses.total)}
          delta={signed(f.expenses.delta)}
          footnote={`Wages ${compact(f.expenses.wages)}\u00a0· Stock ${compact(f.expenses.stock)}`}
        />
        <StatCard
          shape="kpi"
          label="Net profit"
          value={compact(f.net.amount)}
          delta={signed(f.net.delta)}
          footnote={`${Math.round(f.net.margin * 100)}% margin`}
        />
        <StatCard
          shape="kpi"
          label="Unpaid invoices"
          value={compact(f.unpaid.total)}
          note={`${formatNumber(f.unpaid.overdueCount)} overdue`}
          footnote={`Oldest ${formatNumber(f.unpaid.oldestDays)} days`}
        />
      </section>

      {/* Two equal columns 24px apart, 12px under the figures (17). */}
      <div className="@container mt-3">
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 @min-[960px]:grid-cols-2 phone:gap-3.5">
          <div className="grid min-w-0 gap-6 phone:gap-3.5">
            <MonthlyRevenue years={f.years} />
            <ProfitLoss rows={f.pnl} label={label} windowText={windowText} />
          </div>

          <div className="grid min-w-0 gap-6 phone:gap-3.5">
            <Card as="section" aria-labelledby="invoices-title" className="min-w-0">
              <div className="flex items-center justify-between gap-4">
                <h2 id="invoices-title" className="text-[15px] leading-tight font-bold">
                  Invoices
                </h2>
                <Link
                  href="/finance/invoices"
                  aria-label="View all invoices"
                  className={cn(
                    'touch-area rounded-sm text-xs font-semibold text-link underline underline-offset-[3px] hover:text-ink',
                    FOCUS_RING,
                  )}
                >
                  View all
                </Link>
              </div>
              <LatestInvoices invoices={f.invoices} termsDays={f.termsDays} className="mt-[15px]" />
            </Card>
            <Card as="section" aria-labelledby="methods-title" className="min-w-0">
              <h2 id="methods-title" className="text-[15px] leading-tight font-bold">
                Payment methods
              </h2>
              <DonutChart
                className="mt-[17px]"
                value={compact(f.revenue.total)}
                caption={label.charAt(0).toUpperCase() + label.slice(1)}
                summary={`Revenue ${formatINR(f.revenue.total)}, ${windowText}, by payment method: ${f.methods
                  .map((m) => `${m.label} ${m.percent}%`)
                  .join(', ')}.`}
                slices={f.methods.map((m) => ({
                  key: m.method,
                  label: m.label,
                  percent: m.percent,
                  ...METHOD_COLOURS[m.method],
                }))}
              />
            </Card>
          </div>
        </div>
      </div>
    </PageFrame>
  );
}
