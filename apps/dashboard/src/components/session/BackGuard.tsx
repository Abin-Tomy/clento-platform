'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useSignOut } from './AccountProvider';
import { ENTRY_KEY, STORAGE_KEY, storedId } from './backGuardMarker';

/*
 * Asks before the browser's Back button leaves the dashboard, because leaving signs the person
 * out. Only the browser's Back button: links, the rail and in-app buttons are not affected, and
 * Back between dashboard pages works as usual.
 *
 * How: the first dashboard page of a sign-in gets a marker in its history state, and a copy of
 * the same page is pushed after it. Back from the first page lands on the marked entry (same URL,
 * so nothing visible changes) and opens the popup. Stay goes forward again; Continue signs out.
 *
 * The marker id lives in sessionStorage for this tab, so a reload does not add another entry; it
 * is cleared at sign-out and when a sign-in page opens, so the next sign-in marks its own first
 * page. Browsers skip history entries a page adds before the person has interacted with it, so
 * the copy is pushed only once they have (on load if they already have, else at the first click
 * or key press).
 */

function arm(): void {
  if (storedId()) return;
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, id);
  } catch {
    return; // Without storage a reload would mark a second entry; go without the popup.
  }
  // Keep Next's own state (__NA and its tree) on both entries, so its router restores them.
  const state = { ...(window.history.state as Record<string, unknown> | null) };
  delete state[ENTRY_KEY];
  window.history.replaceState({ ...state, [ENTRY_KEY]: id }, '');
  window.history.pushState(state, '');
}

export function BackGuard() {
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const armOnce = () => {
      window.removeEventListener('pointerdown', armOnce, true);
      window.removeEventListener('keydown', armOnce, true);
      arm();
    };
    if (navigator.userActivation?.hasBeenActive) arm();
    else {
      window.addEventListener('pointerdown', armOnce, true);
      window.addEventListener('keydown', armOnce, true);
    }

    const onPopState = (event: PopStateEvent) => {
      const id = storedId();
      const state = event.state as Record<string, unknown> | null;
      if (id && state?.[ENTRY_KEY] === id) setOpen(true);
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('pointerdown', armOnce, true);
      window.removeEventListener('keydown', armOnce, true);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  function stay() {
    setOpen(false);
    window.history.forward();
  }

  function leave() {
    setLeaving(true);
    signOut();
  }

  return (
    <Modal
      open={open}
      onClose={leaving ? () => {} : stay}
      title="You'll be signed out"
      description="Going back leaves the dashboard and signs you out. Do you want to continue?"
      maxWidth={400}
      // Opens as the browser goes Back: shown at once, without the card's ease-in.
      animate={false}
      footer={
        <>
          <Button variant="secondary" autoFocus onClick={stay} disabled={leaving}>
            Stay signed in
          </Button>
          <Button variant="primary" onClick={leave} loading={leaving}>
            Continue
          </Button>
        </>
      }
    />
  );
}
