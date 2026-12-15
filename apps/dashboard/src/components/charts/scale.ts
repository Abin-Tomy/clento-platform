const STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

/**
 * Evenly spaced axis values from 0, with a round step and some headroom above `max`.
 * niceTicks(414800) -> [0, 200000, 400000, 600000].
 */
export function niceTicks(max: number, intervals = 3, headroom = 1.25): number[] {
  if (max <= 0) return Array.from({ length: intervals + 1 }, (_, i) => i);
  const raw = (max * headroom) / intervals;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = (STEPS.find((s) => s * magnitude >= raw) ?? 10) * magnitude;
  return Array.from({ length: intervals + 1 }, (_, i) => i * step);
}

/** Smooth path through points (Catmull-Rom as cubic Béziers), in SVG user units. */
export function smoothPath(points: Array<[number, number]>): string {
  if (points.length === 0) return '';
  const [first, ...rest] = points;
  let d = `M${first[0]},${first[1]}`;
  if (rest.length === 0) return d;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${r(c1x)},${r(c1y)} ${r(c2x)},${r(c2y)} ${r(p2[0])},${r(p2[1])}`;
  }
  return d;
}

const r = (v: number) => Math.round(v * 100) / 100;
