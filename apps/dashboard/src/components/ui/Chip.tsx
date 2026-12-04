import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type ChipVariant = 'neutral' | 'accent' | 'dark' | 'success' | 'danger' | 'warning';

const VARIANTS: Record<ChipVariant, { chip: string; dot: string }> = {
  neutral: { chip: 'bg-chip text-ink', dot: 'bg-ink' },
  accent: { chip: 'bg-pale text-violet-ink', dot: 'bg-violet' },
  dark: { chip: 'bg-ink text-white', dot: 'bg-lavender' },
  // Status colours: use sparingly (tokens.md).
  success: { chip: 'bg-status-green-bg text-status-green', dot: 'bg-status-green' },
  danger: { chip: 'bg-status-red-bg text-status-red', dot: 'bg-status-red' },
  warning: { chip: 'bg-status-amber-bg text-status-amber', dot: 'bg-status-amber' },
};

export interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: ChipVariant;
  /** 6px leading dot in the variant's accent colour. */
  dot?: boolean;
}

/** Status / tag pill. Not interactive. */
export function Chip({
  variant = 'neutral',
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
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-[11px] text-[11px] font-semibold whitespace-nowrap',
        v.chip,
        className,
      )}
    >
      {dot && <span aria-hidden className={cn('size-1.5 shrink-0 rounded-full', v.dot)} />}
      {children}
    </span>
  );
}
