'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { Check, EnvelopeSimple, MapPin, Phone } from '@phosphor-icons/react/ssr';
import { useCustomerParts } from '@/components/customers/useCustomerParts';
import { FormSection } from '@/components/form/FormSection';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { useDrivers, useSession } from '@/components/session/SessionProvider';
import { Avatar, initialsOf } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import { PAYMENT_METHOD_LABELS, canReturn } from '@/lib/data/orderRules';
import { formatINR, formatNumber } from '@/lib/format';
import { FOCUS_RING } from '@/lib/ui';
import type { PageMeta } from '@/config/pages';
import type { OrderDetail, OrderEvent, OrderLine, OrderStep } from '@/types/order';
import { PAYMENT_CHIP, STATUS_CHIP } from './labels';

const ITEM_COLUMNS: DataTableColumn<OrderLine>[] = [
  {
    key: 'product',
    header: 'Product',
    render: (line) => (
      <span className="flex items-center gap-3">
        <Avatar
          name={line.name}
          initials={initialsOf(line.name)}
          size={40}
          tone="white"
          aria-hidden
        />
        <span className="min-w-0">
          <span className="font-semibold text-ink">{line.name}</span>
          {line.unit && <span className="text-[11px] text-muted">{` · ${line.unit}`}</span>}
        </span>
      </span>
    ),
  },
  { key: 'sku', phone: 'plain', header: 'SKU', width: '17%', render: (line) => line.sku },
  {
    key: 'quantity',
    phone: 'field',
    header: 'Qty',
    width: '10%',
    numeric: true,
    render: (line) => formatNumber(line.quantity),
  },
  {
    key: 'price',
    phone: 'field',
    header: 'Price',
    width: '11%',
    numeric: true,
    render: (line) => formatINR(line.price),
  },
  {
    key: 'total',
    phone: 'aside',
    header: 'Total',
    width: '13%',
    numeric: true,
    render: (line) => formatINR(line.total),
  },
];

const STEPS: { step: OrderStep; label: string }[] = [
  { step: 'placed', label: 'Order placed' },
  { step: 'invoiced', label: 'Invoice sent' },
  { step: 'packed', label: 'Packed' },
  { step: 'dispatched', label: 'Out for delivery' },
  { step: 'delivered', label: 'Delivered' },
];

export interface OrderDetailViewProps {
  order: OrderDetail;
  meta: PageMeta;
  /** The delivery slot chosen when the order was created; default: the first open one. */
  slotId?: string;
}

/**
 * Order detail (08-order-detail). Packing is in memory (SessionProvider): Assign and mark
 * packed needs a delivery executive and a slot, then the order shows as Packed here, in the
 * Orders list, on Overview and in the rail badge until the page is reloaded.
 */
export function OrderDetailView({ order, meta, slotId: chosenSlot }: OrderDetailViewProps) {
  const { calls } = useCustomerParts();
  const { baseline, changes, packOrder } = useSession();
  const drivers = useDrivers();
  const { toast } = useToast();
  const packedHere = changes.packed[order.id];
  const status = packedHere ? 'packed' : order.status;
  const canPack = status === 'to-pack';

  const [driverId, setDriverId] = useState('');
  const [slotId, setSlotId] = useState(chosenSlot ?? baseline.slots[0]?.id ?? '');
  const [errors, setErrors] = useState<{ driver?: string; slot?: string }>({});
  const driverRef = useRef<HTMLButtonElement>(null);
  const slotRef = useRef<HTMLButtonElement>(null);

  const events: Partial<Record<OrderStep, OrderEvent>> = { ...order.events };
  if (packedHere) {
    const driver = drivers.find((d) => d.id === packedHere.driverId)?.name ?? '';
    const slot = baseline.slots.find((s) => s.id === packedHere.slotId)?.label ?? '';
    events.packed = { at: baseline.packedAt, detail: `${driver} · ${slot}` };
  }
  const steps = order.events.returned
    ? [...STEPS, { step: 'returned' as const, label: 'Returned' }]
    : STEPS;

  function validate() {
    const next = {
      driver: driverId ? undefined : 'Choose a delivery executive.',
      slot: slotId ? undefined : 'Choose a delivery slot.',
    };
    setErrors(next);
    return next;
  }

  function pack() {
    const found = validate();
    if (found.driver || found.slot) {
      (found.driver ? driverRef : slotRef).current?.focus();
      return;
    }
    // TODO(api): send the dispatch to the orders API. In memory until then.
    packOrder({
      id: order.id,
      driverId,
      slotId,
      items: order.lines.map(({ productId, quantity }) => ({ productId, quantity })),
    });
    toast({ title: 'Order marked as packed' });
  }

  /** Header button: packs only when the dispatch fields are filled, else goes to them. */
  function headerPack() {
    if (!driverId) driverRef.current?.focus();
    else if (!slotId) slotRef.current?.focus();
    else pack();
  }

  const chip = STATUS_CHIP[status];
  const payment = PAYMENT_CHIP[order.payment];
  const c = order.customer;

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
              {canPack && (
                <Button onClick={headerPack}>
                  <Check size={16} weight="bold" aria-hidden />
                  Mark as packed
                </Button>
              )}
            </>
          }
        />
      }
    >
      {/* 08 at 1440, rail open: 755px and 339px columns, 23px apart, cards from y 140. */}
      <div className="@container mt-[3px]">
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-[23px] @min-[900px]:grid-cols-[minmax(0,755fr)_minmax(0,339fr)] phone:gap-3.5">
          <div className="flex min-w-0 flex-col gap-[23px] phone:gap-3.5">
            <FormSection
              title={
                <>
                  Items
                  <span className="font-medium text-muted">{` · ${formatNumber(order.units)} ${order.units === 1 ? 'unit' : 'units'}`}</span>
                </>
              }
              action={
                <Chip dot variant={chip.variant}>
                  {chip.label}
                </Chip>
              }
            >
              <DataTable
                columns={ITEM_COLUMNS}
                rows={order.lines}
                rowSize="roomy"
                minWidth="min-w-[400px]"
                getRowId={(line) => `${line.productId}/${line.sku}`}
                caption={`Items in order ${order.ref}`}
                className="-mx-0"
              />
            </FormSection>

            <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-[23px] @min-[560px]:grid-cols-2 phone:gap-3.5">
              <FormSection title="Timeline">
                <ol className="relative mt-1 ml-[3px] border-l border-line pl-[14px]">
                  {steps.map(({ step, label }) => {
                    const event = events[step];
                    return (
                      <li key={step} className={cn('relative', event ? 'pb-[12px]' : 'pb-[13px]')}>
                        <span
                          aria-hidden
                          className={cn(
                            'absolute top-[4px] -left-[20px] size-[10px] rounded-full',
                            event ? 'bg-ink' : 'bg-control-border',
                          )}
                        />
                        <p
                          className={cn(
                            'text-[13px] leading-4',
                            event ? 'font-semibold text-ink' : 'text-muted',
                          )}
                        >
                          {label}
                          {!event && <span className="sr-only">, not yet</span>}
                        </p>
                        {event && (
                          <p className="text-[11px] leading-[14px] text-muted">
                            {[event.at, event.detail].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </FormSection>

              <FormSection
                title="Payment"
                action={
                  <Chip dot variant={payment.variant}>
                    {payment.label}
                  </Chip>
                }
              >
                <dl className="text-[13px]">
                  <div className="flex h-[43px] items-center justify-between border-b border-line-soft px-2.5">
                    <dt className="text-muted">Payment type</dt>
                    <dd className="font-semibold">{PAYMENT_METHOD_LABELS[order.method]}</dd>
                  </div>
                  {[
                    ['Subtotal', order.subtotal],
                    ['Delivery', order.delivery],
                    [order.gstRate === null ? 'GST' : `GST ${order.gstRate}%`, order.gst],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex h-[43px] items-center justify-between border-b border-line-soft px-2.5"
                    >
                      <dt className="text-muted">{label}</dt>
                      <dd className="tabular-nums">{formatINR(value as number)}</dd>
                    </div>
                  ))}
                  <div className="flex h-[46px] items-center justify-between border-b border-line-soft px-2.5">
                    <dt className="font-semibold">Total</dt>
                    <dd className="text-[17px] font-bold tabular-nums">{formatINR(order.total)}</dd>
                  </div>
                  <div className="flex h-[43px] items-center justify-between border-b border-line-soft px-2.5">
                    <dt className="text-muted">Paid</dt>
                    <dd className="tabular-nums">{formatINR(order.paid)}</dd>
                  </div>
                  <div className="flex h-[43px] items-center justify-between px-2.5">
                    <dt className="text-muted">Returns</dt>
                    <dd>
                      {order.status === 'returned'
                        ? 'Returned'
                        : canReturn(order.method)
                          ? 'Can be returned'
                          : 'Only for UPI orders'}
                    </dd>
                  </div>
                </dl>
                <p className="mt-1 px-2.5 text-[11px] text-muted">
                  Item prices include GST, so the subtotal is the taxable value.
                </p>
              </FormSection>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-[23px] phone:gap-3.5">
            <FormSection
              title="Customer"
              action={
                <Link
                  href={`/customers/${c.id}`}
                  aria-label={`View ${c.name}`}
                  className={cn(
                    'touch-area rounded-sm text-[13px] font-semibold text-link underline underline-offset-[3px] hover:text-ink',
                    FOCUS_RING,
                  )}
                >
                  View
                </Link>
              }
            >
              <div className="flex items-center gap-3">
                <Avatar name={c.name} size={32} tone="ink" aria-hidden />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold">{c.name}</p>
                  <p className="text-[11px] text-muted">
                    {c.kind === 'contract'
                      ? 'Contract customer'
                      : c.kind === 'retail'
                        ? 'Retail customer'
                        : 'Customer'}
                    {` · ${formatNumber(c.orderCount)} ${c.orderCount === 1 ? 'order' : 'orders'}`}
                  </p>
                </div>
              </div>
              <ul className="mt-[14px] flex flex-col gap-[6px] text-[11px] leading-[14px] text-muted">
                {[
                  { icon: EnvelopeSimple, label: 'Email', value: c.email },
                  // As on the customer pages: the number is for the people who call.
                  ...(calls ? [{ icon: Phone, label: 'Phone', value: c.phone }] : []),
                  { icon: MapPin, label: 'Address', value: c.address },
                ].map(({ icon: Icon, label, value }) => (
                  <li key={label} className="flex items-start gap-2">
                    <Icon size={14} weight="duotone" aria-hidden className="shrink-0" />
                    <span className="sr-only">{label}: </span>
                    <span className="min-w-0 break-words">{value ?? 'Not given'}</span>
                  </li>
                ))}
              </ul>
            </FormSection>

            {canPack && (
              <FormSection title="Dispatch">
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    pack();
                  }}
                  className="flex flex-col gap-3"
                >
                  <Field spacing="none" label="Delivery executive" error={errors.driver}>
                    {(p) => (
                      <Select
                        {...p}
                        ref={driverRef}
                        tone="card"
                        value={driverId}
                        onChange={(e) => {
                          setDriverId(e.target.value);
                          if (errors.driver) setErrors((x) => ({ ...x, driver: undefined }));
                        }}
                      >
                        <option value="">Select driver</option>
                        {drivers.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Field spacing="none" label="Delivery slot" error={errors.slot}>
                    {(p) => (
                      <Select
                        {...p}
                        ref={slotRef}
                        tone="card"
                        value={slotId}
                        onChange={(e) => {
                          setSlotId(e.target.value);
                          if (errors.slot) setErrors((x) => ({ ...x, slot: undefined }));
                        }}
                      >
                        <option value="">Select slot</option>
                        {baseline.slots.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <div className="mt-px">
                    <Button type="submit">Assign and mark packed</Button>
                  </div>
                </form>
              </FormSection>
            )}
          </div>
        </div>
      </div>
    </PageFrame>
  );
}
