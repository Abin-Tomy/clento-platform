import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { PhoneBar } from './PhoneBar';

interface PageHeaderProps {
  breadcrumb: string;
  title: string;
  subtitle: string;
  /** Right-aligned controls on the title row (buttons, filters). */
  actions?: ReactNode;
  /**
   * Where the actions go on phones. top (default): beside the title, or under it when they do not
   * fit. bar: fixed to the bottom of the screen, for a form whose save button would otherwise be
   * a long scroll away.
   */
  phoneActions?: 'top' | 'bar';
  /** Render only the breadcrumb row and the actions, for pages whose content carries its own heading. */
  hideTitle?: boolean;
  /** tight: 8px to the content instead of the card gap (03-overview, where cards start just under the topbar). */
  spacing?: 'default' | 'tight';
}

/*
 * The breadcrumb row is 40px tall so it lines up with the topbar, which the shell
 * places in the same row on the right. Phones: no breadcrumb (the menu shows where you are).
 */
export function PageHeader({
  breadcrumb,
  title,
  subtitle,
  actions,
  phoneActions = 'top',
  hideTitle = false,
  spacing = 'default',
}: PageHeaderProps) {
  // 9px between action buttons (05-bookings, 07-orders).
  const actionsSlot = actions && (
    <div
      className={cn(
        'flex shrink-0 items-center gap-[9px]',
        phoneActions === 'bar' ? 'phone:hidden' : 'phone:order-2',
      )}
    >
      {actions}
    </div>
  );

  return (
    <header className={cn(spacing === 'tight' ? 'mb-2' : 'mb-[var(--card-gap)]', 'phone:mb-3')}>
      {actions && phoneActions === 'bar' && <PhoneBar label="Page actions">{actions}</PhoneBar>}
      {/*
       * The topbar sits at the right of this row: stop 16px short of it (--topbar-w, measured
       * by AppShell; the fallback is its 1440 width) and truncate a long trail.
       */}
      <p className="flex h-10 items-center pr-[calc(var(--topbar-w,_680px)_+_16px)] text-xs text-muted phone:hidden">
        <span className="min-w-0 truncate">{breadcrumb}</span>
      </p>
      {hideTitle ? (
        <>
          {/* Keeps one h1 per page for screen readers. */}
          <h1 className="sr-only">{title}</h1>
          {actionsSlot && <div className="mt-2 flex justify-end">{actionsSlot}</div>}
        </>
      ) : (
        <div className="mt-1.5 flex items-end justify-between gap-6 phone:mt-0 phone:flex-wrap phone:items-center phone:gap-x-3 phone:gap-y-2">
          <div className="min-w-0 phone:contents">
            <h1 className="title text-[44px] phone:order-1 phone:min-w-min phone:flex-1 phone:basis-0 phone:text-[26px] phone:leading-[1.1] phone:text-balance">
              {title}
            </h1>
            <p className="mt-[3px] text-[13px] leading-4 text-muted phone:order-3 phone:mt-0 phone:basis-full phone:leading-[18px]">
              {subtitle}
            </p>
          </div>
          {actionsSlot}
        </div>
      )}
    </header>
  );
}
