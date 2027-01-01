'use client';

import { useState, type ReactNode } from 'react';
import { Quotes, Truck } from '@phosphor-icons/react/ssr';
import { formatAt } from '@/components/detail/parts';
import { PageLink } from '@/components/session/PageLink';
import { useAccount } from '@/components/session/AccountProvider';
import { useLiveAvailability, useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Chip, type ChipVariant } from '@/components/ui/Chip';
import { ModalPresence } from '@/components/ui/Presence';
import { cn } from '@/lib/cn';
import {
  REQUEST_STATUS_LABELS,
  requestOrderHref,
  requestSourceHref,
  sendable,
} from '@/lib/data/requestRules';
import { formatNumber } from '@/lib/format';
import type { RequestStatus, StockRequest } from '@/types/request';
import { DeclineDialog, SendStockDialog } from './AnswerDialogs';

const STATUS_CHIP: Record<RequestStatus, ChipVariant> = {
  waiting: 'warning',
  sent: 'success',
  declined: 'neutral',
};

const units = (n: number) => `${formatNumber(n)} ${n === 1 ? 'unit' : 'units'}`;

/**
 * Stock requests as they came in, with Send stock and Decline on the ones still waiting. A store
 * is sent its units here; a customer's become an order, which is where Send stock leads. The
 * store manager who asked sees the list without the buttons.
 */
export function RequestList({
  requests,
  showSource = false,
  empty,
}: {
  requests: StockRequest[];
  /** Name the store or customer on each (Inventory lists them all). */
  showSource?: boolean;
  empty: ReactNode;
}) {
  const [answering, setAnswering] = useState<{ id: string; how: 'send' | 'decline' } | null>(null);
  const open = requests.find((r) => r.id === answering?.id);
  const close = () => setAnswering(null);

  if (requests.length === 0) return empty;
  return (
    <>
      <ul>
        {requests.map((r) => (
          <RequestItem
            key={r.id}
            request={r}
            showSource={showSource}
            onSend={() => setAnswering({ id: r.id, how: 'send' })}
            onDecline={() => setAnswering({ id: r.id, how: 'decline' })}
          />
        ))}
      </ul>
      <ModalPresence open={open !== undefined && answering?.how === 'send'}>
        {open && <SendStockDialog request={open} onClose={close} />}
      </ModalPresence>
      <ModalPresence open={open !== undefined && answering?.how === 'decline'}>
        {open && <DeclineDialog request={open} onClose={close} />}
      </ModalPresence>
    </>
  );
}

function RequestItem({
  request: r,
  showSource,
  onSend,
  onDecline,
}: {
  request: StockRequest;
  showSource: boolean;
  onSend: () => void;
  onDecline: () => void;
}) {
  const { freshId } = useSession();
  const { role, permissions } = useAccount();
  const availability = useLiveAvailability();
  const availableOf = (id: string) => availability.get(id)?.available;
  const waiting = r.status === 'waiting';
  // Answering takes stock or makes an order, so it needs that area. Stores only ask.
  const answers =
    waiting &&
    role !== 'store' &&
    permissions.includes(r.from === 'store' ? 'inventory' : 'orders');
  const nothing = r.lines.every((l) => sendable(l, availableOf(l.productId)) === 0);

  return (
    <li
      className={cn(
        'flex flex-wrap items-start gap-x-6 gap-y-3 border-b border-line-soft py-5 first:pt-1 last:border-b-0 last:pb-1',
        r.id === freshId && 'pane-enter',
      )}
    >
      <div className="min-w-0 flex-[1_1_420px] phone:basis-full">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h3 className="text-[15px] font-bold">{r.id}</h3>
          <Chip dot variant={STATUS_CHIP[r.status]}>
            {REQUEST_STATUS_LABELS[r.status]}
          </Chip>
          {showSource && (
            <span className="text-[13px]">
              from <PageLink href={requestSourceHref(r)}>{r.sourceName}</PageLink>
            </span>
          )}
        </div>
        <p className="mt-1 text-[11px] leading-4 text-muted">
          Asked {formatAt(r.at)} by {r.askedBy}
          {r.answeredAt && ` · answered ${formatAt(r.answeredAt)} by ${r.answeredBy}`}
        </p>
        {r.note && (
          <p className="mt-2 flex items-start gap-1.5 text-[13px] leading-[19px]">
            <Quotes size={16} weight="duotone" aria-hidden className="mt-px shrink-0 text-link" />
            <span className="sr-only">They wrote: </span>
            {r.note}
          </p>
        )}
        {r.status === 'declined' && r.reason && (
          <p className="mt-2 text-[13px] leading-[19px]">
            <span className="font-semibold">Declined:</span> {r.reason}
          </p>
        )}

        <ul className="mt-2.5">
          {r.lines.map((l) => {
            const there = Math.max(0, availableOf(l.productId) ?? 0);
            return (
              <li
                key={l.productId}
                className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 border-t border-line-soft py-2 text-[13px]"
              >
                <span className="min-w-0 flex-[1_1_180px]">
                  <span className="font-semibold">{l.name}</span>
                  <span className="ml-2 text-[11px] text-muted">
                    {formatNumber(l.left)} left when asked
                  </span>
                </span>
                <span className="w-[76px] font-bold tabular-nums">{units(l.quantity)}</span>
                <span
                  className={cn(
                    'w-[148px] text-xs',
                    waiting && there < l.quantity ? 'text-status-amber' : 'text-muted',
                  )}
                >
                  {waiting
                    ? `${formatNumber(there)} in the warehouses`
                    : l.sent
                      ? `${formatNumber(l.sent)} sent`
                      : 'Not sent'}
                </span>
              </li>
            );
          })}
        </ul>

        {r.orderId !== null && (
          <p className="mt-1.5 text-xs text-muted">
            Sent with <PageLink href={`/orders/${r.orderId}`}>{`order #${r.orderId}`}</PageLink>
          </p>
        )}
        {r.person && (
          <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-[18px] text-muted">
            <Truck size={16} weight="duotone" aria-hidden className="mt-px shrink-0" />
            <span>
              {r.deliveredAt ? `Delivered ${formatAt(r.deliveredAt)} by ` : 'On the way with '}
              <span className="font-semibold text-ink">{r.person.name}</span>,{' '}
              <a
                href={`tel:${r.person.phone.replace(/\s/g, '')}`}
                className="touch-area whitespace-nowrap hover:underline"
              >
                {r.person.phone}
              </a>
              {r.person.vehicle && `, ${r.person.vehicle}`}
            </span>
          </p>
        )}
      </div>

      {answers && (
        <div className="ml-auto flex flex-col items-end gap-1.5 phone:w-full">
          <div className="flex gap-2 phone:w-full phone:*:flex-1">
            <Button variant="secondary" onClick={onDecline}>
              Decline
            </Button>
            {r.from === 'store' ? (
              <Button onClick={onSend} disabled={nothing}>
                Send stock
              </Button>
            ) : (
              <Button href={requestOrderHref(r, availableOf)} disabled={nothing}>
                Send stock
              </Button>
            )}
          </div>
          {nothing && <p className="text-[11px] text-status-amber">None of it is in stock</p>}
        </div>
      )}
    </li>
  );
}
