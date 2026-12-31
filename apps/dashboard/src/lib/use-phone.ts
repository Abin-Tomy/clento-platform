'use client';

import { useSyncExternalStore } from 'react';

/** The same query as the phone: variant in globals.css. Change both together. */
const QUERY = '(width < 61.25rem), (height < 30rem)';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Whether the phone layout is showing, for handlers. Browser only. */
export const isPhone = () => window.matchMedia(QUERY).matches;

/**
 * Whether the phone layout is showing. Only for what CSS cannot do (a panel that becomes a
 * sheet); use the phone: variant for styling. The server and the first render say false, so what
 * it replaces should also be phone:hidden.
 */
export function usePhone(): boolean {
  return useSyncExternalStore(subscribe, isPhone, () => false);
}
