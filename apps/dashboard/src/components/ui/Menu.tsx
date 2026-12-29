'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';
import type { Icon } from '@phosphor-icons/react';
import { Check } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import { usePresence } from './Presence';

export interface MenuItem {
  id: string;
  label: string;
  icon?: Icon;
  /** Right of the label when not checked, e.g. a "Soon" chip. */
  trailing?: ReactNode;
  /** Radio-style item (menuitemradio): shows a check while true. */
  checked?: boolean;
  disabled?: boolean;
  /** Why it is disabled. Shown as a tooltip on hover and focus, and read with the item. */
  disabledReason?: string;
  /** Destructive action: label in the danger colour. */
  danger?: boolean;
  onSelect?: () => void;
}

/** Props to spread on the trigger button. */
export interface MenuTriggerProps {
  ref: Ref<HTMLButtonElement>;
  id: string;
  'aria-haspopup': 'menu';
  'aria-expanded': boolean;
  'aria-controls': string;
  onClick: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

export interface MenuProps {
  /** Render prop: the button that opens the menu. Spread the given props onto it. */
  trigger: (props: MenuTriggerProps) => ReactNode;
  items: MenuItem[];
  /** Accessible name of the menu; also shown as a muted heading when showHeading is set. */
  label: string;
  /** Show the label above the items, e.g. "Switch city" (19-overlays-states). */
  showHeading?: boolean;
  /** Which edge of the trigger the menu lines up with. Default start. */
  align?: 'start' | 'end';
  /** Menu width in px. Default 220. */
  width?: number;
  className?: string;
}

/**
 * Menu button (WAI-ARIA menu pattern). Enter, Space or ArrowDown on the trigger opens it on the
 * first item, ArrowUp on the last. Arrows, Home and End move; Enter or Space picks; Escape closes
 * and returns focus to the trigger; Tab or a click outside closes it. Disabled items stay
 * focusable so their reason can be read, but picking them does nothing.
 */
export function Menu({
  trigger,
  items,
  label,
  showHeading = false,
  align = 'start',
  width = 220,
  className,
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const baseId = useId();
  const triggerId = `${baseId}-trigger`;
  const menuId = `${baseId}-menu`;
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const mounted = usePresence(open, menuRef);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function openAt(index: number) {
    setActive(index);
    setOpen(true);
  }
  function close(returnFocus: boolean) {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }

  // Focus follows the active item while open.
  useEffect(() => {
    if (open) itemRefs.current[active]?.focus();
  }, [open, active]);

  // A press outside the menu and its trigger closes it (focus stays where the user put it).
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openAt(0);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openAt(items.length - 1);
    }
  }

  function pick(item: MenuItem) {
    if (item.disabled) return;
    close(true);
    item.onSelect?.();
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = items.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: active === last ? 0 : active + 1,
      ArrowUp: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className={cn('relative inline-flex', className)}>
      {trigger({
        ref: triggerRef,
        id: triggerId,
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'aria-controls': menuId,
        onClick: () => (open ? close(false) : openAt(0)),
        onKeyDown: onTriggerKeyDown,
      })}
      {mounted && (
        <div
          ref={menuRef}
          data-state={open ? 'open' : 'closed'}
          data-align={align}
          inert={!open}
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKeyDown}
          style={{ width }}
          // 19-overlays-states: 28px radius, 10px inset, a soft drop shadow so it floats.
          className={cn(
            'popup absolute top-[calc(100%+8px)] z-40 rounded-[28px] border border-card-border bg-popup p-2.5 text-[13px] text-ink shadow-xl shadow-black/10',
            align === 'end' ? 'right-0' : 'left-0',
          )}
        >
          {showHeading && (
            <p aria-hidden className="px-2.5 pt-1 pb-[7px] text-[11px] text-muted">
              {label}
            </p>
          )}
          {items.map((item, index) => {
            const ItemIcon = item.icon;
            const reasonId = item.disabledReason ? `${baseId}-reason-${item.id}` : undefined;
            const radio = item.checked !== undefined;
            return (
              <div key={item.id} className="group relative">
                <button
                  ref={(node) => {
                    itemRefs.current[index] = node;
                  }}
                  type="button"
                  role={radio ? 'menuitemradio' : 'menuitem'}
                  aria-checked={radio ? item.checked : undefined}
                  aria-disabled={item.disabled || undefined}
                  aria-describedby={reasonId}
                  tabIndex={index === active ? 0 : -1}
                  onClick={() => pick(item)}
                  onMouseEnter={() => setActive(index)}
                  className={cn(
                    'flex h-9 w-full items-center gap-2.5 rounded-2xl px-2.5 text-left font-medium phone:h-11',
                    item.checked ? 'bg-chip font-bold' : 'hover:bg-mist',
                    item.disabled && 'cursor-not-allowed text-muted hover:bg-transparent',
                    item.danger && !item.disabled && 'text-status-red',
                    FOCUS_RING,
                    'focus-visible:-outline-offset-2',
                  )}
                >
                  {ItemIcon && (
                    <ItemIcon size={18} weight="duotone" aria-hidden className="shrink-0" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.checked ? (
                    <Check size={16} weight="bold" aria-hidden className="shrink-0" />
                  ) : (
                    item.trailing
                  )}
                </button>
                {item.disabledReason && (
                  <span
                    id={reasonId}
                    role="tooltip"
                    className="pointer-events-none absolute right-0 bottom-[calc(100%+4px)] z-10 w-max max-w-[240px] rounded-xl bg-toast px-3 py-2 text-[11px] leading-4 font-medium text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none"
                  >
                    {item.disabledReason}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
