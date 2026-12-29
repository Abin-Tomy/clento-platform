'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from 'react';
import { CaretDown, Check } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { usePresence } from './Presence';
import { ScrollArea } from './ScrollArea';

export interface DropdownOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface DropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  /** Accessible name when no visible label points at the trigger (rendered for screen readers). */
  label?: string;
  /** Id of a visible label for the trigger, e.g. a Field's label. */
  labelledBy?: string;
  /** Muted text before the value, e.g. "Sort". Part of the accessible name. */
  prefixLabel?: string;
  /** Shown muted when the value matches no option, or the "" option is selected. */
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  /** Submitted with a form under this name (a hidden input). */
  name?: string;
  /** The trigger button, e.g. to focus it after a failed submit. */
  ref?: Ref<HTMLButtonElement>;
  /** The wrapper around trigger and popup: the control's pill shell. */
  className?: string;
  /** The trigger button inside the shell. */
  triggerClassName?: string;
  /** The caret's position inside the trigger. */
  caretClassName?: string;
  /** Start open without taking focus (the open state on /dev/components). */
  defaultOpen?: boolean;
}

/** Popup bounds: never taller than this, and kept this far from the viewport edges. */
const MAX_HEIGHT = 320;
const EDGE = 8;
const GAP = 6;
/** Popup chrome: 10px padding and a 1px border, top and bottom. */
const CHROME = 22;
const TYPEAHEAD_MS = 500;
const PAGE_STEP = 8;

/**
 * Select-only dropdown (WAI-ARIA listbox popup). A button opens a listbox styled like Menu: a
 * check on the selected option, the caret turns while open.
 *
 * Keyboard: click, Enter, Space or ArrowDown opens it on the selected option (ArrowUp too);
 * arrows, Home, End, PageUp and PageDown move; typing jumps to a matching option; Enter or Space
 * picks; Escape closes and returns focus to the trigger; Tab closes and moves on from the
 * trigger. A press outside closes it.
 *
 * The popup is a manual popover, so it renders in the top layer: above a modal <dialog> and
 * never clipped by a card's overflow. It is at least the trigger's width and at most 320px
 * tall (its list scrolls in a ScrollArea), opens below the trigger or above it when there is
 * more room there, and stays inside the viewport, following the trigger when the page scrolls.
 */
export function Dropdown({
  value,
  onChange,
  options,
  label,
  labelledBy,
  prefixLabel,
  placeholder,
  disabled = false,
  id,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  name,
  ref,
  className,
  triggerClassName,
  caretClassName,
  defaultOpen = false,
}: DropdownProps) {
  const [open, setOpen] = useState(defaultOpen);
  // The list takes focus only when the user opened it, never on a defaultOpen first render.
  const userOpened = useRef(false);
  const [active, setActive] = useState(-1);
  const baseId = useId();
  const listId = `${baseId}-list`;
  const valueId = `${baseId}-value`;
  const labelId = `${baseId}-label`;
  const prefixId = `${baseId}-prefix`;
  const optionId = (index: number) => `${baseId}-option-${index}`;

  const rootRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const mounted = usePresence(open, popRef);
  const scrollRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', timer: undefined as ReturnType<typeof setTimeout> | undefined });

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const showPlaceholder = !selected || selected.value === '';
  const shown = selected && !(showPlaceholder && placeholder) ? selected.label : placeholder;

  const enabled = (index: number) =>
    index >= 0 && index < options.length && !options[index].disabled;
  /** The nearest enabled option from start in the given direction, or start if none. */
  function step(start: number, direction: 1 | -1, count = 1) {
    let found = start;
    let moved = 0;
    for (let i = start + direction; i >= 0 && i < options.length && moved < count; i += direction) {
      if (enabled(i)) {
        found = i;
        moved += 1;
      }
    }
    return found;
  }
  const first = () => step(-1, 1);
  const last = () => step(options.length, -1);

  function openAt(index: number) {
    if (disabled) return;
    userOpened.current = true;
    setActive(index);
    setOpen(true);
  }
  function openOnSelected(fallback: 'first' | 'last') {
    openAt(enabled(selectedIndex) ? selectedIndex : fallback === 'first' ? first() : last());
  }
  function close(returnFocus: boolean) {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }
  function commit(index: number) {
    if (!enabled(index)) return;
    close(true);
    if (options[index].value !== value) onChange(options[index].value);
  }

  // Positions the popup next to the control: below, or above when there is more room there.
  function place() {
    // The shell, not the button: the popup lines up with the whole pill.
    const shell = rootRef.current;
    const pop = popRef.current;
    const scroll = scrollRef.current;
    const list = listRef.current;
    if (!shell || !pop || !scroll || !list) return;
    const r = shell.getBoundingClientRect();
    const want = Math.min(MAX_HEIGHT, list.scrollHeight + CHROME);
    const below = window.innerHeight - r.bottom - GAP - EDGE;
    const above = r.top - GAP - EDGE;
    const down = below >= want || below >= above;
    const height = Math.min(want, down ? below : above);
    scroll.style.maxHeight = `${Math.max(height - CHROME, 0)}px`;
    pop.style.minWidth = `${r.width}px`;
    const width = pop.offsetWidth;
    const left = Math.max(EDGE, Math.min(r.left, window.innerWidth - width - EDGE));
    pop.style.left = `${left}px`;
    pop.style.top = `${down ? r.bottom + GAP : r.top - GAP - pop.offsetHeight}px`;
    pop.dataset.side = down ? 'bottom' : 'top';
  }

  // Open: into the top layer, placed, focus on the list. Follows the trigger on scroll and resize.
  useLayoutEffect(() => {
    if (!open) return;
    const pop = popRef.current;
    // Still in the top layer when it opens again while it was closing.
    if (!pop?.matches(':popover-open')) pop?.showPopover?.();
    place();
    if (userOpened.current) listRef.current?.focus({ preventScroll: true });
    const onScroll = (event: Event) => {
      if (!pop?.contains(event.target as Node)) place();
    };
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  // The active option stays in view.
  useEffect(() => {
    if (open && active >= 0)
      document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' });
    // optionId is derived from a stable id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  // A press outside the trigger and popup closes it; focus stays where the user put it.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  useEffect(() => () => clearTimeout(typed.current.timer), []);

  /** Typeahead: the next enabled option starting with what was typed in the last 500ms. */
  function typeahead(char: string, from: number) {
    const t = typed.current;
    clearTimeout(t.timer);
    t.text += char.toLowerCase();
    t.timer = setTimeout(() => (t.text = ''), TYPEAHEAD_MS);
    // A repeated single letter cycles through the options starting with it.
    const cycling = t.text.length > 1 && [...t.text].every((c) => c === t.text[0]);
    const needle = cycling ? t.text[0] : t.text;
    const start = cycling || t.text.length === 1 ? from + 1 : from;
    for (let n = 0; n < options.length; n++) {
      const i = (start + n) % options.length;
      if (enabled(i) && options[i].label.toLowerCase().startsWith(needle)) return i;
    }
    return -1;
  }

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    // Enter and Space open through the button's click.
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      openOnSelected(event.key === 'ArrowDown' ? 'first' : 'last');
    }
  }

  function onListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const moves: Record<string, () => number> = {
      ArrowDown: () => step(active, 1),
      ArrowUp: () => step(active, -1),
      PageDown: () => step(active, 1, PAGE_STEP),
      PageUp: () => step(active, -1, PAGE_STEP),
      Home: first,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key]());
    } else if (event.key === 'Enter' || (event.key === ' ' && !typed.current.text)) {
      event.preventDefault();
      commit(active);
    } else if (event.key === 'Escape') {
      // preventDefault also keeps a surrounding modal <dialog> open.
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === 'Tab') {
      // Focus goes back to the trigger first, so Tab and Shift+Tab move on from there.
      close(true);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      const match = typeahead(event.key, active);
      if (match >= 0) setActive(match);
    }
  }

  const setTriggerRef = (node: HTMLButtonElement | null) => {
    triggerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLButtonElement | null }).current = node;
  };

  const nameIds = [labelledBy ?? (label ? labelId : undefined), prefixLabel && prefixId, valueId]
    .filter(Boolean)
    .join(' ');

  return (
    <span ref={rootRef} className={cn('relative', className)}>
      {label && !labelledBy && (
        <span id={labelId} hidden>
          {label}
        </span>
      )}
      {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- see aria-invalid */}
      <button
        ref={setTriggerRef}
        type="button"
        id={id}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-labelledby={nameIds}
        aria-describedby={describedBy}
        // The error text is linked through aria-describedby; aria-invalid also drives the
        // shell's red outline (controlShell), so it stays on the trigger.
        aria-invalid={invalid}
        onClick={() => (open ? close(false) : openOnSelected('first'))}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          'flex min-w-0 cursor-pointer items-center text-left outline-none disabled:cursor-not-allowed',
          triggerClassName,
        )}
      >
        {prefixLabel && (
          <span id={prefixId} className="mr-1.5 shrink-0 text-muted">
            {prefixLabel}
          </span>
        )}
        <span
          id={valueId}
          className={cn('min-w-0 truncate', showPlaceholder && placeholder && 'text-muted')}
        >
          {shown}
        </span>
        <CaretDown
          size={14}
          weight="bold"
          aria-hidden
          className={cn(
            'pointer-events-none absolute shrink-0 transition-transform duration-150 motion-reduce:transition-none',
            open && 'rotate-180',
            caretClassName,
          )}
        />
      </button>
      {name && <input type="hidden" name={name} value={value} />}
      {mounted && (
        <div
          ref={popRef}
          popover="manual"
          data-state={open ? 'open' : 'closed'}
          inert={!open}
          // Top-layer popover: reset the UA popover box, then place it with fixed coordinates.
          className="popup fixed inset-auto m-0 max-w-[calc(100vw-16px)] overflow-visible rounded-[28px] border border-card-border bg-popup p-2.5 text-[13px] text-ink shadow-xl shadow-black/10"
        >
          <ScrollArea ref={scrollRef} fade="both" className="-mr-1.5 pr-1.5">
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              tabIndex={0}
              aria-labelledby={labelledBy ?? (label ? labelId : prefixLabel ? prefixId : undefined)}
              aria-activedescendant={active >= 0 ? optionId(active) : undefined}
              onKeyDown={onListKeyDown}
              className="outline-none"
            >
              {options.map((option, index) => {
                const isSelected = index === selectedIndex;
                return (
                  <li
                    key={option.value}
                    id={optionId(index)}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled || undefined}
                    // Keep focus on the list: the click picks, it does not move focus.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => commit(index)}
                    onMouseMove={() => enabled(index) && index !== active && setActive(index)}
                    className={cn(
                      'flex h-9 cursor-pointer items-center gap-2.5 rounded-2xl px-2.5 font-medium whitespace-nowrap phone:h-11',
                      index === active && 'bg-chip',
                      isSelected && 'font-bold',
                      option.disabled && 'cursor-not-allowed text-muted',
                      option.value === '' && !isSelected && 'text-muted',
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{option.label}</span>
                    {isSelected && (
                      <Check size={16} weight="bold" aria-hidden className="shrink-0" />
                    )}
                  </li>
                );
              })}
            </ul>
          </ScrollArea>
        </div>
      )}
    </span>
  );
}
