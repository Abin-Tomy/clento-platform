import { useId } from 'react';
import { ChartHover, type HoverPoint } from './ChartHover';
import { smoothPath } from './scale';

export interface LineChartPoint {
  key: string;
  /** X-axis label; omit to leave this point unlabelled. */
  xLabel?: string;
  /** Main series: ink line with the striped fill under it, on the left axis. */
  primary: number;
  /** Same measure one period earlier: dashed muted line, left axis. */
  comparison: number;
  /** Second measure: sky line on its own (unlabelled) scale, 0 to secondaryMax. */
  secondary: number;
  tooltip: { title: string; primary: string; secondary: string };
}

export interface LineChartProps {
  points: LineChartPoint[];
  /** Left-axis values from 0 up; the last one is the top of the plot. */
  yTicks: Array<{ value: number; label: string }>;
  secondaryMax: number;
  /** Accessible summary of what the chart shows (role="img" label). */
  summary: string;
  /** The same data as a visually hidden table. */
  table: { caption: string; head: string[]; rows: string[][] };
  /** Accessible name for the keyboard-explorable hover layer. */
  exploreLabel: string;
}

/*
 * Geometry measured from 03-overview: plot 158px tall, labels 15px left of it, x labels 8px
 * under the baseline. The SVG stretches to the plot box (preserveAspectRatio none) with
 * non-scaling strokes, so lines stay crisp at any width; all text is HTML so it never scales.
 */
const VIEW_W = 1000;
const VIEW_H = 158;
const STRIPE_COUNT = 116; // about one stripe every 5px at the reference width (581px)

export function LineChart({
  points,
  yTicks,
  secondaryMax,
  summary,
  table,
  exploreLabel,
}: LineChartProps) {
  const clipId = `chart-area-${useId().replace(/:/g, '')}`;
  const yMax = yTicks.at(-1)?.value || 1;
  const last = Math.max(points.length - 1, 1);
  const x = (i: number) => (i / last) * VIEW_W;
  const y = (v: number, max: number) => VIEW_H - (v / max) * VIEW_H;

  const primary = smoothPath(points.map((p, i) => [x(i), y(p.primary, yMax)]));
  const comparison = smoothPath(points.map((p, i) => [x(i), y(p.comparison, yMax)]));
  const secondary = smoothPath(points.map((p, i) => [x(i), y(p.secondary, secondaryMax)]));
  const area = `${primary} L${VIEW_W},${VIEW_H} L0,${VIEW_H} Z`;

  const hover: HoverPoint[] = points.map((p, i) => ({
    key: p.key,
    x: i / last,
    y: 1 - p.secondary / secondaryMax,
    ...p.tooltip,
  }));

  return (
    <figure className="relative m-0">
      <div role="img" aria-label={summary} className="relative mr-[12px] ml-[45px]">
        <div className="relative h-[var(--plot-h,158px)]">
          {yTicks.map((tick) => (
            <span
              key={tick.value}
              aria-hidden
              className="absolute right-full mr-[15px] -translate-y-1/2 text-[10px] leading-none whitespace-nowrap text-muted tabular-nums phone:text-[11px]"
              style={{ top: `${(1 - tick.value / yMax) * 100}%` }}
            >
              {tick.label}
            </span>
          ))}
          <svg
            aria-hidden
            focusable="false"
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            <defs>
              <clipPath id={clipId}>
                <path d={area} />
              </clipPath>
            </defs>
            {yTicks.map((tick) => (
              <line
                key={tick.value}
                x1={0}
                x2={VIEW_W}
                y1={y(tick.value, yMax)}
                y2={y(tick.value, yMax)}
                className="stroke-chart-grid"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <g clipPath={`url(#${clipId})`} className="stroke-chart-stripe">
              {Array.from({ length: STRIPE_COUNT + 1 }, (_, k) => {
                const sx = (k / STRIPE_COUNT) * VIEW_W;
                return (
                  <line
                    key={k}
                    x1={sx}
                    x2={sx}
                    y1={0}
                    y2={VIEW_H}
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
            </g>
            <path
              d={comparison}
              fill="none"
              className="stroke-muted"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={primary}
              fill="none"
              className="stroke-ink"
              strokeWidth={2}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={secondary}
              fill="none"
              className="stroke-sky"
              strokeWidth={2}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
        <div aria-hidden className="relative mt-[11px] h-3">
          {points.map((p, i) =>
            p.xLabel ? (
              <span
                key={p.key}
                className="absolute top-0 -translate-x-1/2 text-[10px] leading-3 whitespace-nowrap text-muted max-[479px]:even:hidden phone:text-[11px]"
                style={{ left: `${(i / last) * 100}%` }}
              >
                {p.xLabel}
              </span>
            ) : null,
          )}
        </div>
      </div>
      {/* Hover and keyboard layer over the plot box (same insets as above). */}
      <div className="pointer-events-none absolute inset-x-0 top-0">
        <div className="relative mr-[12px] ml-[45px] h-[var(--plot-h,158px)]">
          <ChartHover points={hover} label={exploreLabel} />
        </div>
      </div>
      {/* A table ignores sr-only's 1px height, so a wrapper hides it (else it adds scroll height). */}
      <div className="sr-only">
        <table>
          <caption>{table.caption}</caption>
          <thead>
            <tr>
              {table.head.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row">
                      {cell}
                    </th>
                  ) : (
                    <td key={i}>{cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
