/*
 * Closing the dashboard tab signs out (unless Remember me was ticked): see TabSession.tsx. A tab
 * that went through a sign-in page carries a marker in sessionStorage, which the browser keeps
 * for that tab only (and across its reloads) and forgets when the tab closes.
 */

/** sessionStorage key: this tab went through a sign-in page. */
const TAB_KEY = 'clento.tab';
/** The style element that hides the page while a new tab is being checked. */
const COVER_ID = 'clento-tab-check';
/** BroadcastChannel name the dashboard tabs answer on. */
export const TAB_CHANNEL = 'clento-tabs';

export function tabMarked(): boolean {
  try {
    return window.sessionStorage.getItem(TAB_KEY) !== null;
  } catch {
    return true; // Storage blocked: no way to tell tabs apart, so never sign out for it.
  }
}

/** Shows the page again (after the check, or on a sign-in page). */
export function uncoverTab(): void {
  document.getElementById(COVER_ID)?.remove();
}

/** This tab belongs to the current sign-in: called by the sign-in pages and after the check. */
export function markTab(): void {
  try {
    window.sessionStorage.setItem(TAB_KEY, '1');
  } catch {
    // Storage blocked: tabMarked() answers true anyway.
  }
  uncoverTab();
}

/**
 * Runs before the dashboard paints (an inline script in the admin layout, API mode only): in a
 * tab without the marker, hides the page until TabSession has decided, so a closed-and-reopened
 * tab never shows the dashboard before it goes to the login page.
 */
export const TAB_COVER_SCRIPT = `try{if(sessionStorage.getItem(${JSON.stringify(TAB_KEY)})===null){var s=document.createElement('style');s.id=${JSON.stringify(COVER_ID)};s.textContent='body{visibility:hidden}';document.head.appendChild(s)}}catch(e){}`;
