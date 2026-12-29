import { cn } from '@/lib/cn';
import { ChartHover, type HoverPoint } from './ChartHover';

export interface BarChartPoint {
  key: string;
  label: string;
  value: number;
  tooltip: { title: string; value: string };
}

export interface BarChartProps {
  points: BarChartPoint[];
  /** Accessible summary (role="img" label). */
  summary: string;
  /** The same data as a visually hidden table. */
  table: { caption: string; head: string[]; rows: string[][] };
  exploreLabel: string;
  /** Plot height in px; bars scale to the largest value. */
  height?: number;
  className?: string;
}

/*
 * Ink bars in the Overview chart's style (17-finance): same muted HTML labels and the same
 * hover and keyboard layer (ChartHover). Bars are HTML boxes so their rounded tops stay round
 * at any width.
 */
export function BarChart({
  points,
  summary,
  table,
  exploreLabel,
  height = 152,
  className,
}: BarChartProps) {
  const max = Math.max(...points.map((p) => p.value), 1);
  const hover: HoverPoint[] = points.map((p, i) => ({
    key: p.key,
    x: (i + 0.5) / points.length,
    title: p.tooltip.title,
    primary: p.tooltip.value,
  }));

  return (
    <figure className={cn('relative', className)}>
      <div role="img" aria-label={summary} className="relative" style={{ height }}>
        <div aria-hidden className="absolute inset-0 flex items-end gap-[23px] phone:gap-2">
          {/* Keyed by place, so another period's figures grow or shrink the same bars. */}
          {points.map((p, i) => (
            <span
              key={i}
              className="glide min-w-0 flex-1 rounded-[9px] bg-bar"
              style={{ height: `${(p.value / max) * 100}%` }}
            />
          ))}
        </div>
      </div>
      <div aria-hidden className="mt-[5px] flex gap-[23px] text-[11px] text-muted phone:gap-2">
        {points.map((p) => (
          <span key={p.key} className="min-w-0 flex-1 text-center phone:flex phone:justify-center">
            {p.label}
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height }}>
        <ChartHover points={hover} label={exploreLabel} />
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
