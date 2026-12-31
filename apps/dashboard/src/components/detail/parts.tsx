import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import { formatDate, formatTime } from '@/lib/format';
import { FOCUS_RING } from '@/lib/ui';

/*
 * The parts every record page and panel is made of (vendor, purchase order, contract, staff):
 * label and value rows, a timeline, and an underlined link.
 */

/** Label and value rows, a hairline between them. Empty values read "Not given". */
export function Facts({
  items,
  className,
}: {
  items: { label: string; value: ReactNode }[];
  className?: string;
}) {
  return (
    <dl className={cn('text-[13px]', className)}>
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="flex min-h-[43px] items-center justify-between gap-4 border-b border-line-soft py-2 last:border-b-0"
        >
          <dt className="shrink-0 text-muted">{label}</dt>
          <dd className="min-w-0 text-right font-semibold [overflow-wrap:anywhere]">
            {value === '' || value === null || value === undefined ? (
              <span className="font-normal text-muted">Not given</span>
            ) : (
              value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Icon and text lines: email, phone, address. */
export function ContactLines({
  items,
}: {
  items: { icon: Icon; label: string; value: string | null | undefined; href?: string }[];
}) {
  return (
    <ul className="flex flex-col gap-2.5 text-[13px] leading-[18px]">
      {items.map(({ icon: LineIcon, label, value, href }) => (
        <li key={label} className="flex items-start gap-2.5">
          <LineIcon size={18} weight="duotone" aria-hidden className="shrink-0 text-link" />
          <span className="sr-only">{label}: </span>
          <span className="min-w-0 [overflow-wrap:anywhere]">
            {!value ? (
              <span className="text-muted">Not given</span>
            ) : href ? (
              <a href={href} className={cn('touch-area rounded-sm hover:underline', FOCUS_RING)}>
                {value}
              </a>
            ) : (
              value
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export interface TimelineEntry {
  key: string;
  title: ReactNode;
  detail?: ReactNode;
  /** false: still to come, drawn hollow. */
  done?: boolean;
}

/** A vertical timeline, in the order given. */
export function Timeline({ items, className }: { items: TimelineEntry[]; className?: string }) {
  return (
    <ol className={cn('ml-[5px] border-l border-line pl-[14px]', className)}>
      {items.map(({ key, title, detail, done = true }) => (
        <li key={key} className="relative pb-[13px] last:pb-0">
          <span
            aria-hidden
            className={cn(
              'absolute top-[3px] -left-[20px] size-[10px] rounded-full',
              done ? 'bg-ink' : 'bg-control-border',
            )}
          />
          <p className={cn('text-[13px] leading-4', done ? 'font-semibold' : 'text-muted')}>
            {title}
            {!done && <span className="sr-only">, not yet</span>}
          </p>
          {detail && <p className="mt-px text-[11px] leading-[15px] text-muted">{detail}</p>}
        </li>
      ))}
    </ol>
  );
}

/** "2026-12-04T14:10" -> "4 Dec, 2:10 pm". */
export function formatAt(at: string): string {
  const [day, time] = at.split('T');
  return time ? `${formatDate(day, 'day')}, ${formatTime(time)}` : formatDate(day, 'day');
}

/** A link in text. quiet: the name in a table row or list, underlined only under the pointer. */
export function TextLink({
  href,
  children,
  className,
  quiet = false,
  ...rest
}: {
  href: string;
  children: ReactNode;
  className?: string;
  quiet?: boolean;
  'aria-label'?: string;
}) {
  return (
    <Link
      href={href}
      {...rest}
      className={cn(
        'touch-area rounded-sm font-semibold underline-offset-[3px]',
        quiet ? 'text-ink hover:underline' : 'text-link underline hover:text-ink',
        FOCUS_RING,
        className,
      )}
    >
      {children}
    </Link>
  );
}

/** The two columns of a record page: the record on the left, who and what around it on the right. */
export const DETAIL_GRID =
  'grid grid-cols-[minmax(0,1fr)] items-start gap-[23px] @min-[900px]:grid-cols-[minmax(0,755fr)_minmax(0,376fr)] phone:gap-3.5';
export const DETAIL_COLUMN = 'flex min-w-0 flex-col gap-[23px] phone:gap-3.5';
