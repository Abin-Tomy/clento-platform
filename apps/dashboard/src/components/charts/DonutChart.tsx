import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface DonutSlice {
  key: string;
  label: string;
  /** Whole percent; the slices add up to 100. */
  percent: number;
  /** Stroke and legend dot classes, e.g. "stroke-ink" and "bg-ink". */
  stroke: string;
  dot: string;
}

export interface DonutChartProps {
  slices: DonutSlice[];
  /** Centre text: a value and a small caption. */
  value: ReactNode;
  caption?: string;
  /** Accessible summary (role="img" label). */
  summary: string;
  size?: number;
  className?: string;
}

const R = 46;
const CIRCUMFERENCE = 2 * Math.PI * R;
const GAP = 1.2; // percent of the ring left empty between slices

/** Ring of slices with the value in the middle and a legend beside it (17-finance). */
export function DonutChart({
  slices,
  value,
  caption,
  summary,
  size = 112,
  className,
}: DonutChartProps) {
  // Where each slice starts, in percent of the ring.
  const starts = slices.map((_, i) => slices.slice(0, i).reduce((sum, s) => sum + s.percent, 0));
  return (
    <div className={cn('flex items-center gap-[15px]', className)}>
      <div
        role="img"
        aria-label={summary}
        className="relative shrink-0"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 112 112" className="size-full -rotate-90" aria-hidden>
          {slices.map((s, i) => {
            const length = Math.max(0, s.percent - (slices.length > 1 ? GAP : 0));
            const dash = `${(length / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`;
            const circle = (
              <circle
                key={s.key}
                cx={56}
                cy={56}
                r={R}
                fill="none"
                strokeWidth={14}
                className={s.stroke}
                strokeDasharray={dash}
                strokeDashoffset={(-starts[i] / 100) * CIRCUMFERENCE}
              />
            );
            return circle;
          })}
        </svg>
        <div aria-hidden className="absolute inset-0 grid place-content-center text-center">
          <p className="text-[20px] leading-none font-bold tracking-[-0.04em] tabular-nums">
            {value}
          </p>
          {caption && <p className="mt-1 text-[11px] text-muted">{caption}</p>}
        </div>
      </div>
      <ul className="space-y-[7px] text-[13px]">
        {slices.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span aria-hidden className={cn('size-1.5 rounded-full', s.dot)} />
            {s.label} {s.percent}%
          </li>
        ))}
      </ul>
    </div>
  );
}
