/** Shared focus ring for every interactive element: 2px violet, 2px offset, keyboard focus only. */
export const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet';

/** Same ring for wrappers around a native control (Input, Select). */
export const FOCUS_WITHIN_RING =
  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-violet';

/** Elements that can take keyboard focus (focus traps, ScrollArea's tabindex check). */
export const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
