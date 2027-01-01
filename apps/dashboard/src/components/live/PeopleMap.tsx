'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  CornersOut,
  MapTrifold,
  Minus,
  Plus,
  Storefront,
  Warehouse,
} from '@phosphor-icons/react/ssr';
import { LngLatBounds, Map as LibreMap, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { initialsOf } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import { whereabouts } from '@/lib/data/liveRules';
import { prefersReducedMotion } from '@/lib/motion';
import type { Theme } from '@/lib/theme';
import { FOCUS_RING } from '@/lib/ui';
import { isPhone } from '@/lib/use-phone';
import type { LivePlace, PlacedPerson } from '@/types/live';
import { MapMarker } from './MapMarker';
import { STATUS_FILL } from './labels';

// The library cannot find its worker file once it is bundled, so the bundler tells it.
setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).href);

/*
 * Street maps from OpenFreeMap (OpenStreetMap data): no key, commercial use allowed, no promise
 * that it is always up. So the styles are our own files (design/map-styles.md), and the people
 * show without waiting for the streets. Only the area on screen is asked for; nothing about
 * people is sent.
 * TODO(maps): Google Maps is the plan in ARCHITECTURE.md, once the client's account exists.
 */
const STYLES = {
  light: '/map/light.json',
  dark: '/map/dark.json',
};
const HYDERABAD: [number, number] = [78.43, 17.45];
/** The styles' name for the street data. */
const STREETS = 'openmaptiles';
/** How long the streets may take before the page says they did not load. */
const STREETS_LIMIT_MS = 12000;
/** Zoom used when a person is picked, unless the map is closer already. */
const PERSON_ZOOM = 13.5;
const TRIPS = 'trips';

const watchTheme = (changed: () => void) => {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
};
const readTheme = (): Theme =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

const moveMs = () => (prefersReducedMotion() ? 0 : 700);

function showAll(map: LibreMap, people: PlacedPerson[], duration: number) {
  if (people.length === 0) return;
  const bounds = new LngLatBounds();
  for (const p of people) bounds.extend([p.point.lng, p.point.lat]);
  // Clear of the buttons on the right and at the top.
  const padding = { top: 72, right: 72, bottom: 44, left: 36 };
  map.fitBounds(bounds, { padding, maxZoom: 14, duration });
}

/** The trips still to drive, with the picked person's marked. */
const tripLines = (people: PlacedPerson[], selectedId: string | null) => ({
  type: 'FeatureCollection' as const,
  features: people
    .filter((p) => p.ahead.length > 1)
    .map((p) => ({
      type: 'Feature' as const,
      properties: { picked: p.id === selectedId },
      geometry: {
        type: 'LineString' as const,
        coordinates: p.ahead.map((a) => [a.lng, a.lat]),
      },
    })),
});

export interface PeopleMapProps {
  people: PlacedPerson[];
  places: LivePlace[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Time between two positions; 0 while the updates are paused. */
  glideMs: number;
  /** Top left corner: what controls the updates. */
  children?: ReactNode;
}

/** The map with a retry when it does not load. */
export function PeopleMap(props: PeopleMapProps) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  return failed ? (
    <div className="grid h-full place-items-center">
      <EmptyState
        icon={MapTrifold}
        title="The map did not open"
        description="The list still shows where everyone is."
        action={
          <Button
            size="sm"
            onClick={() => {
              setFailed(false);
              setAttempt(attempt + 1);
            }}
          >
            Try again
          </Button>
        }
      />
    </div>
  ) : (
    <MapCanvas
      key={attempt}
      {...props}
      onFail={() => setFailed(true)}
      onRetry={() => setAttempt(attempt + 1)}
    />
  );
}

function MapCanvas({
  people,
  places,
  selectedId,
  onSelect,
  glideMs,
  children,
  onFail,
  onRetry,
}: PeopleMapProps & { onFail: () => void; onRetry: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<LibreMap | null>(null);
  const [streets, setStreets] = useState<'loading' | 'ready' | 'failed'>('loading');
  const theme = useSyncExternalStore<Theme>(watchTheme, readTheme, () => 'light');
  // What the map's own events need when they fire, without making the map again.
  const latest = useRef({ people, selectedId, theme, onFail });
  useEffect(() => {
    latest.current = { people, selectedId, theme, onFail };
  });

  useEffect(() => {
    if (!box.current) return;
    let made: LibreMap;
    try {
      made = new LibreMap({
        container: box.current,
        style: STYLES[latest.current.theme],
        center: HYDERABAD,
        zoom: 10.5,
        minZoom: 8,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
        // On a phone one finger scrolls the page, two move the map.
        cooperativeGestures: isPhone(),
        locale: { 'Map.Title': 'Map of Hyderabad. Arrow keys move it, plus and minus zoom.' },
      });
    } catch {
      // No WebGL.
      queueMicrotask(() => latest.current.onFail());
      return;
    }
    made.touchZoomRotate.disableRotation();
    let styled = false;
    let drawn = false;
    const late = () => {
      if (!drawn) setStreets('failed');
    };
    const limit = setTimeout(late, STREETS_LIMIT_MS);
    made.on('error', (e) => {
      if (!styled) latest.current.onFail();
      // Once streets have shown, one tile missing is nothing to report.
      else if ('sourceId' in e && e.sourceId === STREETS) late();
    });
    // Streets are on the screen. It can still come after the page said they were late. A source
    // that failed counts as loaded, so this looks at what was drawn.
    made.on('idle', () => {
      if (drawn || !made.queryRenderedFeatures().some((f) => f.source === STREETS)) return;
      drawn = true;
      setStreets('ready');
      // The credits fold on a phone, where they would cover the map; (i) opens them.
      if (isPhone())
        made
          .getContainer()
          .querySelector('.maplibregl-compact-show')
          ?.classList.remove('maplibregl-compact-show');
    });
    // Again after every change of style, which removes what was drawn.
    made.on('style.load', () => {
      const first = !styled;
      styled = true;
      const css = getComputedStyle(document.documentElement);
      const color = css.getPropertyValue('--color-link').trim();
      const { people: now, selectedId: picked } = latest.current;
      made.addSource(TRIPS, { type: 'geojson', data: tripLines(now, picked) });
      made.addLayer({
        id: TRIPS,
        type: 'line',
        source: TRIPS,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': color,
          'line-width': ['case', ['get', 'picked'], 5, 3],
          'line-opacity': ['case', ['get', 'picked'], 0.9, 0.45],
        },
      });
      if (!first) return;
      const person = now.find((p) => p.id === picked);
      if (person) made.jumpTo({ center: [person.point.lng, person.point.lat], zoom: PERSON_ZOOM });
      else showAll(made, now, 0);
      setMap(made);
    });
    return () => {
      clearTimeout(limit);
      setMap(null);
      made.remove();
    };
  }, []);

  const shownTheme = useRef(theme);
  useEffect(() => {
    if (!map || shownTheme.current === theme) return;
    shownTheme.current = theme;
    map.setStyle(STYLES[theme], { diff: false });
  }, [map, theme]);

  useEffect(() => {
    map?.getSource<GeoJSONSource>(TRIPS)?.setData(tripLines(people, selectedId));
  }, [map, people, selectedId]);

  // Goes to a person once when they are picked; after that the map is the viewer's to move.
  useEffect(() => {
    const person = latest.current.people.find((p) => p.id === selectedId);
    if (!map || !person) return;
    map.easeTo({
      center: [person.point.lng, person.point.lat],
      zoom: Math.max(map.getZoom(), PERSON_ZOOM),
      duration: moveMs(),
    });
  }, [map, selectedId]);

  /** Where people share a place, how far each stands from its middle. */
  const offsets = useMemo(() => {
    const at = Map.groupBy(people, (p) =>
      p.status === 'on-the-way' ? p.id : `${p.point.lat},${p.point.lng}`,
    );
    return new Map(
      [...at.values()].flatMap((group) =>
        group.map((p, i) => [p.id, (i - (group.length - 1) / 2) * 30] as const),
      ),
    );
  }, [people]);

  const control = cn(
    'grid size-9 cursor-pointer place-items-center rounded-full border border-line bg-popup text-ink hover:bg-mist touch:size-11',
    FOCUS_RING,
  );

  return (
    <div className="relative h-full">
      {/* The library sets position: relative on its container, so the size is on a wrapper.
          isolate keeps the markers under the buttons. */}
      <div className="absolute inset-0 isolate">
        <div ref={box} data-live-map className="size-full bg-silver-soft" />
      </div>
      {streets !== 'ready' && (
        <div
          role="status"
          className="absolute bottom-4 left-4 flex max-w-[calc(100%-32px)] flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[18px] border border-line bg-popup px-3.5 py-2 text-[12px] text-ink"
        >
          {streets === 'loading'
            ? 'Loading the streets'
            : 'The streets did not load. Everyone is still shown where they are.'}
          {streets === 'failed' && (
            <Button size="sm" variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          )}
        </div>
      )}
      <div className="absolute top-4 left-4">{children}</div>
      {map && (
        <div className="absolute top-4 right-4 flex flex-col gap-2">
          <button
            type="button"
            className={control}
            aria-label="Zoom in"
            onClick={() => map.zoomIn({ duration: moveMs() / 2 })}
          >
            <Plus size={16} weight="bold" aria-hidden />
          </button>
          <button
            type="button"
            className={control}
            aria-label="Zoom out"
            onClick={() => map.zoomOut({ duration: moveMs() / 2 })}
          >
            <Minus size={16} weight="bold" aria-hidden />
          </button>
          <button
            type="button"
            className={control}
            aria-label="Show everyone"
            title="Show everyone"
            onClick={() => showAll(map, people, moveMs())}
          >
            <CornersOut size={18} weight="duotone" aria-hidden />
          </button>
        </div>
      )}
      {map &&
        places.map((place) => {
          const PlaceIcon = place.kind === 'store' ? Storefront : Warehouse;
          return (
            <MapMarker key={place.id} map={map} lat={place.lat} lng={place.lng} offsetX={0}>
              <span
                role="img"
                aria-label={place.name}
                title={place.name}
                className="grid size-[26px] place-items-center rounded-[9px] border border-line bg-popup text-link"
              >
                <PlaceIcon size={16} weight="duotone" aria-hidden />
              </span>
            </MapMarker>
          );
        })}
      {map &&
        people.map((p) => {
          const picked = p.id === selectedId;
          return (
            <MapMarker
              key={p.id}
              map={map}
              lat={p.point.lat}
              lng={p.point.lng}
              offsetX={offsets.get(p.id) ?? 0}
              front={picked}
              glideMs={p.trip ? glideMs : 0}
            >
              <button
                type="button"
                aria-pressed={picked}
                aria-label={`${p.name}. ${whereabouts(p)}`}
                title={p.name}
                onClick={() => onSelect(p.id)}
                className={cn(
                  'touch-area relative grid size-[34px] cursor-pointer place-items-center rounded-full border-2 border-popup text-[11px] font-bold',
                  STATUS_FILL[p.status],
                  picked && 'outline-2 outline-offset-1 outline-ink',
                  FOCUS_RING,
                )}
              >
                {initialsOf(p.name)}
                {picked && (
                  <span
                    aria-hidden
                    className="absolute top-full left-1/2 mt-1.5 -translate-x-1/2 rounded-full bg-popup px-2.5 py-1 text-[11px] leading-none font-semibold whitespace-nowrap text-ink"
                  >
                    {p.name}
                  </span>
                )}
              </button>
            </MapMarker>
          );
        })}
    </div>
  );
}
