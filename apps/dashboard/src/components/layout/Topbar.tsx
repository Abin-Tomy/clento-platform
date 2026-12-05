import { Bell, CaretDown, MagnifyingGlass, MapPin } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING, FOCUS_WITHIN_RING } from '@/lib/ui';

/* Top-right controls. Nothing is wired up yet: search, city and notifications are placeholders. */
export function Topbar() {
  return (
    <div className="flex items-center gap-3">
      <label
        className={cn(
          'flex h-10 w-[360px] items-center gap-2.5 rounded-full bg-mist pr-3.5 pl-4 text-muted',
          FOCUS_WITHIN_RING,
        )}
      >
        <MagnifyingGlass size={18} weight="duotone" aria-hidden className="shrink-0" />
        <span className="sr-only">Search</span>
        <input
          type="search"
          placeholder="Search orders, customers, products"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-muted"
        />
        {/* 09-products: cream chip, muted regular text, 17px tall, 14px from the pill's end. */}
        <kbd className="rounded-full bg-cream px-[7px] font-sans text-[11px] leading-[17px] text-muted">
          Ctrl K
        </kbd>
      </label>

      <button
        type="button"
        className={cn(
          'flex h-10 items-center gap-[7px] rounded-full bg-mist pr-[13px] pl-3 text-[13px] font-semibold',
          FOCUS_RING,
        )}
      >
        <MapPin size={18} weight="duotone" aria-hidden />
        Hyderabad
        <CaretDown size={14} weight="bold" aria-hidden />
      </button>

      <button
        type="button"
        aria-label="Notifications, unread"
        className={cn('relative grid size-10 place-items-center rounded-full bg-mist', FOCUS_RING)}
      >
        <Bell size={20} weight="duotone" aria-hidden />
        <span
          aria-hidden
          className="absolute top-2 right-2.5 size-2 rounded-full bg-lavender ring-2 ring-mist"
        />
      </button>

      <span
        role="img"
        aria-label="Abin Tomy"
        className="grid size-10 place-items-center rounded-full bg-ink text-[13px] font-bold text-white"
      >
        AT
      </span>
    </div>
  );
}
