'use client';

import { Package } from '@phosphor-icons/react/ssr';
import { useAccount } from '@/components/session/AccountProvider';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { useToast } from '@/components/ui/Toast';
import { RECEIPT_STATUS_LABELS } from '@/lib/data/receiptRules';
import { formatDate, formatNumber } from '@/lib/format';
import type { GoodsReceipt } from '@/types/receipt';

/**
 * The selected receipt (right panel): who it came from, where it went and its lines. A draft
 * can be received here: its lines then go into Inventory's on-hand stock for the session.
 */
export function ReceiptPanel({
  receipt: r,
  productNames,
  locationNames,
  onReceived,
}: {
  receipt: GoodsReceipt;
  productNames: Record<string, { name: string; sku: string; unit: string }>;
  locationNames: Record<string, string>;
  /** After Mark received: closes the panel's sheet on phones. */
  onReceived: () => void;
}) {
  const { saveReceipt } = useSession();
  const { user } = useAccount();
  const { toast } = useToast();

  function receive() {
    saveReceipt({ ...r, status: 'received', receivedBy: user?.name ?? null });
    onReceived();
    toast({
      title: `${r.id} received`,
      description: `${formatNumber(r.units)} units added to ${locationNames[r.location] ?? r.location}.`,
    });
  }

  const facts: [string, string][] = [
    ['Supplier', r.supplierName],
    ['Reference', r.reference],
    ['Date', formatDate(r.date)],
    ['Location', locationNames[r.location] ?? r.location],
    ['Received by', r.receivedBy ?? 'Not received yet'],
  ];

  return (
    <Card
      fill
      as="aside"
      aria-labelledby="receipt-panel-title"
      className="min-w-0 pt-[32px] pb-[26px] @min-[960px]:max-h-full @min-[960px]:self-start"
    >
      <CardBody>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="receipt-panel-title"
              className="text-[26px] leading-[33px] font-bold tracking-[-0.03em]"
            >
              {r.id}
            </h2>
            <p className="text-[11px] text-muted">
              {formatNumber(r.lines.length)} {r.lines.length === 1 ? 'item' : 'items'} ·{' '}
              {formatNumber(r.units)} {r.units === 1 ? 'unit' : 'units'}
            </p>
          </div>
          <Chip dot variant={r.status === 'received' ? 'accent' : 'neutral'} className="mt-[6px]">
            {RECEIPT_STATUS_LABELS[r.status]}
          </Chip>
        </div>

        <dl className="mt-[14px] grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-[7px] text-xs">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="truncate text-right font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        <h3 className="mt-[18px] text-[13px] font-semibold">Lines</h3>
        <ul className="mt-[5px]">
          {r.lines.map((line) => {
            const product = productNames[line.productId];
            return (
              <li
                key={line.productId}
                className="flex min-h-[43px] items-center gap-3 border-b border-line-soft py-1.5 last:border-b-0"
              >
                <Package size={16} weight="duotone" aria-hidden className="ml-px shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs leading-4 font-semibold">
                    {product?.name ?? line.productId}
                  </p>
                  <p className="text-[11px] leading-[14px] text-muted">{product?.sku}</p>
                </div>
                <span className="text-xs font-bold whitespace-nowrap tabular-nums">
                  {formatNumber(line.quantity)}{' '}
                  <span className="font-normal text-muted">{product?.unit}</span>
                </span>
              </li>
            );
          })}
        </ul>

        {r.status === 'draft' && (
          <div className="mt-[18px] flex flex-col gap-2">
            <Button onClick={receive}>Mark received</Button>
            <p className="text-[11px] text-muted">
              Adds these units to {locationNames[r.location] ?? r.location} on Inventory.
            </p>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
