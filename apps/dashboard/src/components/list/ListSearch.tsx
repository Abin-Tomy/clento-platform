'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { MagnifyingGlass } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { listControlShell, type ListSurface } from './controls';
import { useListParams } from './useListParams';

export interface ListSearchProps {
  /** Current value of the param, from the server page. */
  value: string;
  placeholder: string;
  /** Accessible name; defaults to the placeholder. */
  label?: string;
  param?: string;
  /** Wait after the last keystroke before updating the URL. */
  debounceMs?: number;
  surface?: ListSurface;
  className?: string;
}

/**
 * Search box bound to a URL param (default ?q=). Typing updates the URL after a short pause,
 * replacing the history entry so each keystroke does not become a back step. Enter applies it
 * at once. Back/forward put the URL's value back in the box.
 */
export function ListSearch({
  value,
  placeholder,
  label,
  param = 'q',
  debounceMs = 300,
  surface = 'page',
  className,
}: ListSearchProps) {
  const { navigate } = useListParams();
  const [text, setText] = useState(value);
  // The last value this box sent, and the last server value it has seen.
  const [sent, setSent] = useState(value);
  const [seen, setSeen] = useState(value);

  // A server value we did not send (back/forward, a link) replaces what is in the box.
  if (value !== seen) {
    setSeen(value);
    if (value !== sent) {
      setSent(value);
      setText(value);
    }
  }

  function apply(next: string) {
    const trimmed = next.trim();
    if (trimmed === sent) return;
    setSent(trimmed);
    navigate({ [param]: trimmed || null }, { replace: true });
  }

  useEffect(() => {
    if (text.trim() === sent) return;
    const timer = setTimeout(() => apply(text), debounceMs);
    return () => clearTimeout(timer);
    // apply reads the latest state on every render; text is the only trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply(text);
  }

  return (
    <form
      role="search"
      onSubmit={onSubmit}
      className={cn(listControlShell(surface), 'gap-2.5 pr-3 pl-3.5', className)}
    >
      <MagnifyingGlass size={16} weight="duotone" aria-hidden className="shrink-0" />
      <input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="h-full min-w-0 flex-1 bg-transparent text-ellipsis text-ink outline-none placeholder:text-muted"
      />
    </form>
  );
}
