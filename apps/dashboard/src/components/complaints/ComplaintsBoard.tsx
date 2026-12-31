'use client';

import { useId, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarCheck,
  Check,
  Image as ImageIcon,
  Tray,
  UserCircle,
  UsersThree,
} from '@phosphor-icons/react/ssr';
import { useSession } from '@/components/session/SessionProvider';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Chip, type ChipVariant } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { Tabs } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import { SidePanel, useSheet } from '@/components/ui/SidePanel';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';
import {
  CATEGORY_LABELS,
  COMPLAINT_STATUSES,
  COMPLAINT_STATUS_LABELS,
  PRIORITY_LABELS,
  REPLY_MAX,
  liveTickets,
  replyError,
  responseTarget,
} from '@/lib/data/complaintRules';
import { prefersReducedMotion } from '@/lib/motion';
import { FOCUS_RING } from '@/lib/ui';
import { setUrlParams } from '@/lib/url';
import type {
  Complaint,
  ComplaintData,
  ComplaintMessage,
  ComplaintPriority,
  ComplaintStatus,
} from '@/types/complaint';

const PRIORITY_CHIP: Record<ComplaintPriority, ChipVariant> = {
  urgent: 'dark',
  high: 'dark',
  normal: 'neutral',
};

type Mode = 'reply' | 'note';

/**
 * Complaints and support (16). URL state: ?status= (open; in-progress, resolved) and ?c= (the
 * ticket shown). Tab clicks push a history entry, arrow keys and picking a ticket replace it.
 * Replies, notes, Mark resolved and Assign to me are kept for the session (SessionProvider), so
 * the rail badge follows them.
 */
export function ComplaintsBoard({
  data,
  params,
}: {
  data: ComplaintData;
  params: { status: string | null; c: string | null };
}) {
  const { toast } = useToast();
  const composerId = useId();
  const { changes, changeTicket } = useSession();
  // The tab and ticket shown follow the URL; this keeps the choice on screen until it updates.
  const [pending, setPending] = useState<{ status: ComplaintStatus; c: string | null } | null>(
    null,
  );
  // Once the URL catches up (or back/forward changes it), the URL decides again.
  const urlKey = `${params.status ?? ''}|${params.c ?? ''}`;
  const [seenKey, setSeenKey] = useState(urlKey);
  if (urlKey !== seenKey) {
    setSeenKey(urlKey);
    setPending(null);
  }
  const [mode, setMode] = useState<Mode>('reply');
  const [draft, setDraft] = useState('');
  const sheet = useSheet(params.c !== null);
  const [error, setError] = useState<string | null>(null);

  const tickets: Complaint[] = useMemo(
    () => liveTickets(data.tickets, changes.tickets, changes.ticketChanges),
    [data.tickets, changes.tickets, changes.ticketChanges],
  );

  const urlStatus = COMPLAINT_STATUSES.find((s) => s === params.status) ?? 'open';
  const status = pending?.status ?? urlStatus;
  const wanted = pending ? pending.c : params.c;
  const inTab = tickets.filter((t) => t.status === status);
  const ticket = inTab.find((t) => t.id === wanted) ?? inTab[0] ?? null;
  const counts = Object.fromEntries(
    COMPLAINT_STATUSES.map((s) => [s, tickets.filter((t) => t.status === s).length]),
  ) as Record<ComplaintStatus, number>;

  function resetComposer() {
    setDraft('');
    setError(null);
    setMode('reply');
  }

  function chooseTab(next: string, push: boolean) {
    const s = COMPLAINT_STATUSES.find((x) => x === next) ?? 'open';
    setPending({ status: s, c: null });
    resetComposer();
    setUrlParams({ status: s === 'open' ? null : s, c: null }, push);
  }

  function chooseTicket(id: string) {
    setPending({ status, c: id });
    resetComposer();
    setUrlParams({ c: id }, false);
    sheet.open();
  }

  function submit() {
    if (!ticket) return;
    const problem = replyError(draft);
    if (problem) {
      setError(problem);
      document.getElementById(composerId)?.focus();
      return;
    }
    const text = draft.trim();
    const message: ComplaintMessage = {
      id: `${ticket.id}-local-${ticket.messages.length}`,
      kind: mode,
      date: data.now.date,
      time: data.now.time,
      text,
      author: mode === 'note' ? 'Internal note' : data.me,
      when: `Today, ${formatTime(data.now.time)}`,
    };
    changeTicket(ticket.id, { from: ticket.status, add: [message] });
    resetComposer();
    // The new message lands at the end of the thread, which may be scrolled away from it.
    requestAnimationFrame(() =>
      document.getElementById(message.id)?.scrollIntoView({
        block: 'nearest',
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      }),
    );
    toast(
      mode === 'note'
        ? { title: 'Note added', description: `Internal note on ${ticket.ref}.` }
        : {
            title: 'Reply sent',
            description: `${ticket.contact.split(',')[0]} will see it by email.`,
          },
    );
  }

  function markResolved() {
    if (!ticket) return;
    const at = inTab.findIndex((t) => t.id === ticket.id);
    const rest = inTab.filter((t) => t.id !== ticket.id);
    const next = rest[at] ?? rest[at - 1] ?? null;
    const before = ticket.status;
    changeTicket(ticket.id, { from: before, status: 'resolved' });
    setPending({ status, c: next?.id ?? null });
    setUrlParams({ c: next?.id ?? null }, false);
    resetComposer();
    sheet.close();
    toast({
      title: 'Ticket resolved',
      description: `${ticket.ref} moved to Resolved.`,
      actionLabel: 'Undo',
      onAction: () => changeTicket(ticket.id, { from: before, status: before }),
    });
  }

  function assignToMe() {
    if (!ticket) return;
    changeTicket(ticket.id, { from: ticket.status, assignee: data.me });
    toast({ title: 'Assigned to you', description: `${ticket.ref} is now yours.` });
  }

  const target = ticket ? responseTarget(ticket, ticket.messages, data.now) : null;

  return (
    <div className="@container mt-[3px] flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-6 @min-[1100px]:grid-cols-[344px_minmax(0,634fr)_minmax(0,288fr)] phone:gap-3.5">
        {/* Ticket list */}
        <Card fill as="section" aria-label="Tickets" className="min-w-0 pb-[36px]">
          <Tabs
            // Reaches into the card's padding, so all three show beside the ticket.
            className="@min-[1100px]:-mx-3"
            aria-label="Tickets by status"
            overflow="scroll"
            value={status}
            onValueChange={(next, source) => chooseTab(next, source !== 'arrow')}
            items={COMPLAINT_STATUSES.map((s) => ({
              id: s,
              label: COMPLAINT_STATUS_LABELS[s],
              count: counts[s],
            }))}
          />
          {inTab.length === 0 ? (
            // No search on this board (17 has none), so only the empty tab and no data cases.
            <EmptyState
              as="h3"
              icon={Tray}
              className="mt-2"
              title={
                tickets.length === 0
                  ? 'No complaints yet'
                  : `No ${COMPLAINT_STATUS_LABELS[status].toLowerCase()} tickets`
              }
              description={
                tickets.length === 0
                  ? 'Complaints customers raise from the app show here.'
                  : 'Nothing in this tab right now. Pick another tab above.'
              }
            />
          ) : (
            // pt and pl keep the buttons' focus rings inside the scroll area.
            <CardBody className="mt-[11px] -ml-1 pt-1 pl-1">
              <ul
                className="grid gap-[11px] pb-1 @min-[640px]:@max-[1100px]:grid-cols-2"
                aria-label={`${COMPLAINT_STATUS_LABELS[status]} tickets`}
              >
                {inTab.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      aria-pressed={t.id === ticket?.id}
                      onClick={() => chooseTicket(t.id)}
                      className={cn(
                        'block w-full rounded-[22px] border-2 bg-surface px-3 pt-[10px] pb-[11px] text-left transition-colors motion-reduce:transition-none',
                        t.id === ticket?.id
                          ? 'border-ink @max-[1100px]:border-transparent phone:border-transparent'
                          : 'border-transparent hover:border-line',
                        FOCUS_RING,
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-bold">{t.ref}</span>
                        <Chip dot variant={PRIORITY_CHIP[t.priority]}>
                          {PRIORITY_LABELS[t.priority]}
                        </Chip>
                      </span>
                      <span className="mt-[5px] block text-[13px] leading-4">{t.title}</span>
                      <span className="mt-[3px] block text-[11px] text-muted">
                        {t.customerName} · {t.createdWhen}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </CardBody>
          )}
        </Card>

        <SidePanel
          sheet={sheet}
          title={ticket?.title ?? 'Ticket'}
          besideFrom={1100}
          sheetWidth={560}
        >
          {/* Conversation */}
          <Card fill as="section" aria-labelledby="ticket-title" className="min-w-0 pb-[26px]">
            {ticket ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <h2
                    id="ticket-title"
                    className="text-[26px] leading-[30px] font-bold tracking-[-0.03em]"
                  >
                    {ticket.title}
                  </h2>
                  <Chip dot variant={PRIORITY_CHIP[ticket.priority]} className="mt-1">
                    {PRIORITY_LABELS[ticket.priority]}
                  </Chip>
                </div>
                <p className="text-[11px] text-muted">
                  {[
                    ticket.ref,
                    ticket.customerName,
                    ticket.booking ? `Booking ${ticket.booking.ref}` : null,
                    ticket.order ? `Order ${ticket.order.ref}` : null,
                    ticket.createdWhen.replace(/^(Today|Yesterday)/, (w) => w.toLowerCase()),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>

                {/* The thread scrolls; the reply box below stays pinned to the card's bottom. */}
                <CardBody className="mt-[11px]">
                  <ol className="grid gap-[11px]" aria-label="Conversation">
                    {ticket.messages.map((m) => (
                      <MessageBubble key={m.id} message={m} me={data.me} />
                    ))}
                  </ol>
                </CardBody>

                <label htmlFor={composerId} className="mt-[11px] block text-[11px] font-semibold">
                  {mode === 'note' ? 'Internal note (only your team sees it)' : 'Reply to customer'}
                </label>
                <Textarea
                  id={composerId}
                  tone="card"
                  rows={3}
                  resize={false}
                  value={draft}
                  maxLength={REPLY_MAX + 200}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={mode === 'note' ? 'Write a note for the team…' : 'Write a reply…'}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${composerId}-error` : undefined}
                  className="mt-1.5"
                />
                <p
                  id={`${composerId}-error`}
                  className="mt-1 min-h-[16px] text-[11px] text-status-red"
                  aria-live="polite"
                >
                  {error ?? ''}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Button onClick={submit}>{mode === 'note' ? 'Add note' : 'Send reply'}</Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setMode(mode === 'note' ? 'reply' : 'note');
                      setError(null);
                      document.getElementById(composerId)?.focus();
                    }}
                  >
                    {mode === 'note' ? 'Reply to customer' : 'Add internal note'}
                  </Button>
                  {ticket.status !== 'resolved' && (
                    <Button variant="ghost" className="ml-auto" onClick={markResolved}>
                      <Check size={16} weight="bold" aria-hidden />
                      Mark resolved
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <p id="ticket-title" className="text-[13px] text-muted">
                Nothing selected. Pick a ticket on the left.
              </p>
            )}
          </Card>

          {/* Details and related */}
          {ticket && target && (
            <ScrollArea
              fade="both"
              aria-label="Ticket details"
              className="-mr-2 min-w-0 pr-0.5 @min-[1100px]:max-h-full @min-[1100px]:self-start"
            >
              <div className="grid min-w-0 gap-6 phone:gap-3.5">
                <Card as="section" aria-labelledby="details-title" className="min-w-0">
                  <h2 id="details-title" className="text-[15px] leading-tight font-bold">
                    Details
                  </h2>
                  <dl className="mt-[11px] text-[13px]">
                    {[
                      ['Assigned to', ticket.assignee ?? 'Unassigned'],
                      [
                        'Priority',
                        <Chip key="p" dot variant={PRIORITY_CHIP[ticket.priority]}>
                          {PRIORITY_LABELS[ticket.priority]}
                        </Chip>,
                      ],
                      ['Category', CATEGORY_LABELS[ticket.category]],
                      [
                        'Response target',
                        <span
                          key="t"
                          className={cn(
                            'font-semibold',
                            target.state === 'overdue' || target.state === 'missed'
                              ? 'text-status-red'
                              : 'text-ink',
                          )}
                        >
                          {target.label}
                        </span>,
                      ],
                    ].map(([term, value], i, all) => (
                      <div
                        key={String(term)}
                        className={cn(
                          'flex min-h-[47px] items-center justify-between gap-3 px-2.5',
                          i < all.length - 1 && 'border-b border-line-soft',
                        )}
                      >
                        <dt className="text-muted">{term}</dt>
                        <dd className="text-right">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <Button
                    size="sm"
                    className="mt-1"
                    onClick={assignToMe}
                    disabled={ticket.assignee === data.me}
                  >
                    {ticket.assignee === data.me ? 'Assigned to you' : 'Assign to me'}
                  </Button>
                </Card>

                <Card as="section" aria-labelledby="related-title" className="min-w-0">
                  <h2 id="related-title" className="text-[15px] leading-tight font-bold">
                    Related
                  </h2>
                  <ul className="mt-[14px] grid gap-[9px] text-[13px] touch:mt-1 touch:gap-0">
                    {ticket.booking && (
                      <li className="flex items-center gap-2">
                        <CalendarCheck size={16} weight="duotone" aria-hidden />
                        <Link
                          href={ticket.booking.href}
                          className={cn('rounded-sm hover:underline touch:py-3', FOCUS_RING)}
                        >
                          Booking {ticket.booking.ref}
                        </Link>
                      </li>
                    )}
                    {ticket.order && (
                      <li className="flex items-center gap-2">
                        <Tray size={16} weight="duotone" aria-hidden />
                        <Link
                          href={ticket.order.href}
                          className={cn('rounded-sm hover:underline touch:py-3', FOCUS_RING)}
                        >
                          Order {ticket.order.ref}
                        </Link>
                      </li>
                    )}
                    <li className="flex items-center gap-2">
                      <UserCircle size={16} weight="duotone" aria-hidden />
                      <Link
                        href={`/customers?c=${ticket.customerId}`}
                        className={cn('rounded-sm hover:underline touch:py-3', FOCUS_RING)}
                      >
                        {ticket.customerName}
                      </Link>
                    </li>
                    <li className="flex items-start gap-2">
                      <UsersThree
                        size={16}
                        weight="duotone"
                        aria-hidden
                        className="mt-px shrink-0"
                      />
                      <span>
                        <span className="sr-only">Staff: </span>
                        {ticket.staff.length ? ticket.staff.join(', ') : 'No staff on this ticket'}
                      </span>
                    </li>
                  </ul>
                </Card>
              </div>
            </ScrollArea>
          )}
        </SidePanel>
      </div>
    </div>
  );
}

function MessageBubble({ message: m, me }: { message: ComplaintMessage; me: string }) {
  const note = m.kind === 'note';
  const name = m.kind === 'customer' ? m.author : note ? me : m.author;
  return (
    <li
      id={m.id}
      className={cn(
        'row-enter rounded-[22px] border px-3 pt-[11px] pb-3',
        note ? 'border-line bg-silver-soft' : 'border-line bg-surface',
      )}
    >
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
        <Avatar name={name} size={32} tone="ink" aria-hidden />
        <span className="font-bold">
          {note ? 'Internal note' : m.kind === 'reply' ? `${m.author}, support` : m.author}
        </span>
        <span className="text-[11px] text-muted">{m.when}</span>
      </p>
      <p className="mt-2 text-[13px] leading-[19px] whitespace-pre-wrap">{m.text}</p>
      {m.photos ? (
        <ul className="mt-2.5 flex gap-2" aria-label={`${m.photos} photos attached`}>
          {Array.from({ length: m.photos }, (_, i) => (
            <li
              key={i}
              className="grid h-[52px] w-[68px] place-items-center rounded-[14px] bg-chip text-muted"
            >
              <ImageIcon size={18} weight="duotone" aria-hidden />
              <span className="sr-only">Photo {i + 1} (preview not available yet)</span>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}
