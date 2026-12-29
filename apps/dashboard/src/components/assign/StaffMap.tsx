import { initialsOf } from '@/components/ui/Avatar';
import { cn } from '@/lib/cn';
import type { NeedsStaffBooking, StaffCandidate } from '@/types/assign';

const W = 254;
const H = 200;
const PAD = 22;
/** Smallest span shown, in km, so a lone job pin does not fill the map. */
const MIN_SPAN_KM = 6;

/*
 * Stylised map (06): token-coloured land, roads and a park, with the job and one pin per
 * person in the table (selected in ink, the rest muted), placed by their real offsets in km
 * (equirectangular around the job).
 * TODO(maps): replace with Google Maps.
 */
export function StaffMap({
  job,
  people,
  selectedIds,
  label,
  className,
}: {
  job: NeedsStaffBooking;
  people: StaffCandidate[];
  selectedIds: string[];
  label: string;
  className?: string;
}) {
  const cos = Math.cos((job.point.lat * Math.PI) / 180);
  const offset = (p: { lat: number; lng: number }) => ({
    x: (p.lng - job.point.lng) * 111.32 * cos,
    y: (job.point.lat - p.lat) * 110.57,
  });
  const spots = people.map((p) => ({ person: p, ...offset(p.point) }));
  const reach = Math.max(
    MIN_SPAN_KM / 2,
    ...spots.map((s) => Math.abs(s.x) / ((W - 2 * PAD) / (H - 2 * PAD))),
    ...spots.map((s) => Math.abs(s.y)),
  );
  const scale = (H / 2 - PAD) / reach;
  // People starting from the same place fan out so every pin stays visible.
  const seen = new Map<string, number>();
  const pins = spots.map((s) => {
    const key = `${s.x.toFixed(2)},${s.y.toFixed(2)}`;
    const n = seen.get(key) ?? 0;
    seen.set(key, n + 1);
    // Rings of six: the second ring sits further out so pins never overlap.
    const angle = ((n - 1) * 2 * Math.PI) / 6 + (n > 6 ? Math.PI / 6 : 0);
    const nudge = n === 0 ? 0 : n <= 6 ? 24 : 44;
    return {
      id: s.person.id,
      selected: selectedIds.includes(s.person.id),
      initials: initialsOf(s.person.name),
      x: W / 2 + s.x * scale + nudge * Math.cos(angle),
      y: H / 2 + s.y * scale + nudge * Math.sin(angle),
    };
  });

  return (
    <div className={cn('max-w-[360px] overflow-hidden rounded-[16px]', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="block h-auto w-full">
        <rect width={W} height={H} className="fill-silver-soft" />
        <rect x={150} y={30} width={86} height={48} rx={10} className="fill-frost" />
        <g className="fill-none stroke-white" strokeLinecap="round">
          <path d="M-10 120 C 60 108, 120 98, 264 70" strokeWidth={9} />
          <path d="M62 -10 C 70 60, 84 140, 96 210" strokeWidth={7} />
          <path d="M150 -10 C 158 70, 170 140, 184 210" strokeWidth={5} />
          <path d="M-10 168 C 80 160, 170 150, 264 128" strokeWidth={5} />
          <path d="M-10 46 C 60 52, 140 60, 264 40" strokeWidth={4} />
        </g>
        {/* Selected pins last, so they sit on top. */}
        {[...pins.filter((p) => !p.selected), ...pins.filter((p) => p.selected)].map((p) => (
          // The pins glide when another job, or another choice of people, moves them.
          <g
            key={p.id}
            className="glide"
            style={{ transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)` }}
          >
            <circle
              r={11}
              className={cn('stroke-white', p.selected ? 'fill-ink' : 'fill-muted')}
              strokeWidth={2}
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-white text-[8px] font-bold"
            >
              {p.initials}
            </text>
          </g>
        ))}
        <circle cx={W / 2} cy={H / 2} r={13} className="fill-ink stroke-white" strokeWidth={2} />
        <text
          x={W / 2}
          y={H / 2}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-white text-[8px] font-bold"
        >
          Job
        </text>
      </svg>
    </div>
  );
}
