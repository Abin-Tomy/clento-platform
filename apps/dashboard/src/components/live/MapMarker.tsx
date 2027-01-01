'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Marker, type Map } from 'maplibre-gl';
import { prefersReducedMotion } from '@/lib/motion';

/**
 * React content at a place on the map. With glideMs it slides to a new position over that time
 * instead of jumping, except for people who asked for less motion.
 */
export function MapMarker({
  map,
  lat,
  lng,
  offsetX = 0,
  front = false,
  glideMs = 0,
  children,
}: {
  map: Map;
  lat: number;
  lng: number;
  /** Moves it sideways, in px: people at the same place stand next to each other. */
  offsetX?: number;
  front?: boolean;
  glideMs?: number;
  children: ReactNode;
}) {
  const [element] = useState(() => document.createElement('div'));
  const marker = useRef<Marker | null>(null);

  // Before the effect that places it, which runs next on the first render too.
  useEffect(() => {
    const m = new Marker({ element }).setLngLat([lng, lat]).addTo(map);
    // The library names every marker "Map marker"; what is inside has its own name.
    element.removeAttribute('aria-label');
    element.removeAttribute('role');
    marker.current = m;
    return () => {
      m.remove();
      marker.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- made once; the next effect moves it
  }, [map, element]);

  useEffect(() => {
    const m = marker.current;
    if (!m) return;
    const from = m.getLngLat();
    if (!glideMs || prefersReducedMotion()) {
      m.setLngLat([lng, lat]);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start) / glideMs);
      m.setLngLat([from.lng + (lng - from.lng) * t, from.lat + (lat - from.lat) * t]);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [lat, lng, glideMs]);

  useEffect(() => {
    marker.current?.setOffset([offsetX, 0]);
  }, [offsetX]);
  useEffect(() => {
    const own = marker.current?.getElement();
    if (own) own.style.zIndex = front ? '2' : '1';
  }, [front]);

  return createPortal(children, element);
}
