'use client';

import { Tray } from '@phosphor-icons/react/ssr';
import { FormSection } from '@/components/form/FormSection';
import { RequestList } from '@/components/requests/RequestList';
import { PageLink } from '@/components/session/PageLink';
import { useStockRequests } from '@/components/session/SessionProvider';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { LOW_DAYS, daysLeft, isLow } from '@/lib/data/customerAppRules';
import { formatNumber } from '@/lib/format';
import type { MaterialLine } from '@/types/customerApp';
import { useCustomerParts } from '../useCustomerParts';
import type { LiveCustomer } from './useCustomerPage';

const COLUMNS: DataTableColumn<MaterialLine>[] = [
  {
    key: 'name',
    header: 'Material',
    render: (m) => (
      <span className="block">
        <PageLink href={`/products/${m.productId}`} quiet>
          {m.name}
        </PageLink>
        <span className="block text-[11px] font-normal text-muted">{m.unit}</span>
      </span>
    ),
  },
  {
    key: 'inHand',
    phone: 'field',
    header: 'Left',
    width: '13%',
    numeric: true,
    render: (m) => <span className="font-semibold">{formatNumber(m.inHand)}</span>,
  },
  {
    key: 'used',
    phone: 'field',
    header: 'Used, 30 days',
    width: '17%',
    numeric: true,
    render: (m) => formatNumber(m.used),
  },
  {
    key: 'days',
    phone: 'field',
    header: 'Lasts',
    width: '15%',
    numeric: true,
    render: (m) => `${formatNumber(daysLeft(m))} ${daysLeft(m) === 1 ? 'day' : 'days'}`,
  },
  {
    key: 'status',
    phone: 'aside',
    header: 'Status',
    width: '17%',
    render: (m) =>
      isLow(m) ? (
        <Chip dot variant="warning">
          {m.inHand === 0 ? 'Run out' : 'Running low'}
        </Chip>
      ) : (
        <Chip dot variant="neutral">
          Enough
        </Chip>
      ),
  },
];

/**
 * The stock this customer asked for, to send or decline, and what they have left of each
 * material. They ask in the customer app; nobody here asks them to restock.
 */
export function MaterialsTab({ live }: { live: LiveCustomer }) {
  const { materials, customer } = live;
  const { sales } = useCustomerParts();
  const requests = useStockRequests().filter((r) => r.sourceId === customer.id);
  const rows = [...materials].sort((a, b) => daysLeft(a) - daysLeft(b));

  return (
    <div className="grid gap-[23px] phone:gap-3.5">
      {sales && (
        <FormSection
          title="Stock requests"
          description="What they asked for in the customer app. Send stock makes an order of it."
        >
          <RequestList
            requests={requests}
            empty={
              <EmptyState
                as="h3"
                icon={Tray}
                title="No stock requests"
                description={`When ${customer.name} asks for stock, it shows here.`}
              />
            }
          />
        </FormSection>
      )}
      <FormSection
        title="Housekeeping materials"
        description={`Counted in the customer app. Less than ${LOW_DAYS} days left shows as running low.`}
      >
        <DataTable
          columns={COLUMNS}
          rows={rows}
          rowSize="airy"
          getRowId={(m) => m.productId}
          caption={`Materials at ${customer.name}, the soonest to run out first`}
          empty={
            <p className="py-8 text-center text-[13px] text-muted">
              Nothing counted yet. They count their stock in the customer app.
            </p>
          }
        />
      </FormSection>
    </div>
  );
}
