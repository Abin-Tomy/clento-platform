'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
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

export interface TabsProps {
  items: TabItem[];
  /** Controlled selected id. */
  value?: string;
  /** Uncontrolled initial id. Defaults to the first enabled tab. */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Accessible name for the tab list. */
  'aria-label': string;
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
  className,
}: TabsProps) {
  const baseId = useId();
  const firstEnabled = items.find((i) => !i.disabled)?.id ?? items[0]?.id;
  const [internal, setInternal] = useState(defaultValue ?? firstEnabled);
  const selected = value ?? internal;
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  function select(id: string) {
    if (value === undefined) setInternal(id);
    onValueChange?.(id);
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
    select(next.id);
    tabRefs.current.get(next.id)?.focus();
  }

  const active = items.find((i) => i.id === selected);
  const tabId = (id: string) => `${baseId}-tab-${id}`;
  const panelId = (id: string) => `${baseId}-panel-${id}`;

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        onKeyDown={onKeyDown}
        className="flex flex-wrap items-center gap-2"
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
              onClick={() => select(item.id)}
              className={cn(
                // 07-orders: 28px pill, 16px padding, 13px label; inactive labels are muted.
                'inline-flex h-7 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none',
                isActive ? 'bg-ink text-white' : 'text-muted hover:bg-mist hover:text-ink',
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
      {active?.panel !== undefined && (
        <div
          role="tabpanel"
          id={panelId(active.id)}
          aria-labelledby={tabId(active.id)}
          tabIndex={0}
          className={cn('mt-4 rounded-2xl', FOCUS_RING)}
        >
          {active.panel}
        </div>
      )}
    </div>
  );
}
