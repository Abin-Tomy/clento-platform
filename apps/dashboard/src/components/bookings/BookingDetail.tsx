'use client';

import { useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Modal } from '@/components/ui/Modal';
import { SERVICE_HOURS, plusHours } from '@/lib/data/assignRules';
import { formatDate, formatINR, formatTime } from '@/lib/format';
import { prefersReducedMotion } from '@/lib/motion';
import { setUrlParams } from '@/lib/url';
import type { BookingRow } from '@/types/booking';
import { CHECK_IN_LABELS, DAY_LABELS, STATUS_CHIP } from './labels';

const MORPH_NAME = 'booking';

/** The booking's card on the board, if enough of it is on screen to grow from or shrink back to. */
function visibleCard(id: string): HTMLElement | null {
  const card = document.querySelector<HTMLElement>(`[data-booking="${CSS.escape(id)}"]`);
  if (!card) return null;
  const r = card.getBoundingClientRect();
  const area = card.closest('.scroll-area')?.getBoundingClientRect();
  const middle = r.top + r.height / 2;
  const inArea = !area || (middle > area.top && middle < area.bottom);
  const onScreen = middle > 0 && middle < window.innerHeight;
  return inArea && onScreen && r.right > 0 && r.left < window.innerWidth ? card : null;
}

/**
 * Which booking's details are open. The URL (?b=) says so, so a link can open them; the state
 * here follows it, and leads it by a moment when the change starts on this page.
 *
 * On the board the card itself grows into the details and shrinks back, so it stays clear which
 * booking is open (a view transition; without support or with reduced motion, a plain dialog).
 */
export function useBookingDetail(urlId: string | null) {
  const [id, setId] = useState(urlId);
  const [seen, setSeen] = useState(urlId);
  const [morphing, setMorphing] = useState(false);
  const latest = useRef(0);
  if (urlId !== seen) {
    setSeen(urlId);
    // On a slow device an earlier change of the URL can arrive while the card is moving.
    if (!morphing) setId(urlId);
  }

  function change(next: string | null, card: HTMLElement | null) {
    if (!card || !document.startViewTransition || prefersReducedMotion()) {
      setId(next);
      setUrlParams({ b: next });
      return;
    }
    const run = ++latest.current;
    const opening = next !== null;
    // One element holds the name at a time: the card before opening, the dialog after it.
    if (opening) card.style.viewTransitionName = MORPH_NAME;
    else flushSync(() => setMorphing(true));
    const transition = document.startViewTransition(() => {
      card.style.viewTransitionName = opening ? '' : MORPH_NAME;
      flushSync(() => {
        setMorphing(true);
        setId(next);
      });
    });
    void transition.finished.finally(() => {
      card.style.viewTransitionName = '';
      if (run !== latest.current) return;
      setMorphing(false);
      setId(new URLSearchParams(window.location.search).get('b'));
    });
    // After the switch: a URL that changed first could open the dialog before the browser has its
    // picture of the card, and both would hold the name.
    void transition.updateCallbackDone.then(() => setUrlParams({ b: next }));
  }

  return {
    id,
    morphing,
    open: (next: string, card?: HTMLElement) => change(next, card ?? null),
    close: () => change(null, id === null ? null : visibleCard(id)),
  };
}

function hours(b: BookingRow): string {
  if (b.status === 'completed' && b.doneAt)
    return `${formatTime(b.startedAt ?? b.startTime)} to ${formatTime(b.doneAt)}`;
  const start = b.startedAt ?? b.startTime;
  return `${formatTime(start)} to ${formatTime(plusHours(start, SERVICE_HOURS[b.service]))}`;
}

/** One booking: when, where, who and how much, with what can be done about it. */
export function BookingDetail({
  booking: b,
  morphing,
  onClose,
}: {
  booking: BookingRow | null;
  morphing: boolean;
  onClose: () => void;
}) {
  const canAssign = b?.status === 'new' && b.day === 'today';
  return (
    <Modal
      open={b !== null}
      onClose={onClose}
      maxWidth={520}
      morphName={morphing ? MORPH_NAME : undefined}
      title={b?.customerName ?? ''}
      description={b ? `${b.serviceLabel}, ${b.ref}` : undefined}
      footer={
        b && (
          <>
            <Button variant="ghost" href={`/complaints/new?booking=${b.id}`}>
              Raise a ticket
            </Button>
            <Button variant="secondary" href={`/customers?c=${b.customerId}`}>
              View customer
            </Button>
            {canAssign && <Button href={`/assign-staff?b=${b.id}`}>Assign staff</Button>}
          </>
        )
      }
    >
      {b && (
        <>
          <div className="flex flex-wrap gap-1.5">
            <Chip dot variant={STATUS_CHIP[b.status].variant}>
              {STATUS_CHIP[b.status].label}
            </Chip>
            {b.urgent && <Chip variant="danger">Urgent</Chip>}
            {b.status === 'in-progress' && b.checkIn && <Chip>{CHECK_IN_LABELS[b.checkIn]}</Chip>}
          </div>
          <dl className="mt-4 grid grid-cols-[104px_1fr] gap-x-4 gap-y-3 leading-5">
            <Row label="When">
              {DAY_LABELS[b.day]}, {formatDate(b.date, 'day')}
              <span className="block text-muted">{hours(b)}</span>
            </Row>
            <Row label="Where">{b.address}</Row>
            <Row label="Staff">
              {b.staff.length > 0
                ? b.staff.map((s) => s.name).join(', ')
                : `Needs ${b.staffNeeded ?? 1} ${(b.staffNeeded ?? 1) === 1 ? 'person' : 'people'}`}
              {b.status === 'new' && b.day === 'tomorrow' && (
                <span className="block text-muted">Staff can be assigned on the day.</span>
              )}
            </Row>
            <Row label="Amount">
              <span className="tabular-nums">{formatINR(b.amount)}</span>
            </Row>
            {b.rating !== null && <Row label="Rating">{b.rating.toFixed(1)} out of 5</Row>}
            {b.notes && (
              <Row label="Notes">
                <span className="whitespace-pre-wrap">{b.notes}</span>
              </Row>
            )}
          </dl>
        </>
      )}
    </Modal>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 font-medium [overflow-wrap:anywhere]">{children}</dd>
    </>
  );
}
