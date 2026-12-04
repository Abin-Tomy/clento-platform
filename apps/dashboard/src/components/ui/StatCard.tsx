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
  className,
}: StatCardProps) {
  const dark = variant === 'dark';
  const Shell = dark ? CardDark : CardSm;

  return (
    <Shell className={cn('flex flex-col', dark && 'rounded-[var(--radius-card-sm)]', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className={cn('text-[11px]', dark ? 'text-white/60' : 'text-muted')}>{label}</p>
        {IconComponent && (
          <span
            aria-hidden
            className={cn(
              '-mt-1 -mr-1 grid size-9 shrink-0 place-items-center rounded-full',
              dark ? 'bg-white/10 text-white' : 'bg-white text-ink',
            )}
          >
            <IconComponent size={18} weight="duotone" />
          </span>
        )}
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-3">
        <p className="text-[28px] leading-none font-bold tracking-[-0.04em] tabular-nums">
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
        <p className={cn('mt-2 text-[11px]', dark ? 'text-white/60' : 'text-muted')}>{footnote}</p>
      )}
    </Shell>
  );
}
