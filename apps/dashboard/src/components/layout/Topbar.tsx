import { Bell, CaretDown, MagnifyingGlass, MapPin } from '@phosphor-icons/react/ssr';

/* Top-right controls. Nothing is wired up yet: search, city and notifications are placeholders. */
export function Topbar() {
  return (
    <div className="flex items-center gap-3">
      <label className="flex h-10 w-[360px] items-center gap-2.5 rounded-full bg-mist pr-1.5 pl-4 text-muted focus-within:ring-2 focus-within:ring-lavender">
        <MagnifyingGlass size={18} weight="duotone" aria-hidden className="shrink-0" />
        <span className="sr-only">Search</span>
        <input
          type="search"
          placeholder="Search orders, customers, products"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-muted"
        />
        <kbd className="rounded-full bg-pale px-2 font-sans text-[11px] leading-[22px] font-semibold text-violet-ink">
          Ctrl K
        </kbd>
      </label>

      <button
        type="button"
        className="flex h-10 items-center gap-2 rounded-full bg-mist px-4 text-[14px] font-semibold focus-visible:outline-2 focus-visible:outline-lavender"
      >
        <MapPin size={18} weight="duotone" aria-hidden />
        Hyderabad
        <CaretDown size={14} weight="bold" aria-hidden />
      </button>

      <button
        type="button"
        aria-label="Notifications, unread"
        className="relative grid size-10 place-items-center rounded-full bg-mist focus-visible:outline-2 focus-visible:outline-lavender"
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
