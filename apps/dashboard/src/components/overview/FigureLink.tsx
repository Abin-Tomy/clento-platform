import type { ReactNode } from 'react';
import Link from 'next/link';
import { CaretRight } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export interface FigureLinkProps {
  href: string;
  label: string;
  value: ReactNode;
  /** Change on the period before, e.g. "+8%" (violet when up, muted when down). */
  delta?: { text: string; trend: 'up' | 'down' };
  /** Neutral text right of the value, e.g. "18 invoices". */
  note?: string;
  /** The sub line under the value. */
  footnote: ReactNode;
}

/**
 * One business figure on the Overview (step 19): the small card surface and the KPI card sizes
 * of 11-inventory (label, 28px value, a sub line), as a link to the screen the figure comes
 * from. A caret beside the label marks it as a link; hover darkens the border, lifts the card
 * 2px and nudges the caret.
 */
export function FigureLink({ href, label, value, delta, note, footnote }: FigureLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        'group card-surface-sm flex h-full min-w-0 flex-col px-[17px] pt-[8px] pb-[10px] transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        FOCUS_RING,
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] text-muted phone:whitespace-normal">{label}</span>
        <CaretRight
          aria-hidden
          size={12}
          weight="bold"
          className="shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      </span>
      <span className="mt-px flex items-center justify-between gap-2 phone:flex-wrap phone:gap-y-0.5">
        <span className="text-[28px] leading-none font-bold tracking-[-0.04em] tabular-nums">
          {value}
        </span>
        {delta ? (
          <span
            className={cn(
              'text-[11px] font-semibold whitespace-nowrap tabular-nums',
              delta.trend === 'up' ? 'text-violet-ink' : 'text-muted',
            )}
          >
            <span className="sr-only">{delta.trend === 'up' ? 'Up ' : 'Down '}</span>
            {delta.text}
          </span>
        ) : (
          note && (
            <span className="text-[11px] whitespace-nowrap text-muted tabular-nums">{note}</span>
          )
        )}
      </span>
      <span className="mt-[5px] text-[11px] text-muted">{footnote}</span>
    </Link>
  );
}
