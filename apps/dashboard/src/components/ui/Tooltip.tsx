'use client';

import { useEffect, useState, type FocusEvent, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';

/** The rail's white pill tooltip (closed rail labels, toggle buttons). */
const TOOLTIP_CLASS =
  'pointer-events-none fixed z-[60] -translate-y-1/2 rounded-full bg-popup px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap text-ink shadow-md shadow-black/10 motion-safe:animate-[tooltip-in_150ms_ease-out]';

interface Anchor {
  left: number;
  top: number;
  target: Element;
}

/** Hides the tooltip on screen, so a hover never stacks on a focus tooltip. */
let hideShown: (() => void) | null = null;

function measure(target: Element, offset: number): Anchor {
  const r = target.getBoundingClientRect();
  return { left: r.right + offset, top: r.top + r.height / 2, target };
}

/**
 * A hover and keyboard-focus tooltip rendered through a portal at fixed coordinates, so a
 * scrolling or clipping parent (the rail's nav region) never cuts it off. Visual only: give the
 * trigger its own accessible name (aria-label). Hides on scroll, Escape and pointer leave.
 */
export function useTooltip(label: string, { offset = 12 }: { offset?: number } = {}) {
  const [anchor, setAnchor] = useState<Anchor | null>(null);

  useEffect(() => {
    if (!anchor) return;
    const hide = () => setAnchor(null);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && hide();
    // The trigger can move without a scroll (the rail animating its width): follow it.
    const follow = () => {
      if (!anchor.target.isConnected) return hide();
      const next = measure(anchor.target, offset);
      if (next.left !== anchor.left || next.top !== anchor.top) setAnchor(next);
    };
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    window.addEventListener('keydown', onKey);
    document.addEventListener('transitionend', follow, true);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('transitionend', follow, true);
    };
  }, [anchor, offset]);

  const place = (target: Element) => {
    const hide = () => setAnchor(null);
    if (hideShown !== hide) hideShown?.();
    hideShown = hide;
    setAnchor(measure(target, offset));
  };

  const triggerProps = {
    onMouseEnter: (event: MouseEvent<HTMLElement>) => place(event.currentTarget),
    onMouseLeave: () => setAnchor(null),
    onFocus: (event: FocusEvent<HTMLElement>) => {
      if (event.currentTarget.matches(':focus-visible')) place(event.currentTarget);
    },
    onBlur: () => setAnchor(null),
  };

  const tooltip =
    anchor && typeof document !== 'undefined'
      ? createPortal(
          <span
            aria-hidden
            data-tooltip=""
            className={TOOLTIP_CLASS}
            style={{ left: anchor.left, top: anchor.top }}
          >
            {label}
          </span>,
          document.body,
        )
      : null;

  return { triggerProps, tooltip };
}
