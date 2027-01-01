'use client';

import { useSearchParams } from 'next/navigation';
import { Tray } from '@phosphor-icons/react/ssr';
import { FilterTabs } from '@/components/list/FilterTabs';
import { RequestList } from '@/components/requests/RequestList';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { REQUEST_TABS, REQUEST_TAB_LABELS } from '@/lib/data/requestRules';
import { formatNumber } from '@/lib/format';
import { parseEnum } from '@/lib/list';
import type { RequestTab, StockRequest } from '@/types/request';

const inTab = (r: StockRequest, tab: RequestTab) => tab === 'all' || r.status === tab;

export function RequestFigures({
  waiting,
  requests,
}: {
  waiting: StockRequest[];
  requests: StockRequest[];
}) {
  const from = (who: StockRequest['from']) => waiting.filter((r) => r.from === who).length;
  const units = waiting.reduce(
    (sum, r) => sum + r.lines.reduce((total, l) => total + l.quantity, 0),
    0,
  );
  return (
    <>
      <StatCard
        shape="kpi"
        label="Waiting"
        value={formatNumber(waiting.length)}
        footnote="To send or decline"
      />
      <StatCard
        shape="kpi"
        label="From customers"
        value={formatNumber(from('customer'))}
        footnote="Waiting now"
      />
      <StatCard
        shape="kpi"
        label="From stores"
        value={formatNumber(from('store'))}
        footnote="Waiting now"
      />
      <StatCard
        shape="kpi"
        label="Units asked for"
        value={formatNumber(units)}
        footnote={`${formatNumber(requests.length - waiting.length)} requests answered`}
      />
    </>
  );
}

/** Inventory, Stock requests: everything the stores and customers ask for. URL state: ?status=. */
export function RequestsCard({ requests }: { requests: StockRequest[] }) {
  const params = useSearchParams();
  const tab = parseEnum(params.get('status') ?? undefined, REQUEST_TABS) ?? 'all';
  return (
    <Card fill as="section" aria-label="Stock requests" className="mt-3 min-w-0">
      <FilterTabs
        param="status"
        aria-label="Stock requests by status"
        value={tab}
        defaultValue="all"
        items={REQUEST_TABS.map((t) => ({
          value: t,
          label: REQUEST_TAB_LABELS[t],
          count: requests.filter((r) => inTab(r, t)).length,
        }))}
      />
      <CardBody className="mt-4">
        <RequestList
          showSource
          requests={requests.filter((r) => inTab(r, tab))}
          empty={
            <EmptyState
              icon={Tray}
              title={tab === 'waiting' ? 'Nothing is waiting' : 'No stock requests here'}
              description="When a store or a customer asks for stock, it shows here to send or decline."
            />
          }
        />
      </CardBody>
    </Card>
  );
}
