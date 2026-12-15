'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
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
   * than its three tabs).
   */
  overflow?: 'wrap' | 'scroll';
  /** Classes for the tab panel. Defaults to a 16px top margin. */
  panelClassName?: string;
  className?: string;
}

/**
 * Pill tabs. Arrow keys (and Home/End) move between tabs and select them; roving tabindex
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
    if (overflow !== 'scroll' || selected === undefined) return;
    tabRefs.current.get(selected)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [overflow, selected]);

  const segmented = variant === 'segmented';
  const pill = variant === 'pill';

  const tablist = (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={cn(
        'flex items-center gap-[7px]',
        overflow === 'scroll'
          ? // 4px of padding (cancelled by the negative margin) keeps the focus ring unclipped.
            '-m-1 [scrollbar-width:none] flex-nowrap overflow-x-auto p-1 [&::-webkit-scrollbar]:hidden'
          : 'flex-wrap',
      )}
    >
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
              'inline-flex items-center gap-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none',
              segmented
                ? // 03-overview: 27px pill, ~10px padding; the inactive pill is white.
                  cn(
                    'h-[27px] px-2.5',
                    isActive ? 'bg-ink text-white' : 'bg-white text-ink/70 hover:text-ink',
                  )
                : pill
                  ? // 05-bookings: 32px pill, 16px padding; the inactive pill is mist, label muted.
                    cn(
                      'h-8 px-4',
                      isActive ? 'bg-ink text-white' : 'bg-mist text-muted hover:text-ink',
                    )
                  : // 07-orders: 32px pill, 14px padding; the inactive pill is white on the card.
                    cn(
                      'h-8 px-3.5',
                      isActive ? 'bg-ink text-white' : 'bg-white text-muted hover:text-ink',
                    ),
              FOCUS_RING,
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  // 13px-tall count pill: lavender when active, chip grey otherwise.
                  'rounded-full px-1.5 text-[9px] leading-[13px] font-bold tabular-nums',
                  isActive ? 'bg-lavender text-ink' : 'bg-chip text-ink',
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
