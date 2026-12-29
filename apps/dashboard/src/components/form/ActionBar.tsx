'use client';

import { useRef, type ReactNode } from 'react';
import { Hold, usePresence } from '@/components/ui/Presence';
import { cn } from '@/lib/cn';

export interface ActionBarProps {
  /** Shown only while true, e.g. while a form has unsaved changes or errors. */
  open: boolean;
  /** Left-hand text, e.g. "Unsaved changes" or an error count. */
  message: ReactNode;
  /** Right-hand buttons. */
  children: ReactNode;
  className?: string;
}

/**
 * Bar that sticks to the bottom of the scrolling page while a form needs attention. Hidden when
 * closed, so the page at rest matches its reference. Not a dialog: it does not take focus.
 */
export function ActionBar({ open, message, children, className }: ActionBarProps) {
  const ref = useRef<HTMLDivElement>(null);
  const mounted = usePresence(open, ref);
  if (!mounted) return null;
  return (
    <div
      ref={ref}
      data-state={open ? 'open' : 'closed'}
      inert={!open}
      role="region"
      data-action-bar={open || undefined} // Toasts move up while it is open (Toast.tsx).
      aria-label="Form actions"
      className={cn(
        'action-bar sticky bottom-4 z-10 mt-[23px] flex items-center justify-between gap-4 rounded-full bg-toast py-2 pr-2 pl-6 text-white phone:rounded-[26px] phone:pl-4',
        className,
      )}
    >
      <Hold on={!open}>
        <p className="min-w-0 text-[13px] font-semibold" aria-live="polite">
          {message}
        </p>
        <div className="flex shrink-0 items-center gap-[9px]">{children}</div>
      </Hold>
    </div>
  );
}
