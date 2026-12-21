'use client';

import { useEffect } from 'react';
import { isSessionRemembered, signOut } from '@/lib/data/actions/auth';
import { TAB_CHANNEL, markTab, tabMarked, uncoverTab } from './tabMarker';

/*
 * Closing the dashboard tab signs out, unless Remember me was ticked (API mode only; the admin
 * layout renders this). A tab that did not go through a sign-in page (closed and opened again, a
 * bookmark, a typed URL) asks the other open dashboard tabs first: if one answers, the person is
 * still using the dashboard and this tab joins in (a link opened in a new tab keeps working).
 * Otherwise the session ends here and the login page opens.
 */

/** How long a new tab waits for another dashboard tab to answer. */
const ANSWER_MS = 300;

let checking = false;

/** True when another open dashboard tab of this sign-in answers within ANSWER_MS. */
function askOtherTabs(): Promise<boolean> {
  if (typeof BroadcastChannel === 'undefined') return Promise.resolve(false);
  // Its own channel, so it outlives a remount of the component (StrictMode in development).
  const channel = new BroadcastChannel(TAB_CHANNEL);
  return new Promise<boolean>((resolve) => {
    const timer = window.setTimeout(() => resolve(false), ANSWER_MS);
    channel.onmessage = (event: MessageEvent) => {
      if (event.data !== 'here') return;
      window.clearTimeout(timer);
      resolve(true);
    };
    channel.postMessage('who');
  }).finally(() => channel.close());
}

export function TabSession() {
  useEffect(() => {
    const channel =
      typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(TAB_CHANNEL);
    // Answer new tabs while this one belongs to the sign-in.
    const answer = (event: MessageEvent) => {
      if (event.data === 'who' && tabMarked()) channel?.postMessage('here');
    };
    channel?.addEventListener('message', answer);

    if (!tabMarked() && !checking) {
      checking = true;
      void (async () => {
        try {
          if ((await askOtherTabs()) || (await isSessionRemembered())) {
            markTab();
            return;
          }
          await signOut(); // Ends the session at the API and opens /login.
        } catch {
          uncoverTab(); // Could not decide (offline): show the page; the API still checks.
        } finally {
          checking = false;
        }
      })();
    }

    return () => {
      channel?.removeEventListener('message', answer);
      channel?.close();
    };
  }, []);
  return null;
}
