import type { ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import { CardDark, CardSm } from './Card';

export interface StatCardProps {
  label: string;
  /** Usually text; a live count (client component) also works. */
  value: ReactNode;
  /** e.g. "+12%". Positive deltas are slate-deep, negative are muted. */
  delta?: string;
  trend?: 'up' | 'down';
  /** Icon in a round chip at the top right. */
  icon?: Icon;
  /** Small line under the value, e.g. "bookings this month". */
  footnote?: string;
  /** Neutral text on the right of the value, e.g. "29 overdue" (no up/down meaning). */
  note?: string;
  variant?: 'light' | 'dark';
  /**
   * card: small card surface (gradient, 28px radius). tile: flat mist or ink fill with the
   * 34/10 tile radius, 34px icon chip and 30px value (03-overview service tiles).
   * compact: small card surface, 75px tall, delta centred on the value (07-orders figures).
   * kpi: compact padding with a footnote under the value, 87px tall (11-inventory figures).
   * pill: flat white pill with a 20px value, 60px tall (14-customers and 15-staff side panels).
   */
  shape?: 'card' | 'tile' | 'compact' | 'kpi' | 'pill';
  className?: string;
}

export function StatCard({
  label,
  value,
  delta,
  trend = 'up',
  icon: IconComponent,
  footnote,
  note,
  variant = 'light',
  shape = 'card',
  className,
}: StatCardProps) {
  const dark = variant === 'dark';
  const tile = shape === 'tile';
  const kpi = shape === 'kpi';
  const compact = shape === 'compact' || kpi;
  const pill = shape === 'pill';
  const Shell = tile || pill ? 'div' : dark ? CardDark : CardSm;

  return (
    <Shell
      className={cn(
        'flex flex-col',
        tile
          ? // Up to 840px tall the tile tightens so the Overview fits one screen.
            cn(
              'rounded-tile px-5 pt-[18px] pb-4 phone:h-full phone:px-3.5 phone:py-3.5! [@media(max-height:840px)]:pt-3 [@media(max-height:840px)]:pb-3',
              dark ? 'bg-feature text-white' : 'bg-mist text-ink',
            )
          : pill
            ? 'min-w-0 rounded-[22px] bg-surface px-3 pt-[9px] pb-[9px] text-ink'
            : cn(
                dark && 'rounded-[var(--radius-card-sm)]',
                // 07: label glyphs 15px below the card top, value 1px under the label line.
                compact &&
                  (kpi
                    ? 'px-[17px] pt-[8px] pb-[10px] phone:px-3.5'
                    : 'px-[17px] pt-[10px] pb-[17px] phone:px-3.5'),
              ),
        className,
      )}
    >
      <div className={cn('flex justify-between gap-3', tile ? 'items-center' : 'items-start')}>
        <p className={cn('text-[11px]', dark ? 'text-white/60' : 'text-muted')}>{label}</p>
        {IconComponent && (
          <span
            aria-hidden
            className={cn(
              'grid shrink-0 place-items-center rounded-full',
              // Phones: three tiles share a row, too narrow for the icon.
              tile
                ? 'size-[34px] phone:hidden [@media(max-height:840px)]:size-[30px]'
                : '-mt-1 -mr-1 size-9',
              dark
                ? tile
                  ? 'bg-toast-icon text-white'
                  : 'bg-white/10 text-white'
                : 'bg-page text-ink',
            )}
          >
            <IconComponent size={18} weight="duotone" />
          </span>
        )}
      </div>
      <div
        className={cn(
          'flex justify-between gap-3 phone:flex-wrap phone:gap-y-0.5',
          compact
            ? // The smallest phones: the change goes under every figure, not under some.
              'mt-px items-center max-[359px]:flex-col max-[359px]:items-start phone:gap-x-2'
            : 'items-baseline',
          tile
            ? 'mt-3 phone:mt-auto! phone:pt-2 [@media(max-height:840px)]:mt-2'
            : pill
              ? 'mt-[5px]'
              : !compact && 'mt-1',
        )}
      >
        <p
          className={cn(
            'leading-none font-bold tracking-[-0.04em] tabular-nums',
            pill ? 'text-[20px]' : 'text-[28px]',
            (tile || compact) && 'phone:text-[24px]',
          )}
        >
          {value}
        </p>
        {note && !delta && (
          <p className={cn('text-[11px] tabular-nums', dark ? 'text-white/60' : 'text-muted')}>
            {note}
          </p>
        )}
        {delta && (
          <p
            className={cn(
              'text-[11px] font-semibold tabular-nums',
              trend === 'up'
                ? dark
                  ? 'text-sky'
                  : 'text-link'
                : dark
                  ? 'text-white/60'
                  : 'text-muted',
            )}
          >
            <span className="sr-only">{trend === 'up' ? 'Up ' : 'Down '}</span>
            {delta}
          </p>
        )}
      </div>
      {footnote && (
        <p
          className={cn(
            'text-[11px]',
            tile ? 'mt-1.5' : kpi ? 'mt-[5px] phone:text-balance' : 'mt-2',
            dark ? 'text-white/60' : 'text-muted',
          )}
        >
          {footnote}
        </p>
      )}
    </Shell>
  );
}
