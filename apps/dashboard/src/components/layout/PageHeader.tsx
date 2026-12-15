import type { ReactNode } from 'react';

interface PageHeaderProps {
  breadcrumb: string;
  title: string;
  subtitle: string;
  /** Right-aligned controls on the title row (buttons, filters). */
  actions?: ReactNode;
  /** Render only the breadcrumb row and the actions, for pages whose content carries its own heading. */
  hideTitle?: boolean;
  /** tight: 8px to the content instead of the card gap (03-overview, where cards start just under the topbar). */
  spacing?: 'default' | 'tight';
}

/*
 * The breadcrumb row is 40px tall so it lines up with the topbar, which the shell
 * places in the same row on the right.
 */
export function PageHeader({
  breadcrumb,
  title,
  subtitle,
  actions,
  hideTitle = false,
  spacing = 'default',
}: PageHeaderProps) {
  // 9px between action buttons (05-bookings, 07-orders).
  const actionsSlot = actions && (
    <div className="flex shrink-0 items-center gap-[9px]">{actions}</div>
  );

  return (
    <header className={spacing === 'tight' ? 'mb-2' : 'mb-[var(--card-gap)]'}>
      {/*
       * The topbar sits at the right of this row: stop 16px short of it (--topbar-w, measured
       * by AppShell; the fallback is its 1440 width) and truncate a long trail.
       */}
      <p className="flex h-10 items-center pr-[calc(var(--topbar-w,_680px)_+_16px)] text-xs text-muted">
        <span className="min-w-0 truncate">{breadcrumb}</span>
      </p>
      {hideTitle ? (
        <>
          {/* Keeps one h1 per page for screen readers. */}
          <h1 className="sr-only">{title}</h1>
          {actionsSlot && <div className="mt-2 flex justify-end">{actionsSlot}</div>}
        </>
      ) : (
        <div className="mt-1.5 flex items-end justify-between gap-6">
          <div className="min-w-0">
            <h1 className="title text-[44px]">{title}</h1>
            <p className="mt-[3px] text-[13px] leading-4 text-muted">{subtitle}</p>
          </div>
          {actionsSlot}
        </div>
      )}
    </header>
  );
}
