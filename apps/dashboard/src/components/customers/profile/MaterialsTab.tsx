'use client';

import { useState } from 'react';
import { BellRinging, ShoppingCart } from '@phosphor-icons/react/ssr';
import { FormSection } from '@/components/form/FormSection';
import { useLiveAvailability, useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { ModalPresence } from '@/components/ui/Presence';
import { TextLink } from '@/components/detail/parts';
import { LOW_DAYS, daysLeft, isLow, restockMessage, topUp } from '@/lib/data/customerAppRules';
import { formatNumber } from '@/lib/format';
import type { MaterialLine } from '@/types/customerApp';
import { MessageDialog } from './MessageDialog';
import type { LiveCustomer } from './useCustomerPage';

const COLUMNS: DataTableColumn<MaterialLine>[] = [
  {
    key: 'name',
    header: 'Material',
    render: (m) => (
      <span className="block">
        <TextLink href={`/products/${m.productId}`} quiet>
          {m.name}
        </TextLink>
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

/** What the customer has left of each material, how long it lasts, and restocking them. */
export function MaterialsTab({ live }: { live: LiveCustomer }) {
  const [writing, setWriting] = useState(false);
  const { baseline, changeCustomerApp } = useSession();
  const availability = useLiveAvailability();
  const { materials, customer, profile, change } = live;
  const low = materials.filter(isLow);
  const rows = [...materials].sort((a, b) => daysLeft(a) - daysLeft(b));
  const items = low
    .map((m) => ({
      id: m.productId,
      quantity: Math.min(topUp(m), Math.max(0, availability.get(m.productId)?.available ?? 0)),
    }))
    .filter((i) => i.quantity > 0);

  return (
    <div className="grid gap-[23px] phone:gap-3.5">
      {low.length > 0 && (
        <section
          aria-label="Running low"
          className="flex flex-wrap items-center gap-3 rounded-[22px] bg-frost px-5 py-4"
        >
          <div className="mr-auto min-w-[220px] flex-1">
            <p className="text-[15px] font-bold">
              {low.length === 1
                ? `${low[0].name} is running low`
                : `${formatNumber(low.length)} materials are running low`}
            </p>
            <p className="text-[11px] text-muted">
              {change.remindedAt
                ? `Reminder written ${change.remindedAt}.`
                : `They have less than ${LOW_DAYS} days left.`}
            </p>
          </div>
          <Button variant="secondary" icon={BellRinging} onClick={() => setWriting(true)}>
            Remind customer
          </Button>
          <Button
            icon={ShoppingCart}
            disabled={items.length === 0}
            href={`/orders/new?customer=${customer.id}&items=${items
              .map((i) => `${i.id}:${i.quantity}`)
              .join(',')}`}
          >
            Create order
          </Button>
        </section>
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
      <ModalPresence open={writing}>
        {writing && (
          <MessageDialog
            title={`Remind ${customer.name}`}
            description="About the materials running low."
            subject="Your housekeeping materials are running low"
            text={restockMessage(profile.contactName, low)}
            phone={live.phone}
            email={live.email}
            onSent={() => changeCustomerApp(customer.id, { remindedAt: baseline.packedAt })}
            onClose={() => setWriting(false)}
          />
        )}
      </ModalPresence>
    </div>
  );
}
