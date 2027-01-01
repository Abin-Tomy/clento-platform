'use client';

import { useState } from 'react';
import { Check, Copy, Phone, Truck } from '@phosphor-icons/react/ssr';
import { Facts, TextLink, Timeline, formatAt } from '@/components/detail/parts';
import { useAccount } from '@/components/session/AccountProvider';
import { useSession } from '@/components/session/SessionProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Modal } from '@/components/ui/Modal';
import { ModalPresence } from '@/components/ui/Presence';
import { useToast } from '@/components/ui/Toast';
import { PURCHASE_CHIP } from '@/components/vendors/labels';
import type { LiveVendors } from '@/components/vendors/useVendors';
import { cn } from '@/lib/cn';
import {
  isLate,
  isOpenPurchase,
  purchaseTotal,
  purchaseUnits,
  receiptForPurchase,
} from '@/lib/data/purchaseRules';
import { nextReceiptId } from '@/lib/data/receiptRules';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import type { PurchaseOrder, PurchaseStatus, TrackingEvent } from '@/types/vendor';
import { TransitDialog, UpdateDialog } from './TrackingDialogs';

const STEPS: { status: PurchaseStatus; label: string }[] = [
  { status: 'ordered', label: 'Ordered' },
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'in-transit', label: 'In transit' },
  { status: 'received', label: 'Received' },
];

/** Where the order is, as four steps. */
function Progress({ status }: { status: PurchaseStatus }) {
  const at = STEPS.findIndex((s) => s.status === status);
  return (
    <ol className="mt-4 grid grid-cols-4 gap-1.5" aria-label="Order progress">
      {STEPS.map((s, i) => (
        <li key={s.status} aria-current={i === at ? 'step' : undefined} className="min-w-0">
          <span
            aria-hidden
            className={cn('block h-1.5 rounded-full', i <= at ? 'bg-sky' : 'bg-chip')}
          />
          <span
            className={cn(
              'mt-1.5 block truncate text-[11px]',
              i === at ? 'font-semibold' : 'text-muted',
            )}
          >
            {s.label}
            {i <= at && <span className="sr-only">, done</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * One purchase order: its progress, transit details, tracking and lines, and the next thing to do
 * with it. Receiving it marks its goods receipt received (or makes one), which adds the units to
 * Inventory. Everything stays in this session until the API is there.
 */
export function PurchasePanel({
  order: o,
  live,
  today,
}: {
  order: PurchaseOrder;
  live: LiveVendors;
  today: string;
}) {
  const { baseline, savePurchase, saveReceipt } = useSession();
  const { user } = useAccount();
  const { toast } = useToast();
  const [dialog, setDialog] = useState<'transit' | 'update' | 'cancel' | null>(null);

  const vendor = live.vendorById.get(o.vendorId);
  const where = live.locationNames[o.location] ?? o.location;
  const chip = PURCHASE_CHIP[o.status];
  const now = `${baseline.today}T${baseline.now}`;
  const open = isOpenPurchase(o);

  function change(patch: Partial<PurchaseOrder>, event: Omit<TrackingEvent, 'at'>) {
    savePurchase({ ...o, ...patch, events: [...o.events, { at: now, ...event }] });
  }

  function receive() {
    const draft = o.receiptId ? live.receipts.find((r) => r.id === o.receiptId) : undefined;
    const receipt = draft
      ? { ...draft, date: today, status: 'received' as const, receivedBy: user?.name ?? null }
      : receiptForPurchase(o, {
          id: nextReceiptId(live.receipts),
          vendorName: vendor?.name ?? '',
          date: today,
          receivedBy: user?.name ?? null,
        });
    saveReceipt(receipt);
    change({ status: 'received', receiptId: receipt.id }, { title: 'Delivered', place: where });
    toast({
      title: `${o.id} received`,
      description: `${formatNumber(purchaseUnits(o.lines))} units added to ${where}. Receipt ${receipt.id}.`,
    });
  }

  async function copyTracking() {
    try {
      await navigator.clipboard.writeText(o.transit?.trackingNo ?? '');
      toast({ title: 'Tracking number copied' });
    } catch {
      toast({ title: 'Could not copy', description: 'Select it and copy.', variant: 'error' });
    }
  }

  return (
    <Card
      fill
      as="aside"
      aria-labelledby="purchase-panel-title"
      className="min-w-0 pt-[32px] pb-[26px] @min-[960px]:max-h-full @min-[960px]:self-start"
    >
      <CardBody className="pane-enter">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="purchase-panel-title"
              className="text-[26px] leading-[33px] font-bold tracking-[-0.03em]"
            >
              {o.id}
            </h2>
            <p className="text-[11px] text-muted">
              {vendor ? (
                <TextLink href={`/vendors/${vendor.id}`}>{vendor.name}</TextLink>
              ) : (
                o.vendorId
              )}
              {` · to ${where}`}
            </p>
          </div>
          <Chip dot variant={chip.variant} className="mt-[6px]">
            {chip.label}
          </Chip>
        </div>

        {o.status !== 'cancelled' && <Progress status={o.status} />}

        {open && (
          <div className="mt-4 flex flex-wrap gap-2">
            {o.status === 'ordered' && (
              <Button
                size="sm"
                onClick={() => {
                  change({ status: 'confirmed' }, { title: 'Order confirmed' });
                  toast({ title: `${o.id} confirmed` });
                }}
              >
                <Check size={14} weight="bold" aria-hidden />
                Vendor confirmed
              </Button>
            )}
            {o.status === 'confirmed' && (
              <Button size="sm" icon={Truck} onClick={() => setDialog('transit')}>
                Add transit details
              </Button>
            )}
            {o.status === 'in-transit' && (
              <>
                <Button size="sm" onClick={receive}>
                  <Check size={14} weight="bold" aria-hidden />
                  Receive goods
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setDialog('update')}>
                  Add tracking update
                </Button>
              </>
            )}
            <Button size="sm" variant="ghost" onClick={() => setDialog('cancel')}>
              Cancel order
            </Button>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-3">
          <h3 className="text-[13px] font-semibold">Transit</h3>
          {o.status === 'in-transit' && (
            <Button size="sm" variant="ghost" onClick={() => setDialog('transit')}>
              Edit
            </Button>
          )}
        </div>
        <Facts
          items={[
            { label: 'Ordered', value: formatDate(o.orderedOn) },
            {
              label: o.status === 'received' ? 'Was expected' : 'Expected',
              value: (
                <>
                  {formatDate(o.expectedOn)}
                  {isLate(o, today) && <span className="ml-1.5 text-status-red">Late</span>}
                </>
              ),
            },
            ...(o.transit
              ? [
                  { label: 'Carrier', value: o.transit.carrier },
                  {
                    label: 'Tracking no.',
                    value: o.transit.trackingNo ? (
                      <span className="flex items-center justify-end gap-1">
                        {o.transit.trackingNo}
                        <IconButton
                          size="sm"
                          variant="ghost"
                          icon={Copy}
                          aria-label="Copy the tracking number"
                          className="-my-2"
                          onClick={copyTracking}
                        />
                      </span>
                    ) : (
                      ''
                    ),
                  },
                  { label: 'Delivery person', value: o.transit.driver },
                  { label: 'Vehicle', value: o.transit.vehicle },
                  {
                    label: 'Phone',
                    value: o.transit.phone ? (
                      <a
                        href={`tel:${o.transit.phone.replace(/\s/g, '')}`}
                        className="touch-area inline-flex items-center gap-1.5 hover:underline"
                      >
                        <Phone size={14} weight="duotone" aria-hidden />
                        {o.transit.phone}
                      </a>
                    ) : (
                      ''
                    ),
                  },
                ]
              : []),
          ]}
        />
        {!o.transit && open && (
          <p className="mt-1 text-[11px] text-muted">
            The carrier and tracking number show here once the vendor sends the goods.
          </p>
        )}

        <h3 className="mt-5 mb-2.5 text-[13px] font-semibold">Tracking</h3>
        <Timeline
          items={[...o.events].reverse().map((e, i) => ({
            key: `${e.at}-${i}`,
            title: e.title,
            detail: [formatAt(e.at), e.place].filter(Boolean).join(' · '),
          }))}
        />

        <h3 className="mt-5 text-[13px] font-semibold">Products</h3>
        <ul className="mt-1">
          {o.lines.map((line) => {
            const product = live.productById.get(line.productId);
            return (
              <li
                key={line.productId}
                className="flex min-h-[43px] items-center justify-between gap-3 border-b border-line-soft py-1.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs leading-4 font-semibold">
                    {product?.name ?? line.productId}
                  </p>
                  <p className="text-[11px] leading-[14px] text-muted">
                    {formatNumber(line.quantity)} × {formatINR(line.cost)}
                  </p>
                </div>
                <span className="text-xs font-bold tabular-nums">
                  {formatINR(line.quantity * line.cost)}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2.5 flex justify-between text-[13px] font-bold">
          <span>Total</span>
          <span className="tabular-nums">{formatINR(purchaseTotal(o.lines))}</span>
        </p>
        {o.receiptId && (
          <p className="mt-3 text-[11px] text-muted">
            Goods receipt{' '}
            <TextLink href={`/vendors?tab=received&r=${o.receiptId}`}>{o.receiptId}</TextLink>
          </p>
        )}
      </CardBody>

      <ModalPresence open={dialog === 'transit'}>
        <TransitDialog
          order={o}
          onClose={() => setDialog(null)}
          onSave={(transit, expectedOn) => {
            if (o.status === 'in-transit') savePurchase({ ...o, transit, expectedOn });
            else
              change(
                { status: 'in-transit', transit, expectedOn },
                { title: 'Handed to the carrier', place: vendor?.area },
              );
            setDialog(null);
            toast({ title: `${o.id} is on its way` });
          }}
        />
      </ModalPresence>
      <ModalPresence open={dialog === 'update'}>
        <UpdateDialog
          onClose={() => setDialog(null)}
          onSave={(event) => {
            change({}, event);
            setDialog(null);
            toast({ title: 'Tracking updated' });
          }}
        />
      </ModalPresence>
      <Modal
        open={dialog === 'cancel'}
        onClose={() => setDialog(null)}
        title={`Cancel ${o.id}?`}
        description={`Nothing from it will be added to stock. Tell ${vendor?.name ?? 'the vendor'} yourself: no message is sent.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              Keep it
            </Button>
            <Button
              onClick={() => {
                change({ status: 'cancelled' }, { title: 'Order cancelled' });
                setDialog(null);
                toast({ title: `${o.id} cancelled` });
              }}
            >
              Cancel order
            </Button>
          </>
        }
      />
    </Card>
  );
}
