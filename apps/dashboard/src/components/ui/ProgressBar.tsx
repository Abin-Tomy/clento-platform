import { cn } from '@/lib/cn';

export interface ProgressBarProps {
  /** 0 to 100. Values outside the range are clamped. */
  value: number;
  tone?: 'ink' | 'violet';
  /** Accessible name, e.g. "Share of bookings". */
  'aria-label': string;
  className?: string;
}

export function ProgressBar({
  value,
  tone = 'ink',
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
      className={cn('block h-1.5 w-full overflow-hidden rounded-full bg-line', className)}
    >
      <span
        className={cn('block h-full rounded-full', tone === 'ink' ? 'bg-ink' : 'bg-violet')}
        style={{ width: `${clamped}%` }}
      />
    </span>
  );
}
