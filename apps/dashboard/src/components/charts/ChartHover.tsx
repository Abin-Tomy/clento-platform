'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export interface HoverPoint {
  key: string;
  /** 0..1 across the plot. */
  x: number;
  /** 0..1 down the plot: where the marker sits on the secondary (violet) line. No marker without it. */
  y?: number;
  title: string;
  primary: string;
  /** Second tooltip line (violet dot); omit for single-series charts. */
  secondary?: string;
}

const TOOLTIP_W = 167;

/**
 * Crosshair, marker and tooltip for LineChart and BarChart. Pointer: nearest point follows the
 * cursor.
 * Keyboard: focus the plot, then arrow keys, Home and End move between points; Escape hides.
 * The only client state is the active index.
 */
export function ChartHover({ points, label }: { points: HoverPoint[]; label: string }) {
  const [active, setActive] = useState<number | null>(null);
  const point = active === null ? null : points[active];

  function nearest(event: PointerEvent<HTMLDivElement>) {
    // The layer is 8px wider than the plot on each side (room for the focus ring).
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left - 8) / (box.width - 16);
    // The point whose x is closest: evenly spaced line points or bar centres alike.
    let index = 0;
    points.forEach((p, i) => {
      if (Math.abs(p.x - ratio) < Math.abs(points[index].x - ratio)) index = i;
    });
    setActive(index);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const lastIndex = points.length - 1;
    const current = active ?? lastIndex;
    let next: number | null | undefined;
    if (event.key === 'ArrowRight') next = Math.min(lastIndex, current + 1);
    else if (event.key === 'ArrowLeft') next = Math.max(0, current - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = lastIndex;
    else if (event.key === 'Escape') next = null;
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
  }

  return (
    <div
      tabIndex={0}
      role="group"
      aria-label={label}
      onPointerMove={nearest}
      onPointerLeave={() => setActive(null)}
      onFocus={() => setActive((current) => current ?? points.length - 1)}
      onBlur={() => setActive(null)}
      onKeyDown={onKeyDown}
      className={cn('pointer-events-auto absolute -inset-x-2 inset-y-0 rounded-lg', FOCUS_RING)}
    >
      {/* Announces the point the keyboard moved to. */}
      <span className="sr-only" aria-live="polite">
        {point
          ? `${point.title}: ${point.primary}${point.secondary ? `, ${point.secondary}` : ''}`
          : ''}
      </span>
      {point && (
        <div aria-hidden className="absolute inset-y-0 right-2 left-2">
          <svg
            className="absolute inset-y-0 h-full w-px overflow-visible"
            style={{ left: `${point.x * 100}%` }}
          >
            <line
              x1={0.5}
              x2={0.5}
              y1={0}
              y2="100%"
              className="stroke-muted"
              strokeWidth={1}
              strokeDasharray="2 4"
            />
          </svg>
          {point.y !== undefined && (
            <span
              className="absolute size-[13px] -translate-1/2 rounded-full border-[3px] border-violet bg-white"
              style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
            />
          )}
          <div
            className="absolute top-[7px] rounded-xl bg-toast px-[13px] pt-3.5 pb-3.5 text-[11px] leading-[14px] text-white"
            style={{
              width: TOOLTIP_W,
              left: `clamp(0px, calc(${point.x * 100}% - 7px), calc(100% - ${TOOLTIP_W}px))`,
            }}
          >
            <p className="text-white/55">{point.title}</p>
            <p className="mt-[6px] flex items-center gap-1.5 font-semibold">
              <span className="size-[7px] rounded-full bg-ink ring-1 ring-white/20" />
              {point.primary}
            </p>
            {point.secondary && (
              <p className="mt-[6px] flex items-center gap-1.5 font-semibold">
                <span className="size-[7px] rounded-full bg-violet" />
                {point.secondary}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
