'use client';

import { useMemo, useRef, useState } from 'react';
import { Card, CardBody } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { cn } from '@/lib/cn';
import { scrollBehavior } from '@/lib/motion';
import { FOCUS_RING } from '@/lib/ui';
import { isPhone } from '@/lib/use-phone';
import type { AreaPoint } from '@/types/assign';
import type { BookingRow } from '@/types/booking';
import { STATUS_CHIP, bookingTimeLabel } from './labels';

/** The part of Hyderabad shown, and the smallest size the map is drawn at (px). */
const BOUNDS = { west: 78.322, east: 78.515, north: 17.55, south: 17.355 };
const W = 560;
const H = 380;
/** Room a pin needs, so two never overlap at that size. */
const PIN_H = 36;
const pinWidth = (area: string) => 48 + area.length * 6.6;

const project = (p: { lat: number; lng: number }) => ({
  x: ((p.lng - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * W,
  y: ((BOUNDS.north - p.lat) / (BOUNDS.north - BOUNDS.south)) * H,
});

interface Pin {
  area: string;
  x: number;
  y: number;
}

/**
 * Where each area's pin goes: its real place, nudged until no two pins overlap. Every area takes
 * part, with or without bookings, so a pin never moves when a filter changes.
 */
function placePins(areas: AreaPoint[]): Pin[] {
  const pins = areas.map((a) => ({ area: a.area, w: pinWidth(a.area), ...project(a) }));
  for (let round = 0; round < 200; round++) {
    let moved = false;
    for (let i = 0; i < pins.length; i++) {
      for (let j = i + 1; j < pins.length; j++) {
        const a = pins[i];
        const b = pins[j];
        const overX = (a.w + b.w) / 2 + 4 - Math.abs(a.x - b.x);
        const overY = PIN_H - Math.abs(a.y - b.y);
        if (overX <= 0 || overY <= 0) continue;
        moved = true;
        // Apart along the shorter way out, half each.
        if (overY <= overX) {
          const push = (overY / 2 + 0.5) * (a.y <= b.y ? 1 : -1);
          a.y -= push;
          b.y += push;
        } else {
          const push = (overX / 2 + 0.5) * (a.x <= b.x ? 1 : -1);
          a.x -= push;
          b.x += push;
        }
      }
    }
    for (const p of pins) {
      p.x = Math.min(W - p.w / 2 - 6, Math.max(p.w / 2 + 6, p.x));
      p.y = Math.min(H - PIN_H / 2 - 4, Math.max(PIN_H / 2 + 4, p.y));
    }
    if (!moved) break;
  }
  return pins;
}

/** A road or river through real places, as a smooth line. */
function line(points: [lat: number, lng: number][]): string {
  const p = points.map(([lat, lng]) => project({ lat, lng }));
  let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`;
  for (let i = 1; i < p.length - 1; i++) {
    const mid = { x: (p[i].x + p[i + 1].x) / 2, y: (p[i].y + p[i + 1].y) / 2 };
    d += ` Q${p[i].x.toFixed(1)} ${p[i].y.toFixed(1)} ${mid.x.toFixed(1)} ${mid.y.toFixed(1)}`;
  }
  const end = p[p.length - 1];
  return `${d} L${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}

/* Roughly: the Musi river, Hussain Sagar, and the main roads between the areas. */
const RIVER = line([
  [17.372, 78.3],
  [17.362, 78.37],
  [17.376, 78.42],
  [17.374, 78.47],
  [17.388, 78.54],
]);
const LAKE = project({ lat: 17.4239, lng: 78.4738 });
const ROADS = [
  // Miyapur, Kukatpally, Ameerpet, Himayatnagar
  line([
    [17.52, 78.3],
    [17.497, 78.361],
    [17.494, 78.4],
    [17.437, 78.448],
    [17.401, 78.487],
    [17.35, 78.53],
  ]),
  // Kompally to Secunderabad
  line([
    [17.57, 78.485],
    [17.5, 78.48],
    [17.44, 78.498],
    [17.35, 78.51],
  ]),
  // Gachibowli, Madhapur, Jubilee Hills, Banjara Hills
  line([
    [17.43, 78.3],
    [17.44, 78.349],
    [17.448, 78.391],
    [17.432, 78.407],
    [17.415, 78.435],
    [17.4, 78.53],
  ]),
  // Outer ring, west side
  line([
    [17.57, 78.35],
    [17.46, 78.34],
    [17.41, 78.337],
    [17.34, 78.38],
  ]),
  // Manikonda to Attapur
  line([
    [17.417, 78.342],
    [17.403, 78.386],
    [17.37, 78.43],
    [17.34, 78.47],
  ]),
];

/** On a map wider than the screen, brings a pin to the middle (its left is its centre). */
const centreOn = (map: HTMLElement, pin: HTMLElement | null, behavior: ScrollBehavior) =>
  map.scrollTo({
    left: (pin?.offsetLeft ?? map.scrollWidth / 2) - map.clientWidth / 2,
    behavior,
  });

/** Such a map starts at the chosen area. */
const startAtChosen = (map: HTMLDivElement | null) => {
  if (map) centreOn(map, map.querySelector<HTMLElement>('[aria-pressed="true"]'), 'instant');
};

/*
 * Map view: one pin per area with the number of bookings there (dark where some still need
 * staff), and the chosen area's bookings beside it. A drawn map, not live tiles.
 * TODO(maps): replace with Google Maps, as on Assign staff.
 */
export function BookingMap({
  rows,
  areas,
  onOpen,
}: {
  rows: BookingRow[];
  areas: AreaPoint[];
  onOpen: (id: string) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pins = useMemo(() => placePins(areas), [areas]);
  const byArea = Map.groupBy(rows, (r) => r.area);
  const needsStaff = (area: string) => byArea.get(area)?.some((r) => r.status === 'new') ?? false;
  const shownPins = pins.filter((p) => byArea.has(p.area));
  const selected =
    picked !== null && byArea.has(picked)
      ? picked
      : (shownPins.find((p) => needsStaff(p.area)) ?? shownPins[0])?.area;
  const here = (selected !== undefined && byArea.get(selected)) || [];

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_320px] grid-rows-[minmax(0,1fr)] gap-[var(--card-gap)] phone:grid-cols-[minmax(0,1fr)] phone:grid-rows-none">
      <Card padded={false} fill="stretch" className="relative">
        <div ref={startAtChosen} data-map className="scroll-hidden min-h-0 flex-1 overflow-auto">
          <div
            className="relative h-full w-full bg-silver-soft"
            style={{ minWidth: W, minHeight: H }}
            role="group"
            aria-label="Areas"
          >
            <svg
              aria-hidden
              viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="none"
              className="absolute inset-0 size-full"
            >
              <g
                className="fill-none"
                strokeLinecap="round"
                // Same line widths whatever the map's shape.
                style={{ vectorEffect: 'non-scaling-stroke' }}
              >
                <path
                  d={RIVER}
                  className="stroke-ice"
                  strokeWidth={14}
                  vectorEffect="non-scaling-stroke"
                />
                <ellipse cx={LAKE.x} cy={LAKE.y} rx={15} ry={17} className="fill-ice" />
                {ROADS.map((d, i) => (
                  <path
                    key={d}
                    d={d}
                    className="stroke-road"
                    strokeWidth={i < 3 ? 7 : 4}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </g>
            </svg>
            {shownPins.map((p) => {
              const count = byArea.get(p.area)!.length;
              const isSelected = p.area === selected;
              const need = needsStaff(p.area);
              return (
                <button
                  key={p.area}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${p.area}, ${count} ${count === 1 ? 'booking' : 'bookings'}${need ? ', needs staff' : ''}`}
                  onClick={(event) => {
                    setPicked(p.area);
                    if (!isPhone()) return;
                    const pin = event.currentTarget;
                    const map = pin.closest<HTMLElement>('[data-map]');
                    if (map) centreOn(map, pin, scrollBehavior());
                    listRef.current?.scrollIntoView({
                      block: 'nearest',
                      behavior: scrollBehavior(),
                    });
                  }}
                  style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
                  className={cn(
                    'absolute flex h-[30px] -translate-1/2 cursor-pointer items-center gap-1.5 rounded-full border bg-surface py-[3px] pr-2.5 pl-[3px] text-[11px] font-semibold whitespace-nowrap transition-colors motion-reduce:transition-none phone:h-9',
                    isSelected ? 'z-[1] border-ink' : 'border-surface hover:border-sky',
                    FOCUS_RING,
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'grid size-[22px] place-items-center rounded-full tabular-nums',
                      need ? 'bg-ink text-on-ink' : 'bg-frost text-link',
                    )}
                  >
                    {count}
                  </span>
                  {p.area}
                </button>
              );
            })}
          </div>
        </div>
        <p className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1 px-7 py-3 text-[12px] text-muted phone:px-4">
          <span className="flex items-center gap-2">
            <span aria-hidden className="size-3 rounded-full bg-ink" />
            Needs staff
          </span>
          <span className="flex items-center gap-2">
            <span aria-hidden className="size-3 rounded-full bg-ice" />
            Staffed
          </span>
          <span className="ml-auto phone:ml-0">Positions are approximate.</span>
        </p>
      </Card>

      <Card
        fill
        as="aside"
        aria-labelledby="map-area"
        className="max-h-full self-start phone:max-h-none phone:self-auto"
      >
        <div key={selected} ref={listRef} className="pane-enter flex min-h-0 flex-col">
          <h2 id="map-area" className="mb-2 text-[15px] leading-tight font-bold tracking-[-0.01em]">
            {selected}
            <span className="mt-1 block text-[12px] font-normal tracking-normal text-muted">
              {here.length} {here.length === 1 ? 'booking' : 'bookings'}
            </span>
          </h2>
          <CardBody>
            <ul>
              {here.map((r) => (
                <li key={r.id} className="border-b border-line-soft last:border-0">
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => onOpen(r.id)}
                    className={cn(
                      '-mx-2 my-1 flex w-[calc(100%+16px)] cursor-pointer items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-mist',
                      FOCUS_RING,
                      'focus-visible:-outline-offset-2',
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold phone:whitespace-normal">
                        {r.customerName}
                      </span>
                      <span className="block truncate text-[12px] text-muted phone:whitespace-normal">
                        {bookingTimeLabel(r)}, {r.serviceLabel}
                      </span>
                    </span>
                    <Chip variant={STATUS_CHIP[r.status].variant}>
                      {STATUS_CHIP[r.status].label}
                    </Chip>
                  </button>
                </li>
              ))}
            </ul>
          </CardBody>
        </div>
      </Card>
    </div>
  );
}
