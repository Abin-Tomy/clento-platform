import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import { CardDark, CardSm } from './Card';

export interface StatCardProps {
  label: string;
  value: string;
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
   */
  shape?: 'card' | 'tile';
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
  const Shell = tile ? 'div' : dark ? CardDark : CardSm;

  return (
    <Shell
      className={cn(
        'flex flex-col',
        tile
          ? cn('rounded-tile px-5 pt-[18px] pb-4', dark ? 'bg-ink text-white' : 'bg-mist text-ink')
          : dark && 'rounded-[var(--radius-card-sm)]',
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
      <div className={cn('flex items-baseline justify-between gap-3', tile ? 'mt-3' : 'mt-1')}>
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
            tile ? 'mt-1.5' : 'mt-2',
            dark ? 'text-white/60' : 'text-muted',
          )}
        >
          {footnote}
        </p>
      )}
    </Shell>
  );
}
