import Link from 'next/link';
import { cn } from '@/lib/cn';
import { hrefWith, type PageInfo, type SearchParams } from '@/lib/list';
import { FOCUS_RING } from '@/lib/ui';

export interface PaginationProps {
  info: PageInfo;
  /** The list page's path, e.g. "/bookings". */
  pathname: string;
  /** The page's current params; every other param is kept in the links. */
  searchParams: SearchParams;
  /** Noun for the screen-reader label, e.g. "bookings". */
  noun?: string;
  className?: string;
}

/* 07-orders: 26px mist pills, "Previous" 69px and "Next" 47px wide, 6px apart. */
const LINK =
  'rounded-full bg-mist px-2 py-[3px] text-[13px] leading-5 font-semibold phone:px-4 phone:py-3';

/**
 * "Showing 1 to 10 of 34" with Previous and Next (07-orders, 09-products). Real links, so they
 * work without JavaScript and open in a new tab. Page 1 has no ?page= param.
 */
export function Pagination({
  info,
  pathname,
  searchParams,
  noun = 'items',
  className,
}: PaginationProps) {
  const { page, pageCount, total, from, to } = info;
  const hrefFor = (p: number) => hrefWith(pathname, searchParams, { page: p === 1 ? null : p });

  function control(label: string, target: number | null, rel: 'prev' | 'next') {
    if (target === null)
      return (
        <span aria-disabled="true" className={cn(LINK, 'cursor-default text-muted/60')}>
          {label}
        </span>
      );
    return (
      <Link
        href={hrefFor(target)}
        rel={rel}
        scroll={false}
        aria-label={`${label} page, ${target} of ${pageCount}`}
        className={cn(LINK, 'text-ink hover:bg-mist-strong', FOCUS_RING)}
      >
        {label}
      </Link>
    );
  }

  return (
    <nav
      aria-label={`Pagination, ${noun}`}
      className={cn('flex items-center justify-between gap-4', className)}
    >
      <p className="text-[11px] text-muted" aria-live="polite">
        {total === 0 ? `No ${noun}` : `Showing ${from} to ${to} of ${total}`}
        <span className="sr-only">{`, page ${page} of ${pageCount}`}</span>
      </p>
      <div className="flex items-center gap-1.5">
        {control('Previous', page > 1 ? page - 1 : null, 'prev')}
        {control('Next', page < pageCount ? page + 1 : null, 'next')}
      </div>
    </nav>
  );
}
