'use client';

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { usePhone } from '@/lib/use-phone';

/**
 * Phones only: a page's main action, fixed to the bottom of the screen where a thumb reaches it.
 * It is rendered at the end of the body, because a container-query ancestor would otherwise
 * decide where fixed is. The page and the toasts leave room for it (globals.css, Toast.tsx).
 */
export function PhoneBar({ label, children }: { label: string; children: ReactNode }) {
  const phone = usePhone();
  if (!phone) return null;
  return createPortal(
    <div role="region" aria-label={label} data-phone-bar className="phone-bar">
      {children}
    </div>,
    document.body,
  );
}
