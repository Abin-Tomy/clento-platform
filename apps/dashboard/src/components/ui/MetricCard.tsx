import type { ButtonHTMLAttributes } from 'react';
import { Check } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export type MetricTone = 'dark' | 'pale' | 'navy';

const SELECTED: Record<MetricTone, { card: string; ring: string; value: string; muted: string }> = {
  dark: {
    card: 'metric-dark text-white',
    ring: 'border-white bg-white text-black',
    value: 'text-sky',
    muted: 'text-white/70',
  },
  pale: {
    card: 'bg-ice text-ink',
    ring: 'border-ink bg-ink text-on-ink',
    value: 'text-ink',
    muted: 'text-link',
  },
  navy: {
    card: 'bg-feature text-white',
    ring: 'border-white bg-white text-black',
    value: 'text-white',
    muted: 'text-white/70',
  },
};

export interface MetricCardProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'value'
> {
  label: string;
  value: string;
  delta?: string;
  selected: boolean;
  /** Colour when selected. Unselected cards always use the light surface. */
  tone?: MetricTone;
}

/**
 * Analytics selector card: a toggle button (aria-pressed) that adds or removes a chart line.
 * Pass onClick from a client component.
 */
export function MetricCard({
  label,
  value,
  delta,
  selected,
  tone = 'dark',
  type = 'button',
  className,
  ...rest
}: MetricCardProps) {
  const s = SELECTED[tone];
  return (
    <button
      type={type}
      aria-pressed={selected}
      {...rest}
      className={cn(
        'flex w-full flex-col items-start rounded-[var(--radius-card)] px-[18px] pt-5 pb-5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        // Selected cards get a clear 1px border so toggling never changes the card's size.
        selected ? cn(s.card, 'border border-transparent') : 'card-surface-sm',
        FOCUS_RING,
        className,
      )}
    >
      <span className="flex items-center gap-2 text-[12px] font-semibold">
        <span
          aria-hidden
          className={cn(
            'grid size-4 place-items-center rounded-[5px] border-[1.5px]',
            selected ? s.ring : 'border-control-border bg-surface',
          )}
        >
          {selected && <Check size={11} weight="bold" />}
        </span>
        <span className={selected ? undefined : 'text-muted'}>{label}</span>
      </span>
      <span
        className={cn(
          'mt-2 text-[34px] leading-none font-bold tracking-[-0.04em] tabular-nums',
          selected ? s.value : 'text-ink',
        )}
      >
        {value}
      </span>
      {delta && (
        <span className={cn('mt-2 text-[11px] font-semibold', selected ? s.muted : 'text-muted')}>
          {delta}
        </span>
      )}
    </button>
  );
}
