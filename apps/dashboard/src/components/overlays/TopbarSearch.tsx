'use client';

import { MagnifyingGlass } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import { useQuickSearch } from './QuickSearch';

const LABEL = 'Search orders, customers, products';

/**
 * The top bar's search field: looks like an input, opens quick search (19). Its width follows
 * the content column (@container/content): 360px with room to spare, down to 180px, leaving
 * the breadcrumb about 400px. Below 1100px of content width it collapses to a 40px icon button
 * that opens the same quick search.
 */
export function TopbarSearch() {
  const openSearch = useQuickSearch();
  return (
    <>
      <button
        type="button"
        aria-label={LABEL}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={openSearch}
        className={cn(
          'grid size-10 place-items-center rounded-full bg-mist text-ink @min-[1100px]/content:hidden phone:size-11',
          FOCUS_RING,
        )}
      >
        <MagnifyingGlass size={18} weight="duotone" aria-hidden />
      </button>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={openSearch}
        className={cn(
          'hidden h-10 w-[clamp(180px,calc(100cqw-760px),360px)] items-center gap-2.5 rounded-full bg-mist pr-3.5 pl-4 text-left text-muted @min-[1100px]/content:flex',
          FOCUS_RING,
        )}
      >
        <MagnifyingGlass size={18} weight="duotone" aria-hidden className="shrink-0" />
        <span className="min-w-0 flex-1 truncate text-[13px]">{LABEL}</span>
        {/* 09-products: silver chip, muted regular text, 17px tall, 14px from the pill's end. */}
        <kbd className="rounded-full bg-silver-soft px-[7px] font-sans text-[11px] leading-[17px] text-muted">
          Ctrl K
        </kbd>
      </button>
    </>
  );
}
