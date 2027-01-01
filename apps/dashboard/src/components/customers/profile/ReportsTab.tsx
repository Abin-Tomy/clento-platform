'use client';

import { useSearchParams } from 'next/navigation';
import { DownloadSimple } from '@phosphor-icons/react/ssr';
import { BarChart } from '@/components/charts/BarChart';
import { Facts } from '@/components/detail/parts';
import { FormSection } from '@/components/form/FormSection';
import { FilterTabs } from '@/components/list/FilterTabs';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/ui/StatCard';
import { useToast } from '@/components/ui/Toast';
import {
  REPORT_PERIODS,
  REPORT_PERIOD_LABELS,
  TASK_STATUS_LABELS,
  buildReport,
  isLow,
  percent,
  reportToday,
  taskStatus,
  toCsv,
} from '@/lib/data/customerAppRules';
import { formatDate, formatNumber } from '@/lib/format';
import { parseEnum } from '@/lib/list';
import type { ReportPeriod, TaskStatus } from '@/types/customerApp';
import type { LiveCustomer } from './useCustomerPage';

const PERIOD_TEXT: Record<ReportPeriod, string> = {
  daily: 'today so far',
  weekly: 'the last 7 days',
  monthly: 'the last 30 days',
};
const STATUSES: TaskStatus[] = ['completed', 'in-progress', 'pending', 'overdue'];
const show = (share: number | null) => (share === null ? 'None yet' : `${share}%`);

/** Daily, weekly and monthly figures of the cleaning at this customer, to read or download. */
export function ReportsTab({ live }: { live: LiveCustomer }) {
  const params = useSearchParams();
  const { toast } = useToast();
  const { tasks, team, days, materials, tickets, clock, customer } = live;
  const period = parseEnum(params.get('period') ?? undefined, REPORT_PERIODS) ?? 'daily';
  const today = reportToday(tasks, team, clock.today);
  const r = buildReport(days, today, period);
  const raised = tickets.filter((t) => t.createdDate >= r.from && t.createdDate <= r.to);
  const range = r.from === r.to ? formatDate(r.to) : `${formatDate(r.from)} to ${formatDate(r.to)}`;
  const todays = tasks.filter((t) => t.date === clock.today);

  const facts = [
    { label: 'Tasks planned', value: formatNumber(r.planned) },
    { label: 'Tasks done', value: formatNumber(r.done) },
    { label: 'Done on time', value: formatNumber(r.onTime) },
    { label: 'Done late', value: formatNumber(r.done - r.onTime) },
    { label: 'Complaints raised', value: formatNumber(raised.length) },
    { label: 'Materials running low now', value: formatNumber(materials.filter(isLow).length) },
  ];

  function download() {
    const csv = toCsv([
      ['Customer', customer.name],
      ['Report', REPORT_PERIOD_LABELS[period]],
      ['From', r.from],
      ['To', r.to],
      [],
      ...facts.map((f) => [f.label, Number(f.value.replaceAll(',', ''))]),
      ['Attendance %', r.attendance ?? ''],
      [],
      ['Period', 'Planned', 'Done'],
      ...r.bars.map((b) => [b.title, b.planned, b.done]),
      [],
      ['Name', 'Role', 'Tasks done in 30 days', 'On time', 'Sent back', 'Attendance %', 'Rating'],
      ...team.map((p) => [
        p.name,
        p.role,
        p.done,
        p.onTime,
        p.redone,
        p.attendance,
        p.rating.toFixed(1),
      ]),
    ]);
    // The mark at the start tells Excel the file is UTF-8.
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${customer.name.toLowerCase().replaceAll(' ', '-')}-${period}-report-${r.to}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ title: 'Report downloaded', description: link.download });
  }

  return (
    <div className="grid gap-[23px] phone:gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterTabs
          param="period"
          variant="pill"
          aria-label="Report period"
          value={period}
          defaultValue="daily"
          items={REPORT_PERIODS.map((p) => ({ value: p, label: REPORT_PERIOD_LABELS[p] }))}
        />
        <Button variant="secondary" icon={DownloadSimple} onClick={download}>
          Download CSV
        </Button>
      </div>

      <section
        aria-label="Report figures"
        className="grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
      >
        <StatCard
          shape="kpi"
          label="Tasks done"
          value={formatNumber(r.done)}
          footnote={`of ${formatNumber(r.planned)} planned`}
        />
        <StatCard
          shape="kpi"
          label="Completed"
          value={show(percent(r.done, r.planned))}
          footnote="Of the planned tasks"
        />
        <StatCard
          shape="kpi"
          label="On time"
          value={show(percent(r.onTime, r.done))}
          footnote="Of the tasks done"
        />
        <StatCard
          shape="kpi"
          label="Attendance"
          value={show(r.attendance)}
          footnote="Of the team"
        />
      </section>

      <div className="grid items-start gap-[23px] @min-[780px]/content:grid-cols-[minmax(0,1fr)_minmax(0,360px)] phone:gap-3.5">
        {period === 'daily' ? (
          <FormSection title="Today’s tasks" description={range}>
            <Facts
              className="-mt-2"
              items={STATUSES.map((s) => ({
                label: TASK_STATUS_LABELS[s],
                value: formatNumber(todays.filter((t) => taskStatus(t, clock) === s).length),
              }))}
            />
          </FormSection>
        ) : (
          <FormSection
            title={period === 'weekly' ? 'Tasks done each day' : 'Tasks done each week'}
            description={
              period === 'weekly' ? range : `${range}. Each bar is named by its first day.`
            }
          >
            <BarChart
              className="mt-6"
              points={r.bars.map((b) => ({
                key: b.key,
                label: b.label,
                value: b.done,
                tooltip: {
                  title: b.title,
                  value: `${formatNumber(b.done)} of ${formatNumber(b.planned)}`,
                },
              }))}
              summary={`Tasks done at ${customer.name}, ${PERIOD_TEXT[period]}: ${formatNumber(r.done)} of ${formatNumber(r.planned)}.`}
              exploreLabel="Tasks done: use the arrow keys to read each bar"
              table={{
                caption: `Tasks done, ${range}`,
                head: ['Period', 'Done', 'Planned'],
                rows: r.bars.map((b) => [b.title, formatNumber(b.done), formatNumber(b.planned)]),
              }}
            />
          </FormSection>
        )}
        <FormSection title="In figures">
          <Facts className="-mt-2" items={facts} />
        </FormSection>
      </div>
    </div>
  );
}
