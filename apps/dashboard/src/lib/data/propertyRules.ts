/*
 * A customer's property, laid out from their sign-up answers: buildings (their sites first), the
 * floors of each, and the rooms on every floor. Pure functions, shared by the server and the
 * browser, so a corrected answer changes the property at once.
 */
import type { AddedRoom, Building, BusinessProfile, Floor, RoomState } from '@/types/customerApp';
import { num, questionsFor } from './industryRules';

/** A steady number from a text, so sample figures stay the same on every render. */
export function seed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  // Mixed once more: ids that differ in their last character must not follow each other.
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

/** Sample state of a room: most are done by the afternoon. */
function roomState(id: string): RoomState {
  const n = seed(id) % 10;
  return n < 7 ? 'clean' : n < 8 ? 'in-progress' : 'due';
}

/** total split over parts as evenly as it goes, the first ones taking the rest. */
const share = (total: number, parts: number, index: number) =>
  Math.floor(total / parts) + (index < total % parts ? 1 : 0);

export const floorName = (index: number) => (index === 0 ? 'Ground floor' : `Floor ${index}`);

/** Kinds numbered by floor, like a hotel's rooms: 101, 102, 201. */
const NUMBERED = new Set(['Guest room', 'Ward', 'Flat', 'Classroom']);

export function buildProperty(
  { industry, answers }: BusinessProfile,
  sites: { id: string; label: string; address: string }[],
  added: AddedRoom[] = [],
): Building[] {
  const count = Math.max(num(answers, 'buildings'), sites.length, 1);
  const floors = Math.max(num(answers, 'floors'), 1);
  const kinds = questionsFor(industry).flatMap((q) => {
    const answer = answers[q.key];
    if (!q.room) return [];
    // Parking is asked in sq ft: it is one place.
    const total = q.unit
      ? Number(num(answers, q.key) > 0)
      : answer === true
        ? 1
        : num(answers, q.key);
    return total > 0 ? [{ ...q.room, total }] : [];
  });

  return Array.from({ length: count }, (_, b): Building => {
    const site = sites[b];
    const id = site?.id ?? `building-${b + 1}`;
    const levels: Floor[] = [
      ...Array.from({ length: floors }, (_, f) => ({
        id: `${id}-f${f}`,
        name: floorName(f),
        rooms: [],
      })),
      { id: `${id}-out`, name: 'Outside', rooms: [] },
    ];
    for (const kind of kinds) {
      const own = share(kind.total, count, b);
      const first = kind.place === 'upper' && floors > 1 ? 1 : 0;
      const spread = kind.place === 'ground' ? 1 : floors - first;
      let index = 0;
      for (let f = 0; f < (kind.place === 'outside' ? 1 : spread); f += 1) {
        const level = kind.place === 'outside' ? levels[floors] : levels[first + f];
        const here = kind.place === 'outside' ? own : share(own, spread, f);
        for (let r = 0; r < here; r += 1) {
          index += 1;
          const roomId = `${level.id}-${kind.name.toLowerCase().replaceAll(' ', '-')}-${r + 1}`;
          level.rooms.push({
            id: roomId,
            name: NUMBERED.has(kind.name)
              ? `${kind.name === 'Ward' ? 'Ward ' : ''}${first + f || 'G'}${String(r + 1).padStart(2, '0')}`
              : own === 1
                ? kind.name
                : `${kind.name} ${index}`,
            kind: kind.name,
            state: roomState(roomId),
          });
        }
      }
    }
    for (const room of added) {
      if (room.buildingId !== id) continue;
      levels
        .find((l) => l.id === room.floorId)
        ?.rooms.push({ id: room.id, name: room.name, kind: room.kind, state: 'due' });
    }
    return {
      id,
      name: site?.label ?? `Building ${b + 1}`,
      address: site?.address ?? '',
      // The floors always show, so a room can be added to an empty one; outside only when used.
      floors: levels.filter((l, i) => i < floors || l.rooms.length > 0),
    };
  });
}

/** "12 guest rooms, 2 washrooms": what is on a floor, most first. */
export function roomSummary(floor: Floor): string {
  const counts = new Map<string, number>();
  for (const r of floor.rooms) counts.set(r.kind, (counts.get(r.kind) ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([kind, n]) => (n === 1 ? `1 ${lower(kind)}` : `${n} ${plural(lower(kind))}`))
    .join(', ');
}

const lower = (kind: string) => (kind === 'ICU' ? kind : kind.toLowerCase());
const plural = (word: string) =>
  word === 'ICU'
    ? 'ICUs'
    : /(s|sh|ch)$/.test(word)
      ? `${word}es`
      : /[^aeiou]y$/.test(word)
        ? `${word.slice(0, -1)}ies`
        : `${word}s`;
