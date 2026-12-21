/*
 * This tab's marker for the Back popup (BackGuard.tsx): kept apart so sign-out and the sign-in
 * pages can forget it without importing the popup.
 */

/** Key in history.state of the marked entry; its value is this tab's marker id. */
export const ENTRY_KEY = '__clentoBackGuard';
/** sessionStorage key holding this tab's marker id. */
export const STORAGE_KEY = 'clento.backGuard';

export function storedId(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Forgets this tab's marker: called at sign-out and when a sign-in page opens. */
export function clearBackGuard(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: there is no marker to forget.
  }
}
