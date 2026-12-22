'use client';

import { useState } from 'react';
import { BarChart } from '@/components/charts/BarChart';
import { listControlShell } from '@/components/list/controls';
import { Card } from '@/components/ui/Card';
import { Dropdown } from '@/components/ui/Dropdown';
import { formatINR } from '@/lib/format';
import type { FinanceYear } from '@/types/finance';

/** Monthly revenue (17), for this year or an earlier one with a figure for every month. */
export function MonthlyRevenue({ years }: { years: FinanceYear[] }) {
  const [id, setId] = useState(years[0].id);
  const year = years.find((y) => y.id === id) ?? years[0];
  const last = year.months[year.months.length - 1];
  return (
    <Card as="section" aria-labelledby="monthly-revenue-title" className="min-w-0">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="monthly-revenue-title" className="text-[15px] leading-tight font-bold">
            Monthly revenue
          </h2>
          <p className="mt-[3px] text-[11px] text-muted" aria-live="polite">
            {year.note}
          </p>
        </div>
        <Dropdown
          label="Year"
          value={year.id}
          onChange={setId}
          options={years.map((y) => ({ value: y.id, label: y.label }))}
          className={listControlShell('card')}
          triggerClassName="h-full rounded-full pr-[34px] pl-3.5 whitespace-nowrap"
          caretClassName="right-3.5"
        />
      </div>
      <BarChart
        className="mt-[34px]"
        points={year.months.map((m) => ({
          key: m.key,
          label: m.label,
          value: m.revenue,
          tooltip: { title: m.title, value: formatINR(m.revenue) },
        }))}
        summary={`Monthly revenue, ${year.months[0].title} to ${last.title}. Last bar ${formatINR(last.revenue)}.`}
        exploreLabel="Monthly revenue: use the arrow keys to read each month"
        table={{
          caption: `Monthly revenue, ${year.label}`,
          head: ['Month', 'Revenue'],
          rows: year.months.map((m) => [m.title, formatINR(m.revenue)]),
        }}
      />
    </Card>
  );
}
