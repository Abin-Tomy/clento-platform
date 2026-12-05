'use client';

import { Fragment } from 'react';
import { usePathname } from 'next/navigation';
import { CaretDown, CaretLeft, CaretRight, MapPin } from '@phosphor-icons/react/ssr';
import {
  NAV_GROUPS,
  NAV_ICON_SIZE_CLOSED,
  NAV_ICON_WEIGHT,
  NAV_SEARCH,
  NAV_SIGN_OUT,
  isActive,
} from '@/config/nav';
import { LogoMark, Wordmark } from '@/components/brand/Logo';
import { cn } from '@/lib/cn';
import { RAIL_TOOLTIP, RailItem } from './RailItem';

interface RailProps {
  open: boolean;
  onToggle: () => void;
  /** True only after the user toggles, so the first paint never animates. */
  animate: boolean;
}

/*
 * Floating black rail. Right padding is 0 so the active tab touches the rail's right edge.
 * No overflow clipping: the tab fillets and tooltips sit just outside the rail.
 */
export function Rail({ open, onToggle, animate }: RailProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className={cn(
        'fixed top-[var(--rail-inset)] bottom-[var(--rail-inset)] left-[var(--rail-inset)] z-20 flex flex-col rounded-[var(--rail-radius)] bg-ink pl-2',
        // Closed: logo top 16px below the rail top, last control 6px above its bottom (09-products).
        open ? 'w-rail-open py-[18px]' : 'w-rail pt-4 pb-1.5',
        animate && 'transition-[width] duration-200 ease-out motion-reduce:transition-none',
      )}
    >
      {open ? (
        <OpenRail pathname={pathname} onToggle={onToggle} animate={animate} />
      ) : (
        <ClosedRail pathname={pathname} onToggle={onToggle} />
      )}
    </nav>
  );
}

/*
 * Closed rail, measured in 09-products.png at 1440x900: logo top 30, search icon centre 108,
 * items 46px apart (overview centre 160), 10px from an item to the separator below it and 5px
 * from a separator to the next item, separators at 239, 347, 546, 700 and 808.
 */
function ClosedRail({ pathname, onToggle }: { pathname: string; onToggle: () => void }) {
  const SearchIcon = NAV_SEARCH.icon;
  const SignOutIcon = NAV_SIGN_OUT.icon;
  const iconButton =
    'text-rail-text group relative flex w-[72px] items-center rounded-l-[var(--tab-radius)] pl-5 hover:text-white focus-visible:outline-lavender focus-visible:outline-2 focus-visible:-outline-offset-2';

  return (
    <>
      <LogoMark className="mb-3 ml-2" />

      <button type="button" className={cn(iconButton, 'mb-[5px] h-[46px]')}>
        <SearchIcon size={NAV_ICON_SIZE_CLOSED} weight={NAV_ICON_WEIGHT} aria-hidden />
        <span className={RAIL_TOOLTIP}>{NAV_SEARCH.label}</span>
      </button>

      {NAV_GROUPS.map((group, index) => (
        <Fragment key={group.label}>
          {index > 0 && <Separator className="mt-[10px] mb-[5px]" />}
          <ul aria-label={group.label} className="flex flex-col">
            {group.items.map((item) => (
              <li key={item.href} className="h-[46px]">
                <RailItem item={item} active={isActive(pathname, item.href)} variant="closed" />
              </li>
            ))}
          </ul>
        </Fragment>
      ))}

      <div className="mt-auto flex flex-col">
        <Separator className="mb-[18px]" />
        <button type="button" className={cn(iconButton, 'h-[30px]')}>
          <SignOutIcon size={NAV_ICON_SIZE_CLOSED} weight={NAV_ICON_WEIGHT} aria-hidden />
          <span className={RAIL_TOOLTIP}>{NAV_SIGN_OUT.label}</span>
        </button>
        {/* Kept from step 3. 02-navigation says the bottom arrow opens the menu; see the report. */}
        <button
          type="button"
          onClick={onToggle}
          aria-label="Open full menu"
          aria-expanded={false}
          className="ml-5 grid size-[22px] place-items-center rounded-full bg-rail-surface-2 text-white hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-lavender"
        >
          <CaretRight size={12} weight="bold" aria-hidden />
        </button>
      </div>
    </>
  );
}

function Separator({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('ml-[18px] h-px w-[30px] shrink-0 bg-rail-sep', className)} />
  );
}

function OpenRail({
  pathname,
  onToggle,
  animate,
}: {
  pathname: string;
  onToggle: () => void;
  animate: boolean;
}) {
  const SearchIcon = NAV_SEARCH.icon;
  const SignOutIcon = NAV_SIGN_OUT.icon;
  const pill = 'bg-rail-surface mr-3.5 ml-1 flex items-center rounded-full';

  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', animate && 'rail-fade-in')}>
      <div className="mb-2.5 flex items-center gap-2.5 pr-3.5">
        <LogoMark className="ml-2" />
        <Wordmark />
        <button
          type="button"
          onClick={onToggle}
          aria-label="Close full menu"
          aria-expanded
          className="ml-auto grid size-7 place-items-center rounded-full bg-rail-surface-2 text-white hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-lavender"
        >
          <CaretLeft size={14} weight="bold" aria-hidden />
        </button>
      </div>

      <button type="button" className={cn(pill, 'h-[46px] gap-2.5 px-3.5 text-left')}>
        <MapPin
          size={20}
          weight={NAV_ICON_WEIGHT}
          aria-hidden
          className="shrink-0 text-rail-text-open"
        />
        <span className="flex flex-col">
          <span className="text-[10px] leading-3 tracking-[0.06em] text-rail-label uppercase">
            City
          </span>
          <span className="text-[14px] leading-5 font-semibold text-white">Hyderabad</span>
        </span>
        <CaretDown size={16} weight="bold" aria-hidden className="ml-auto text-white" />
      </button>

      <button
        type="button"
        className={cn(pill, 'mt-2 mb-1 h-9 gap-2.5 px-3.5 text-[13px] text-rail-text-open')}
      >
        <SearchIcon size={18} weight={NAV_ICON_WEIGHT} aria-hidden />
        <span>{NAV_SEARCH.label}</span>
        <kbd className="ml-auto rounded-full bg-rail-surface-2 px-2 font-sans text-[10px] leading-[18px] text-rail-text-open">
          Ctrl K
        </kbd>
      </button>

      {NAV_GROUPS.map((group) => {
        const labelId = `rail-group-${group.label.toLowerCase()}`;
        return (
          <div key={group.label}>
            <p
              id={labelId}
              className="mt-2.5 mb-1 ml-4 text-[10px] leading-3 tracking-[0.12em] text-rail-label uppercase"
            >
              {group.label}
            </p>
            <ul aria-labelledby={labelId}>
              {group.items.map((item) => (
                <li key={item.href}>
                  <RailItem item={item} active={isActive(pathname, item.href)} variant="open" />
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <div className={cn(pill, 'mt-auto h-[54px] shrink-0 gap-2.5 pr-3 pl-2')}>
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-[13px] font-bold text-ink"
        >
          AT
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[13px] leading-4 font-semibold text-white">Abin Tomy</span>
          <span className="text-[11px] leading-4 text-rail-label">Super admin</span>
        </span>
        <button
          type="button"
          aria-label={NAV_SIGN_OUT.label}
          className="ml-auto grid size-8 place-items-center rounded-full text-rail-text-open hover:text-white focus-visible:outline-2 focus-visible:outline-lavender"
        >
          <SignOutIcon size={20} weight={NAV_ICON_WEIGHT} aria-hidden />
        </button>
      </div>
    </div>
  );
}
