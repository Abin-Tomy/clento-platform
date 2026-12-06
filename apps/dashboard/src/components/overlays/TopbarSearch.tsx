'use client';

import { MagnifyingGlass } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import { useQuickSearch } from './QuickSearch';

/** The top bar's search field: looks like an input, opens quick search (19). */
export function TopbarSearch() {
  const openSearch = useQuickSearch();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      onClick={openSearch}
      className={cn(
        'flex h-10 w-[360px] items-center gap-2.5 rounded-full bg-mist pr-3.5 pl-4 text-left text-muted',
        FOCUS_RING,
      )}
    >
      <MagnifyingGlass size={18} weight="duotone" aria-hidden className="shrink-0" />
      <span className="min-w-0 flex-1 truncate text-[13px]">
        Search orders, customers, products
      </span>
      {/* 09-products: cream chip, muted regular text, 17px tall, 14px from the pill's end. */}
      <kbd className="rounded-full bg-cream px-[7px] font-sans text-[11px] leading-[17px] text-muted">
        Ctrl K
      </kbd>
    </button>
  );
}
