'use client';

import { useEffect } from 'react';

/**
 * Asks the browser to warn before the tab is closed or reloaded, only while `active` (for
 * example while a form is dirty). The listener is removed as soon as it turns false.
 * In-app navigation (links, router.push) is not covered.
 */
export function useBeforeUnload(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older browsers need returnValue set to show the prompt.
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [active]);
}
