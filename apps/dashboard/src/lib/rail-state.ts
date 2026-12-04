'use client';

import { useSyncExternalStore } from 'react';

/*
 * Rail open/closed state, remembered in localStorage.
 * The server snapshot is always "closed", so server HTML and the first client render match
 * (no hydration mismatch); React then re-renders with the saved value.
 */
const STORAGE_KEY = 'clento.rail';
const CHANGE_EVENT = 'clento:rail-change';

// Fallback when localStorage is unavailable (private mode, blocked storage).
let memoryOpen = false;

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function getSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'open';
  } catch {
    return memoryOpen;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

export function useRailOpen(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function setRailOpen(open: boolean): void {
  memoryOpen = open;
  try {
    window.localStorage.setItem(STORAGE_KEY, open ? 'open' : 'closed');
  } catch {
    // Storage unavailable: getSnapshot falls back to memoryOpen for this page view.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
