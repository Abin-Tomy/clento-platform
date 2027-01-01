'use client';

import { useState } from 'react';
import { PaperPlaneTilt, ShoppingCart } from '@phosphor-icons/react/ssr';
import { FormSection } from '@/components/form/FormSection';
import { useCanOpen } from '@/components/session/PageLink';
import { useLiveAvailability } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { ModalPresence } from '@/components/ui/Presence';
import { TableCell } from '@/components/ui/TableCell';
import { missing, suggestProducts, suggestServices } from '@/lib/data/suggestRules';
import { formatINR, formatNumber } from '@/lib/format';
import type { ProductSuggestion, ServiceSuggestion, SuggestProduct } from '@/types/customerApp';
import { useCustomerParts } from '../useCustomerParts';
import { MessageDialog } from './MessageDialog';
import { SUGGESTION_CHIP } from './labels';
import type { LiveCustomer } from './useCustomerPage';

const people = (n: number) => `${formatNumber(n)} ${n === 1 ? 'person' : 'people'}`;

function offerMessage(
  contact: string,
  name: string,
  services: ServiceSuggestion[],
  products: ProductSuggestion[],
): string {
  return [
    `Hello ${contact.split(' ')[0]}, this is Clento.`,
    '',
    `From the details you gave us about ${name}, we suggest:`,
    ...(services.length > 0
      ? [
          '',
          'Services',
          ...services.map((s) => `- ${s.label}: ${people(s.staff)}, ${s.often.toLowerCase()}`),
        ]
      : []),
    ...(products.length > 0
      ? [
          '',
          'Products each month',
          ...products.map((s) => `- ${s.product.name}: ${formatNumber(s.quantity)}`),
        ]
      : []),
    '',
    'Shall we set this up for you?',
  ].join('\n');
}

/**
 * What to offer this customer, worked out from their sign-up answers: services with a crew size,
 * and products with a monthly quantity next to what they really buy. The ticked products go into
 * a new order or a message.
 */
export function SuggestionsTab({
  live,
  products,
}: {
  live: LiveCustomer;
  products: SuggestProduct[];
}) {
  const { customer: c, profile } = live;
  const availability = useLiveAvailability();
  const canOpen = useCanOpen();
  const { calls } = useCustomerParts();
  const services = suggestServices(profile, c.sites);
  const suggested = suggestProducts(profile, products, live.bought);
  const [picked, setPicked] = useState<string[]>(() =>
    suggested.filter((s) => s.state !== 'have').map((s) => s.product.id),
  );
  const [writing, setWriting] = useState(false);

  const inStock = (s: ProductSuggestion) =>
    Math.max(0, availability.get(s.product.id)?.available ?? 0);
  const chosen = suggested.filter((s) => picked.includes(s.product.id));
  // An order takes what is still missing this month, and no more than the warehouse has.
  const lines = chosen
    .map((s) => ({ s, quantity: Math.min(missing(s) || s.quantity, inStock(s)) }))
    .filter((l) => l.quantity > 0);
  const total = lines.reduce((sum, l) => sum + l.quantity * l.s.product.price, 0);
  const newServices = services.filter((s) => s.state !== 'have');

  const columns: DataTableColumn<ProductSuggestion>[] = [
    {
      key: 'product',
      header: 'Product',
      width: '27%',
      render: ({ product: p }) => (
        <TableCell.Product
          title={p.name}
          subtitle={`${p.unit} · ${formatINR(p.price)}`}
          imageSrc={p.image}
          href={canOpen(`/products/${p.id}`) ? `/products/${p.id}` : undefined}
        />
      ),
    },
    {
      key: 'quantity',
      phone: 'field',
      header: 'Needs a month',
      width: '13%',
      numeric: true,
      render: (s) => <span className="font-semibold">{formatNumber(s.quantity)}</span>,
    },
    {
      key: 'bought',
      phone: 'field',
      header: 'Bought, 30 days',
      width: '14%',
      numeric: true,
      render: (s) => formatNumber(s.bought),
    },
    {
      key: 'why',
      phone: 'plain',
      hideBelow: 740,
      header: 'Why',
      render: (s) => (
        <span className="block text-xs leading-4 text-muted">
          {s.why}
          {inStock(s) < missing(s) && (
            <span className="block text-status-amber">
              {inStock(s) === 0
                ? 'Out of stock in our warehouse'
                : `Only ${formatNumber(inStock(s))} in our warehouse`}
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'state',
      phone: 'end',
      header: 'Status',
      width: '14%',
      render: (s) => (
        <Chip dot variant={SUGGESTION_CHIP[s.state].variant}>
          {SUGGESTION_CHIP[s.state].label}
        </Chip>
      ),
    },
  ];

  return (
    <div className="grid gap-[23px] phone:gap-3.5">
      <FormSection
        title="Services"
        description="From their floor area and washrooms, next to the crews at their sites. Costs at our contract rates."
      >
        {services.length === 0 ? (
          <p className="text-[13px] text-muted">
            Add their floor area and washrooms under Business details to see what to offer.
          </p>
        ) : (
          <ul className="grid gap-3 @min-[780px]/content:grid-cols-3">
            {services.map((s) => (
              <li key={s.service} className="flex flex-col rounded-[22px] bg-mist px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[15px] font-bold">{s.label}</h3>
                  <Chip dot variant={SUGGESTION_CHIP[s.state].variant}>
                    {SUGGESTION_CHIP[s.state].label}
                  </Chip>
                </div>
                <p className="mt-2 text-[13px]">
                  <span className="font-semibold">{people(s.staff)}</span>, {s.often.toLowerCase()}
                  {s.now > 0 && <span className="text-muted"> (now {formatNumber(s.now)})</span>}
                </p>
                <p className="text-[13px]">About {formatINR(s.monthly)} a month</p>
                <p className="mt-2 mb-3 text-[11px] leading-4 text-muted">{s.why}</p>
                {s.state !== 'have' && canOpen('/bookings/new') && (
                  <Button
                    size="sm"
                    href={`/bookings/new?customer=${c.id}&service=${s.service}`}
                    className="mt-auto self-start"
                  >
                    Book it
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </FormSection>

      <FormSection
        title="Products"
        description="Monthly quantities from their rooms, people and floor area, next to what they bought."
      >
        <DataTable
          columns={columns}
          rows={suggested}
          rowSize="media"
          selectable
          selectedIds={picked}
          onSelectionChange={setPicked}
          getRowId={(s) => s.product.id}
          getRowLabel={(s) => s.product.name}
          caption={`Products suggested for ${c.name}`}
          empty="Add their floor area, rooms and people under Business details to see quantities."
        />
        {suggested.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
            <p className="mr-auto text-[13px]" aria-live="polite">
              <span className="font-semibold">
                {formatNumber(chosen.length)} {chosen.length === 1 ? 'product' : 'products'} ticked
              </span>
              {total > 0 && <span className="text-muted"> · {formatINR(total)} to order now</span>}
            </p>
            <Button
              variant="secondary"
              icon={PaperPlaneTilt}
              disabled={chosen.length === 0 && newServices.length === 0}
              onClick={() => setWriting(true)}
            >
              Send to customer
            </Button>
            {canOpen('/orders/new') && (
              <Button
                icon={ShoppingCart}
                href={`/orders/new?customer=${c.id}&items=${lines
                  .map((l) => `${l.s.product.id}:${l.quantity}`)
                  .join(',')}`}
                disabled={lines.length === 0}
              >
                Create order
              </Button>
            )}
          </div>
        )}
      </FormSection>

      <ModalPresence open={writing}>
        {writing && (
          <MessageDialog
            title={`Send suggestions to ${c.name}`}
            description="The services they do not have yet, and the ticked products."
            subject="What we suggest for you"
            text={offerMessage(profile.contactName, c.name, newServices, chosen)}
            // The number is for the people who call; without it the message goes by email.
            phone={calls ? live.phone : null}
            email={live.email}
            onClose={() => setWriting(false)}
          />
        )}
      </ModalPresence>
    </div>
  );
}
