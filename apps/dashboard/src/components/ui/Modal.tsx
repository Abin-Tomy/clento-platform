'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { X } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUSABLE } from '@/lib/ui';
import { IconButton } from './Button';

export interface ModalProps {
  open: boolean;
  /** Called on Escape, backdrop click and the close button. Set open to false in it. */
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Usually action Buttons; right-aligned. */
  footer?: ReactNode;
  /** Max width in px. Default 480. */
  maxWidth?: number;
  /**
   * center (default). top: centred, 12vh from the top (quick search). top-end: under the top
   * bar on the right, like a drawer from the bell (19-overlays-states).
   */
  placement?: 'center' | 'top' | 'top-end';
  /** dim (default) darkens the page; clear keeps it visible (drawers and quick search). */
  backdrop?: 'dim' | 'clear';
  /**
   * default: title, description and a close button. hidden: the title is read by screen
   * readers only and there is no close button; children lay out the whole card.
   */
  header?: 'default' | 'hidden';
  /** Replaces the close button on the title row, e.g. a "Mark all read" link. */
  headerAction?: ReactNode;
  /** default: the card's padding. none: children run edge to edge. */
  padding?: 'default' | 'none';
  /** true (default): the card eases in as it opens (modal-in). false: it appears at once. */
  animate?: boolean;
  className?: string;
}

const PLACEMENT = {
  center: 'm-auto',
  top: 'mx-auto mt-[12vh] mb-auto',
  // Under the 40px top bar (content top 18px) with an 8px gap, lined up with the content edge.
  'top-end': 'mt-[66px] mr-[var(--content-right)] mb-auto ml-auto',
} as const;

/**
 * Native <dialog> opened with showModal(): the page behind is inert, and Tab and Shift+Tab wrap
 * inside the dialog so focus never leaves it. Closes on Escape and backdrop click, returns focus
 * to the element that opened it, and the page scroll is locked by a CSS rule in globals.css
 * (html:has(dialog[open]:modal)).
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = 480,
  placement = 'center',
  backdrop = 'dim',
  header = 'default',
  headerAction,
  padding = 'default',
  animate = true,
  className,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocusTo = useRef<HTMLElement | null>(null);
  // Focus as the dialog first renders, before an autoFocus child inside it takes focus.
  const [focusAtMount] = useState(() =>
    typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null),
  );
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      const active = document.activeElement as HTMLElement | null;
      returnFocusTo.current = active && dialog.contains(active) ? focusAtMount : active;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, focusAtMount]);

  // Rendered only while open (`{open && <Modal open />}`) and then unmounted: the dialog never
  // fires its close event, so return focus here instead.
  useEffect(() => {
    const saved = returnFocusTo;
    const dialog = ref.current;
    return () => {
      // Not cleared here: StrictMode's dev-only remount runs this cleanup once before the real one.
      const el = saved.current;
      // Close first: while the modal is open the page behind is inert and focus() does nothing.
      if (dialog?.open) dialog.close();
      if (el?.isConnected) el.focus();
    };
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return;
    const items = [...(ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter(
      (el) => el.offsetParent !== null || el === document.activeElement,
    );
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement;
    if (event.shiftKey && (current === first || !ref.current?.contains(current))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (current === last || !ref.current?.contains(current))) {
      event.preventDefault();
      first.focus();
    }
  }

  const hidden = header === 'hidden';
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      // Escape: keep the dialog under React's control, let the parent decide.
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // The target is set again on every open, so it is not cleared here.
      onClose={() => {
        if (!ref.current?.open) returnFocusTo.current?.focus();
      }}
      onKeyDown={onKeyDown}
      // A click whose target is the <dialog> itself landed on the backdrop: the card fills
      // the dialog box, so clicks inside it target the card or its children.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={{ maxWidth }}
      className={cn(
        'w-[calc(100%-32px)] overflow-visible bg-transparent p-0 text-ink',
        PLACEMENT[placement],
        backdrop === 'dim' ? 'backdrop:bg-ink/40' : 'backdrop:bg-transparent',
      )}
    >
      <div
        className={cn(
          'card-surface-sm',
          animate && 'motion-safe:animate-[modal-in_150ms_ease-out]',
          // Floating overlays (drawer, quick search) lift off a visible page with a soft shadow.
          backdrop === 'clear' && 'shadow-2xl shadow-ink/15',
          padding === 'none' && 'p-0',
          className,
        )}
      >
        {hidden ? (
          <h2 id={titleId} className="sr-only">
            {title}
          </h2>
        ) : (
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg leading-tight font-bold tracking-[-0.02em]">
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className="mt-1 text-xs text-muted">
                  {description}
                </p>
              )}
            </div>
            {headerAction ?? (
              <IconButton
                icon={X}
                weight="bold"
                size="sm"
                aria-label="Close"
                onClick={onClose}
                className="-mt-1 -mr-1"
              />
            )}
          </div>
        )}
        {hidden && description && (
          <p id={descriptionId} className="sr-only">
            {description}
          </p>
        )}
        {children && <div className={cn(!hidden && 'mt-5', 'text-[13px]')}>{children}</div>}
        {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </dialog>
  );
}
