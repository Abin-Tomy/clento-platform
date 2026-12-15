import { cn } from '@/lib/cn';

export interface ProgressBarProps {
  /** 0 to 100. Values outside the range are clamped. */
  value: number;
  /** muted: a quieter fill, e.g. stock below its reorder level (11-inventory). */
  tone?: 'ink' | 'violet' | 'muted';
  /** default: 6px on the line colour, full width. level: 7px on the chip colour, 80px (11-inventory). */
  variant?: 'default' | 'level';
  /** Accessible name, e.g. "Share of bookings". */
  'aria-label': string;
  className?: string;
}

export function ProgressBar({
  value,
  tone = 'ink',
  variant = 'default',
  'aria-label': ariaLabel,
  className,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <span
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn(
        'block overflow-hidden rounded-full',
        variant === 'level' ? 'h-[7px] w-20 bg-chip' : 'h-1.5 w-full bg-line',
        className,
      )}
    >
      <span
        className={cn(
          'block h-full rounded-full',
          tone === 'ink' ? 'bg-ink' : tone === 'violet' ? 'bg-violet' : 'bg-muted',
        )}
        style={{ width: `${clamped}%` }}
      />
    </span>
  );
}
