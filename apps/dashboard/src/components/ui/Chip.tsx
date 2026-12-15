import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type ChipVariant = 'neutral' | 'accent' | 'dark' | 'success' | 'danger' | 'warning';
/** md: 24px, 11px label (07 tables). compact: 19px, 12px label (05 board cards). */
export type ChipSize = 'md' | 'compact';

const SIZES: Record<ChipSize, string> = {
  md: 'h-6 px-[11px] text-[11px]',
  compact: 'h-[19px] px-2.5 text-[12px]',
};

const VARIANTS: Record<ChipVariant, { chip: string; dot: string }> = {
  // 07-orders: neutral and accent labels and dots share one colour each.
  neutral: { chip: 'bg-chip text-chip-ink', dot: 'bg-chip-ink' },
  accent: { chip: 'bg-pale text-violet-deep', dot: 'bg-violet-deep' },
  dark: { chip: 'bg-ink text-white', dot: 'bg-lavender' },
  // Status colours: use sparingly (tokens.md).
  success: { chip: 'bg-status-green-bg text-status-green', dot: 'bg-status-green' },
  danger: { chip: 'bg-status-red-bg text-status-red', dot: 'bg-status-red' },
  warning: { chip: 'bg-status-amber-bg text-status-amber', dot: 'bg-status-amber' },
};

export interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: ChipVariant;
  size?: ChipSize;
  /** 6px leading dot in the variant's accent colour. */
  dot?: boolean;
}

/** Status / tag pill. Not interactive. */
export function Chip({
  variant = 'neutral',
  size = 'md',
  dot = false,
  className,
  children,
  ...rest
}: ChipProps) {
  const v = VARIANTS[variant];
  return (
    <span
      {...rest}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold whitespace-nowrap',
        SIZES[size],
        v.chip,
        className,
      )}
    >
      {dot && <span aria-hidden className={cn('size-1.5 shrink-0 rounded-full', v.dot)} />}
      {children}
    </span>
  );
}
