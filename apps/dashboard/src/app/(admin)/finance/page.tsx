import type { Metadata } from 'next';
import { CaretDown, FileText, Plus } from '@phosphor-icons/react/ssr';
import { BarChart } from '@/components/charts/BarChart';
import { DonutChart } from '@/components/charts/DonutChart';
import { InvoiceTable } from '@/components/finance/InvoiceTable';
import { ProfitLoss } from '@/components/finance/ProfitLoss';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { getPageMeta } from '@/config/pages';
import { getFinanceData } from '@/lib/data/finance';
import { formatDate, formatINR, formatNumber, formatPercent } from '@/lib/format';
import type { PaymentMethod } from '@/types/order';

const meta = getPageMeta('/finance');

export const metadata: Metadata = { title: meta.title };

const METHOD_COLOURS: Record<PaymentMethod, { stroke: string; dot: string }> = {
  'bank-transfer': { stroke: 'stroke-ink', dot: 'bg-ink' },
  razorpay: { stroke: 'stroke-muted', dot: 'bg-muted' },
  'cash-upi': { stroke: 'stroke-lavender', dot: 'bg-lavender' },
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
              {/* TODO(gst): download the GST report. */}
              <Button variant="secondary" icon={FileText}>
                GST report
              </Button>
              {/* TODO(invoices): the create invoice form. */}
              <Button>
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
        className="mt-[3px] grid grid-cols-2 gap-[23px] lg:grid-cols-4"
      >
        <StatCard
          shape="kpi"
          label={`Revenue, ${label}`}
          value={compact(f.revenue.total)}
          delta={signed(f.revenue.delta)}
          footnote={`Services ${compact(f.revenue.services)} · Products ${compact(f.revenue.products)}`}
        />
        <StatCard
          shape="kpi"
          label={`Expenses, ${label}`}
          value={compact(f.expenses.total)}
          delta={signed(f.expenses.delta)}
          footnote={`Wages ${compact(f.expenses.wages)} · Stock ${compact(f.expenses.stock)}`}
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
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 @min-[960px]:grid-cols-2">
          <div className="grid min-w-0 gap-6">
            <Card as="section" aria-labelledby="monthly-revenue-title" className="min-w-0">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 id="monthly-revenue-title" className="text-[15px] leading-tight font-bold">
                    Monthly revenue
                  </h2>
                  <p className="mt-[3px] text-[11px] text-muted">
                    Last {formatNumber(f.months.length)} months
                  </p>
                </div>
                {/* TODO(finance): choose the year. Only this year's figures exist. */}
                <Button variant="ghost" size="sm" className="bg-white">
                  This year
                  <CaretDown size={12} weight="bold" aria-hidden />
                </Button>
              </div>
              <BarChart
                className="mt-[34px]"
                points={f.months.map((m) => ({
                  key: m.key,
                  label: m.label,
                  value: m.revenue,
                  tooltip: { title: m.title, value: formatINR(m.revenue) },
                }))}
                summary={`Monthly revenue, ${f.months[0].title} to ${label} (${windowText}). Last bar ${formatINR(f.revenue.total)}.`}
                exploreLabel="Monthly revenue: use the arrow keys to read each month"
                table={{
                  caption: 'Monthly revenue',
                  head: ['Month', 'Revenue'],
                  rows: f.months.map((m) => [m.title, formatINR(m.revenue)]),
                }}
              />
            </Card>
            <ProfitLoss rows={f.pnl} label={label} windowText={windowText} />
          </div>

          <div className="grid min-w-0 gap-6">
            <Card as="section" aria-labelledby="invoices-title" className="min-w-0">
              <div className="flex items-center justify-between gap-4">
                <h2 id="invoices-title" className="text-[15px] leading-tight font-bold">
                  Invoices
                </h2>
                {/* TODO(invoices): the full invoice list. */}
                <span
                  aria-disabled="true"
                  className="text-xs font-semibold text-violet-ink underline underline-offset-[3px] opacity-60"
                >
                  View all
                </span>
              </div>
              <InvoiceTable invoices={f.invoices} className="mt-[15px]" />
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
