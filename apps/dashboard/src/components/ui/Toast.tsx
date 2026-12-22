'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Check, X } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export type ToastVariant = 'success' | 'error';

export interface ToastOptions {
  title: string;
  /** success shows a check, error an X. Default success. */
  variant?: ToastVariant;
  description?: string;
  /** e.g. "Undo". Clicking it runs onAction and dismisses the toast. */
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastEntry extends ToastOptions {
  id: number;
  leaving: boolean;
}

const AUTO_DISMISS_MS = 5000;
const EXIT_MS = 150;

const ToastContext = createContext<((options: ToastOptions) => void) | null>(null);

/** Returns toast({ title, description, variant, actionLabel, onAction }). Needs a ToastProvider above. */
export function useToast() {
  const toast = useContext(ToastContext);
  if (!toast) throw new Error('useToast must be used inside <ToastProvider>');
  return { toast };
}

/** Renders toasts bottom right, stacked with a 10px gap, announced politely. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), EXIT_MS);
  }, []);

  const toast = useCallback((options: ToastOptions) => {
    const id = nextId.current++;
    setToasts((list) => [...list, { ...options, id, leaving: false }]);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        role="region"
        // Above an open ActionBar, or a toast covers its Save button.
        className="pointer-events-none fixed right-6 bottom-6 z-50 flex w-[360px] max-w-[calc(100vw-48px)] flex-col gap-2.5 [body:has([data-action-bar])_&]:bottom-28"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} entry={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ entry, onDismiss }: { entry: ToastEntry; onDismiss: (id: number) => void }) {
  // Pauses while hovered or focused, so there is time to reach the action.
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || entry.leaving) return;
    const timer = setTimeout(() => onDismiss(entry.id), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [paused, entry.leaving, entry.id, onDismiss]);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      // 19-overlays-states: 360x52, radius 16, 16px left inset, 26px icon circle, 12px gap.
      className={cn(
        'pointer-events-auto flex min-h-[52px] items-center gap-3 rounded-2xl bg-toast py-2 pr-2 pl-4 text-white',
        entry.leaving
          ? 'animate-[toast-out_150ms_ease-in_forwards]'
          : 'animate-[toast-in_150ms_ease-out]',
        'motion-reduce:animate-none',
      )}
    >
      <span
        aria-hidden
        className="grid size-[26px] shrink-0 place-items-center rounded-full bg-toast-icon text-white"
      >
        {entry.variant === 'error' ? (
          <X size={13} weight="bold" />
        ) : (
          <Check size={13} weight="bold" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs leading-4 font-semibold">{entry.title}</p>
        {entry.description && (
          <p className="truncate text-[11px] leading-4 text-white/60">{entry.description}</p>
        )}
      </div>
      {entry.actionLabel && (
        <button
          type="button"
          onClick={() => {
            entry.onAction?.();
            onDismiss(entry.id);
          }}
          className={cn(
            'shrink-0 rounded-full px-2 py-1 text-xs font-semibold text-white/60 hover:text-white motion-reduce:transition-none',
            FOCUS_RING,
          )}
        >
          {entry.actionLabel}
        </button>
      )}
    </div>
  );
}
