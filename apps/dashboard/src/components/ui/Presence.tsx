'use client';

import {
  Component,
  createContext,
  useCallback,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';

/*
 * Exits. React removes an element at once, so something that should leave with a transition has
 * to stay until that transition ends. These helpers wait for the element's own CSS transitions
 * (no timers to keep in step with globals.css); with none running, it leaves at once.
 */

/** Resolves when the CSS transitions running in an element are over. Endless spinners are ignored. */
export function transitionsDone(el: Element | null): Promise<unknown> {
  // getAnimations is missing in jsdom and very old browsers: nothing to wait for there.
  const running = el?.getAnimations?.({ subtree: true }) ?? [];
  return Promise.allSettled(
    running.filter((a) => a instanceof CSSTransition).map((a) => a.finished),
  );
}

/**
 * Keeps an element in the page until it has left. Render it while this is true, with the ref and
 * data-state={open ? 'open' : 'closed'}, and let CSS transition the closed state.
 */
export function usePresence(open: boolean, ref: RefObject<HTMLElement | null>): boolean {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  useLayoutEffect(() => {
    if (open || !mounted) return;
    let reopened = false;
    void transitionsDone(ref.current).then(() => {
      if (!reopened) setMounted(false);
    });
    return () => {
      reopened = true;
    };
  }, [open, mounted, ref]);

  return mounted;
}

/** While on, keeps showing its last children: what is leaving must not change or empty. */
export class Hold extends Component<{ on: boolean; children: ReactNode }> {
  shouldComponentUpdate(next: { on: boolean }) {
    return !next.on;
  }
  render() {
    return this.props.children;
  }
}

/** Set by ModalPresence and read by the Modal inside it. */
export const ModalPresenceContext = createContext<{ open: boolean; onExited: () => void } | null>(
  null,
);

/**
 * Mounts a component that renders a Modal only while it is open (so its state starts fresh each
 * time), and keeps it until the dialog has closed:
 *
 *   <ModalPresence open={open}><InviteModal onClose={close} /></ModalPresence>
 */
export function ModalPresence({ open, children }: { open: boolean; children: ReactNode }) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const onExited = useCallback(() => setMounted(false), []);
  const value = useMemo(() => ({ open, onExited }), [open, onExited]);
  if (!mounted) return null;
  return (
    <ModalPresenceContext.Provider value={value}>
      <Hold on={!open}>{children}</Hold>
    </ModalPresenceContext.Provider>
  );
}
