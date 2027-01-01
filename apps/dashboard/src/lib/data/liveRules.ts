/*
 * Live map rules: where a person is along a trip, and the list's tabs and search. Pure functions
 * over plain records, no mock imports and no 'server-only'.
 */
import { formatTime } from '@/lib/format';
import type { LivePerson, LivePoint, LiveStatus, LiveTab, PlacedPerson } from '@/types/live';
import { km } from './assignRules';

export const LIVE_TABS: readonly LiveTab[] = [
  'all',
  'on-the-way',
  'on-site',
  'available',
  'offline',
];
export const LIVE_TAB_LABELS: Record<LiveTab, string> = {
  all: 'All',
  'on-the-way': 'On the way',
  'on-site': 'On site',
  available: 'Available',
  offline: 'No signal',
};

/** Trip minutes that pass per minute watched: the sample trips run fast, so they are seen to move. */
export const SAMPLE_SPEED = 10;

/** Reads an encoded polyline (5 decimals), the usual format of route services. */
export function decodePath(encoded: string): LivePoint[] {
  const out: LivePoint[] = [];
  let i = 0;
  const next = () => {
    let shift = 0;
    let value = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(i++) - 63;
      value |= (byte & 31) << shift;
      shift += 5;
    } while (byte >= 32);
    return value & 1 ? ~(value >> 1) : value >> 1;
  };
  let lat = 0;
  let lng = 0;
  while (i < encoded.length) {
    lat += next();
    lng += next();
    out.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return out;
}

/** The point a share of the way along a path, and the path from there on. */
export function along(path: LivePoint[], share: number): { ahead: LivePoint[]; kmLeft: number } {
  const steps = path.slice(1).map((p, i) => km(path[i], p));
  const total = steps.reduce((sum, d) => sum + d, 0);
  let walked = Math.min(Math.max(share, 0), 1) * total;
  const kmLeft = total - walked;
  for (let i = 0; i < steps.length; i++) {
    if (walked < steps[i]) {
      const t = walked / steps[i];
      const here = {
        lat: path[i].lat + (path[i + 1].lat - path[i].lat) * t,
        lng: path[i].lng + (path[i + 1].lng - path[i].lng) * t,
      };
      return { ahead: [here, ...path.slice(i + 1)], kmLeft };
    }
    walked -= steps[i];
  }
  return { ahead: path.slice(-1), kmLeft: 0 };
}

/** Where someone is after the map has been watched for some seconds. At the end they are on site. */
export function placeAt(p: LivePerson, seconds: number): PlacedPerson {
  if (!p.trip) return { ...p, ahead: [], kmLeft: 0, minutesLeft: 0 };
  const share = p.trip.done + (seconds * SAMPLE_SPEED) / 60 / p.trip.minutes;
  const { ahead, kmLeft } = along(p.trip.path, share);
  if (share >= 1)
    return { ...p, status: 'on-site', point: ahead[0], ahead: [], kmLeft: 0, minutesLeft: 0 };
  return {
    ...p,
    point: ahead[0],
    ahead,
    kmLeft,
    minutesLeft: Math.max(1, Math.round((1 - share) * p.trip.minutes)),
  };
}

export const inLiveTab = (p: { status: LiveStatus }, tab: LiveTab) =>
  tab === 'all' || p.status === tab;

/** Name, role, and the place they are at or going to. */
export function liveMatches(p: LivePerson, q: string): boolean {
  const needle = q.toLowerCase();
  return [p.name, p.role, p.place.name, p.place.address].some((t) =>
    t.toLowerCase().includes(needle),
  );
}

/** One line on what they are doing: "To Banjara Hills store, 10 min". */
export function whereabouts(p: PlacedPerson): string {
  if (p.status === 'on-the-way') return `To ${p.place.name}, ${p.minutesLeft} min`;
  if (p.status === 'offline') return `Last seen ${formatTime(p.seenAt)}, ${p.place.name}`;
  return `At ${p.place.name}`;
}
