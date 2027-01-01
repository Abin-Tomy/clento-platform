'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Icon } from '@phosphor-icons/react';
import { Bell, CalendarCheck, Headset, Tray, Warehouse } from '@phosphor-icons/react/ssr';
import { useAccount } from '@/components/session/AccountProvider';
import { useCanOpen } from '@/components/session/PageLink';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import type { AppNotification, NotificationKind } from '@/types/notification';

const KIND_ICONS: Record<NotificationKind, Icon> = {
  booking: CalendarCheck,
  order: Tray,
  stock: Warehouse,
  complaint: Headset,
};

/**
 * The bell and its drawer (19). The dot shows while anything is unread. Mark all read and the
 * read state live in this component only: a reload brings the unread items back.
 */
export function NotificationsBell({ notifications: all }: { notifications: AppNotification[] }) {
  const { permissions, role } = useAccount();
  const canOpen = useCanOpen();
  // Only what this person's role includes. A Store manager asks for stock, so the requests in the
  // list are for the people who answer them.
  const notifications = all.filter(
    (n) => canOpen(n.href) && (!n.area || permissions.includes(n.area)) && role !== 'store',
  );
  const [open, setOpen] = useState(false);
  const [allRead, setAllRead] = useState(false);
  const isUnread = (n: AppNotification) => n.unread && !allRead;
  const unread = notifications.filter(isUnread).length;

  return (
    <>
      <button
        type="button"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={cn(
          'relative grid size-10 place-items-center rounded-full bg-mist touch:size-11',
          FOCUS_RING,
        )}
      >
        <Bell size={20} weight="duotone" aria-hidden />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute top-2 right-2.5 size-2 rounded-full bg-sky ring-2 ring-mist"
          />
        )}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Notifications"
        placement="top-end"
        backdrop="clear"
        maxWidth={398}
        // 19: 36px radius, 28px inset; the list scrolls when it is taller than the window.
        className="rounded-[36px] pb-4"
        headerAction={
          <button
            type="button"
            onClick={() => setAllRead(true)}
            aria-disabled={unread === 0 || undefined}
            className={cn(
              'touch-area mt-1 shrink-0 rounded-full text-[13px] font-semibold text-link underline underline-offset-[3px]',
              unread === 0 && 'opacity-60',
              FOCUS_RING,
            )}
          >
            Mark all read
          </button>
        }
      >
        {notifications.length === 0 ? (
          <p className="py-4 text-xs text-muted">Nothing new. Alerts show up here.</p>
        ) : (
          <ul
            aria-label="Latest alerts"
            className="-mx-2 -mt-1.5 max-h-[calc(100vh-200px)] overflow-y-auto px-2 phone:max-h-none"
          >
            {notifications.map((n) => {
              const KindIcon = KIND_ICONS[n.kind];
              const dot = isUnread(n);
              return (
                <li key={n.id} className="border-b border-line-soft last:border-b-0">
                  <Link
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'flex min-h-[53px] items-center gap-3 rounded-2xl py-2 hover:bg-mist/70 phone:min-h-[60px]',
                      FOCUS_RING,
                      'focus-visible:-outline-offset-2',
                    )}
                  >
                    <span
                      aria-hidden
                      className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-silver-soft"
                    >
                      <KindIcon size={18} weight="duotone" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold">{n.title}</span>
                      <span className="block truncate text-[11px] text-muted">
                        {n.ago} · {n.context}
                      </span>
                    </span>
                    {dot && (
                      <>
                        <span aria-hidden className="mr-2 size-2 shrink-0 rounded-full bg-muted" />
                        <span className="sr-only">, unread</span>
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Modal>
    </>
  );
}
