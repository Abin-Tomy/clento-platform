import type { ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import { CardDark, CardSm } from './Card';

export interface StatCardProps {
  label: string;
  /** Usually text; a live count (client component) also works. */
  value: ReactNode;
  /** e.g. "+12%". Positive deltas are violet-ink, negative are muted. */
  delta?: string;
  trend?: 'up' | 'down';
  /** Icon in a round chip at the top right. */
  icon?: Icon;
  /** Small line under the value, e.g. "bookings this month". */
  footnote?: string;
  variant?: 'light' | 'dark';
  /**
   * card: small card surface (gradient, 28px radius). tile: flat mist or ink fill with the
   * 34/10 tile radius, 34px icon chip and 30px value (03-overview service tiles).
   * compact: small card surface, 75px tall, delta centred on the value (07-orders figures).
   * kpi: compact padding with a footnote under the value, 87px tall (11-inventory figures).
   */
  shape?: 'card' | 'tile' | 'compact' | 'kpi';
  className?: string;
}

export function StatCard({
  label,
  value,
  delta,
  trend = 'up',
  icon: IconComponent,
  footnote,
  variant = 'light',
  shape = 'card',
  className,
}: StatCardProps) {
  const dark = variant === 'dark';
  const tile = shape === 'tile';
  const kpi = shape === 'kpi';
  const compact = shape === 'compact' || kpi;
  const Shell = tile ? 'div' : dark ? CardDark : CardSm;

  return (
    <Shell
      className={cn(
        'flex flex-col',
        tile
          ? cn('rounded-tile px-5 pt-[18px] pb-4', dark ? 'bg-ink text-white' : 'bg-mist text-ink')
          : cn(
              dark && 'rounded-[var(--radius-card-sm)]',
              // 07: label glyphs 15px below the card top, value 1px under the label line.
              compact && (kpi ? 'px-[17px] pt-[8px] pb-[10px]' : 'px-[17px] pt-[10px] pb-[17px]'),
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
              tile ? 'size-[34px]' : '-mt-1 -mr-1 size-9',
              dark
                ? tile
                  ? 'bg-toast-icon text-white'
                  : 'bg-white/10 text-white'
                : 'bg-white text-ink',
            )}
          >
            <IconComponent size={18} weight="duotone" />
          </span>
        )}
      </div>
      <div
        className={cn(
          'flex justify-between gap-3',
          compact ? 'mt-px items-center' : 'items-baseline',
          tile ? 'mt-3' : !compact && 'mt-1',
        )}
      >
        <p className={cn('leading-none font-bold tracking-[-0.04em] tabular-nums', 'text-[28px]')}>
          {value}
        </p>
        {delta && (
          <p
            className={cn(
              'text-[11px] font-semibold tabular-nums',
              trend === 'up'
                ? dark
                  ? 'text-lavender'
                  : 'text-violet-ink'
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
            tile ? 'mt-1.5' : kpi ? 'mt-[5px]' : 'mt-2',
            dark ? 'text-white/60' : 'text-muted',
          )}
        >
          {footnote}
        </p>
      )}
    </Shell>
  );
}
