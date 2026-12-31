'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
  /** Panel content. Omit to use the tabs as a filter bar (no tabpanel rendered). */
  panel?: ReactNode;
  disabled?: boolean;
}

/**
 * How a tab was chosen. arrow: ArrowLeft/Right, Home or End (selection follows focus).
 * activate: click, or Enter/Space on a focused tab.
 */
export type TabChangeSource = 'arrow' | 'activate';

export interface TabsProps {
  items: TabItem[];
  /** Controlled selected id. */
  value?: string;
  /** Uncontrolled initial id. Defaults to the first enabled tab. */
  defaultValue?: string;
  onValueChange?: (id: string, source: TabChangeSource) => void;
  /** Accessible name for the tab list. */
  'aria-label': string;
  /**
   * default: 32px pills, inactive pill white with a muted label, for tabs on a card (07-orders).
   * segmented: compact pills, inactive pill white (03-overview Weekly/Monthly).
   * pill: 32px pills, inactive pill mist with a muted label (05-bookings Board/List/Calendar/Map).
   */
  variant?: 'default' | 'segmented' | 'pill';
  /** Content placed left of the tab list on the same row, e.g. the card title. */
  leading?: ReactNode;
  /**
   * wrap (default): tabs wrap onto a new line when the row is too narrow. scroll: one line that
   * scrolls sideways, the selected tab kept in view (16-complaints, where the card is narrower
   * than its three tabs). On phones every row of tabs is one line that scrolls.
   */
  overflow?: 'wrap' | 'scroll';
  /** Classes for the tab panel. Defaults to a 16px top margin. */
  panelClassName?: string;
  className?: string;
}

/** Room kept beside the selected tab when its row scrolls: past the edge fade. */
const EDGE_ROOM = 32;

/**
 * Pill tabs. One ink pill slides to the selected tab (.tab-indicator in globals.css). Arrow keys (and Home/End) move between tabs and select them; roving tabindex
 * keeps only the selected tab in the Tab order.
 */
export function Tabs({
  items,
  value,
  defaultValue,
  onValueChange,
  'aria-label': ariaLabel,
  variant = 'default',
  leading,
  overflow = 'wrap',
  panelClassName = 'mt-4',
  className,
}: TabsProps) {
  const baseId = useId();
  const firstEnabled = items.find((i) => !i.disabled)?.id ?? items[0]?.id;
  const [internal, setInternal] = useState(defaultValue ?? firstEnabled);
  const selected = value ?? internal;
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const listRef = useRef<HTMLDivElement>(null);

  function select(id: string, source: TabChangeSource) {
    if (value === undefined) setInternal(id);
    onValueChange?.(id, source);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const enabled = items.filter((i) => !i.disabled);
    const index = enabled.findIndex((i) => i.id === selected);
    let next: TabItem | undefined;
    if (event.key === 'ArrowRight') next = enabled[(index + 1) % enabled.length];
    else if (event.key === 'ArrowLeft')
      next = enabled[(index - 1 + enabled.length) % enabled.length];
    else if (event.key === 'Home') next = enabled[0];
    else if (event.key === 'End') next = enabled[enabled.length - 1];
    if (!next) return;
    event.preventDefault();
    select(next.id, 'arrow');
    tabRefs.current.get(next.id)?.focus();
  }

  const active = items.find((i) => i.id === selected);
  const tabId = (id: string) => `${baseId}-tab-${id}`;
  const panelId = (id: string) => `${baseId}-panel-${id}`;

  // Scrolling row: bring the selected tab into view when it changes (clicks, arrows, the URL).
  useEffect(() => {
    const list = listRef.current;
    const tab = selected === undefined ? undefined : tabRefs.current.get(selected);
    if (!list || !tab || list.scrollWidth <= list.clientWidth) return;
    // The row only, never the page around it.
    const left = tab.offsetLeft - EDGE_ROOM;
    const right = tab.offsetLeft + tab.offsetWidth + EDGE_ROOM - list.clientWidth;
    if (left < list.scrollLeft) list.scrollTo({ left });
    else if (right > list.scrollLeft) list.scrollTo({ left: right });
  }, [selected]);

  const segmented = variant === 'segmented';
  // A scrolling row is used where the card is narrow: 10px padding and 4px gaps so the tabs
  // usually fit. When they still do not, the row fades at the edge with more tabs past it
  // (.tabs-scroll in globals.css), so a tab reads as scrollable rather than cut off.
  const scroll = overflow === 'scroll';
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const sync = () => {
      const max = list.scrollWidth - list.clientWidth;
      list.toggleAttribute('data-more-left', list.scrollLeft > 1);
      list.toggleAttribute('data-more-right', list.scrollLeft < max - 1);
    };
    sync();
    list.addEventListener('scroll', sync, { passive: true });
    const observer = new ResizeObserver(sync);
    observer.observe(list);
    return () => {
      list.removeEventListener('scroll', sync);
      observer.disconnect();
    };
  }, []);
  const pill = variant === 'pill';

  // Place the sliding pill on the selected tab: on selection, and whenever the row or a tab
  // resizes (wrapping, fonts loading). Written to the DOM directly, so no extra render.
  const indicatorRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const list = listRef.current;
    const indicator = indicatorRef.current;
    if (!list || !indicator) return;
    const place = () => {
      const tab = selected === undefined ? undefined : tabRefs.current.get(selected);
      if (!tab) {
        list.removeAttribute('data-ready');
        return;
      }
      indicator.style.width = `${tab.offsetWidth}px`;
      indicator.style.height = `${tab.offsetHeight}px`;
      indicator.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`;
      list.setAttribute('data-ready', '');
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(list);
    tabRefs.current.forEach((tab) => observer.observe(tab));
    return () => observer.disconnect();
  }, [selected, items]);

  // Sliding starts after the first placement has painted, so the pill never flies in.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const frame = requestAnimationFrame(() => list.setAttribute('data-slide', ''));
    return () => cancelAnimationFrame(frame);
  }, []);

  const tablist = (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={cn(
        'tab-list relative isolate flex items-center',
        scroll ? 'gap-1' : 'gap-[7px]',
        scroll
          ? // 4px of padding (cancelled by the negative margin) keeps the focus ring unclipped.
            'tabs-scroll -m-1 [scrollbar-width:none] flex-nowrap overflow-x-auto p-1 [&::-webkit-scrollbar]:hidden'
          : 'flex-wrap phone:-m-1 phone:[scrollbar-width:none] phone:flex-nowrap phone:overflow-x-auto phone:p-1 phone:[&::-webkit-scrollbar]:hidden',
      )}
    >
      <span ref={indicatorRef} aria-hidden className="tab-indicator" />
      {items.map((item) => {
        const isActive = item.id === selected;
        return (
          <button
            key={item.id}
            ref={(node) => {
              if (node) tabRefs.current.set(item.id, node);
              else tabRefs.current.delete(item.id);
            }}
            type="button"
            role="tab"
            id={tabId(item.id)}
            aria-selected={isActive}
            aria-controls={item.panel !== undefined ? panelId(item.id) : undefined}
            tabIndex={isActive ? 0 : -1}
            disabled={item.disabled}
            onClick={() => select(item.id, 'activate')}
            className={cn(
              // The fill is --tab-fill on ::before; the selected tab's ink is the sliding pill. Its
              // label turns white as the pill arrives.
              'tab-pill inline-flex shrink-0 items-center gap-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none',
              isActive && 'delay-75',
              segmented
                ? // 03-overview: 27px pill, ~10px padding; the inactive pill is white.
                  cn(
                    'h-[27px] px-2.5 phone:px-4 touch:h-11',
                    '[--tab-fill:var(--color-surface)]',
                    isActive ? 'text-on-ink' : 'text-ink/70 hover:text-ink',
                  )
                : pill
                  ? // 05-bookings: 32px pill, 16px padding; the inactive pill is mist, label muted.
                    cn(
                      'h-8 px-4 touch:h-11',
                      '[--tab-fill:var(--color-mist)]',
                      isActive ? 'text-on-ink' : 'text-muted hover:text-ink',
                    )
                  : // 07-orders: 32px pill, 14px padding; the inactive pill is white on the card.
                    cn(
                      'h-8 touch:h-11',
                      scroll ? 'px-2.5' : 'px-3.5',
                      '[--tab-fill:var(--color-surface)]',
                      isActive ? 'text-on-ink' : 'text-muted hover:text-ink',
                    ),
              FOCUS_RING,
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  // 13px-tall count pill: sky when active, chip grey otherwise.
                  'rounded-full px-1.5 text-[9px] leading-[13px] font-bold tabular-nums phone:text-[11px] phone:leading-4',
                  isActive ? 'bg-sky text-black' : 'bg-chip text-ink',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className={className}>
      {leading ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {leading}
          {tablist}
        </div>
      ) : (
        tablist
      )}
      {active?.panel !== undefined && (
        <div
          role="tabpanel"
          id={panelId(active.id)}
          aria-labelledby={tabId(active.id)}
          tabIndex={0}
          className={cn('rounded-2xl', panelClassName, FOCUS_RING)}
        >
          {active.panel}
        </div>
      )}
    </div>
  );
}
