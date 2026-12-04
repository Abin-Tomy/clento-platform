'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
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
  className?: string;
}

/**
 * Native <dialog> opened with showModal(): focus is trapped and the page behind is inert.
 * Closes on Escape and backdrop click, returns focus to the element that opened it, and the
 * page scroll is locked by a CSS rule in globals.css (html:has(dialog[open]:modal)).
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = 480,
  className,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocusTo = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocusTo.current = document.activeElement as HTMLElement | null;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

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
      onClose={() => {
        returnFocusTo.current?.focus();
        returnFocusTo.current = null;
      }}
      // A click whose target is the <dialog> itself landed on the backdrop: the card fills
      // the dialog box, so clicks inside it target the card or its children.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={{ maxWidth }}
      className="m-auto w-[calc(100%-32px)] overflow-visible bg-transparent p-0 text-ink backdrop:bg-ink/40"
    >
      <div
        className={cn('card-surface-sm motion-safe:animate-[modal-in_150ms_ease-out]', className)}
      >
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
          <IconButton
            icon={X}
            weight="bold"
            size="sm"
            aria-label="Close"
            onClick={onClose}
            className="-mt-1 -mr-1"
          />
        </div>
        {children && <div className="mt-5 text-[13px]">{children}</div>}
        {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </dialog>
  );
}
