'use client';

import { useEffect, useRef, type CSSProperties, type HTMLAttributes, type Ref } from 'react';
import { cn } from '@/lib/cn';
import { FOCUSABLE } from '@/lib/ui';

export interface ScrollAreaProps extends HTMLAttributes<HTMLElement> {
  /** Rendered element. main for the shell's content region. */
  as?: 'div' | 'main' | 'nav';
  /** Soft edge fade where more content exists: top, bottom, or both. */
  fade?: 'none' | 'top' | 'bottom' | 'both';
  /** Keeps a focused row clear of a sticky header of this height (px). */
  scrollPaddingTop?: number;
  /** Scroll direction. both: tables that also scroll sideways in their card. */
  axis?: 'y' | 'both';
  /** slim (default): the 6px fading thumb with a stable gutter. hidden: no scrollbar (rail). */
  scrollbar?: 'slim' | 'hidden';
  ref?: Ref<HTMLElement>;
}

const SCROLL_IDLE_MS = 700;

/**
 * Scroll container with the slim scrollbar (globals.css .scroll-area): a 6px rounded thumb that
 * shows while the area is hovered or scrolling and fades out after, a stable gutter so content
 * never shifts, and optional edge fades (a luminance mask, so no transparent gradient stops).
 * Without a focusable child it takes tabindex 0 so the keyboard can scroll it.
 */
export function ScrollArea({
  as: Tag = 'div',
  fade = 'none',
  scrollPaddingTop,
  axis = 'y',
  scrollbar = 'slim',
  className,
  style,
  ref,
  children,
  ...rest
}: ScrollAreaProps) {
  const own = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = own.current;
    if (!el) return;
    let idle: ReturnType<typeof setTimeout> | undefined;
    const measure = () => {
      el.toggleAttribute('data-more-top', el.scrollTop > 1);
      el.toggleAttribute('data-more-bottom', el.scrollTop + el.clientHeight < el.scrollHeight - 1);
      // Keyboard access only when nothing inside can take focus.
      if (el.querySelector(FOCUSABLE)) el.removeAttribute('tabindex');
      else if (el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth)
        el.setAttribute('tabindex', '0');
      else el.removeAttribute('tabindex');
    };
    const onScroll = () => {
      el.setAttribute('data-scrolling', '');
      clearTimeout(idle);
      idle = setTimeout(() => el.removeAttribute('data-scrolling'), SCROLL_IDLE_MS);
      measure();
    };
    measure();
    el.addEventListener('scroll', onScroll, { passive: true });
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    for (const child of Array.from(el.children)) resize.observe(child);
    const mutations = new MutationObserver(measure);
    mutations.observe(el, { childList: true, subtree: true });
    return () => {
      clearTimeout(idle);
      el.removeEventListener('scroll', onScroll);
      resize.disconnect();
      mutations.disconnect();
    };
  }, []);

  const setRef = (node: HTMLElement | null) => {
    own.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLElement | null }).current = node;
  };

  return (
    <Tag
      {...rest}
      ref={setRef}
      data-fade={fade === 'none' ? undefined : fade}
      style={
        scrollPaddingTop !== undefined ? ({ ...style, scrollPaddingTop } as CSSProperties) : style
      }
      className={cn(
        'scroll-area relative focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet',
        axis === 'y' ? 'overflow-x-hidden overflow-y-auto' : 'overflow-auto',
        scrollbar === 'hidden' && 'scroll-hidden',
        className,
      )}
    >
      {children}
    </Tag>
  );
}
