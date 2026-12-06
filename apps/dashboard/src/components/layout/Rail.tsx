'use client';

import { Fragment } from 'react';
import { usePathname } from 'next/navigation';
import { CaretDown, CaretLeft, MapPin } from '@phosphor-icons/react/ssr';
import {
  NAV_EXPAND,
  NAV_GROUPS,
  NAV_ICON_SIZE_CLOSED,
  NAV_ICON_WEIGHT,
  NAV_SEARCH,
  NAV_SIGN_OUT,
  isActive,
} from '@/config/nav';
import { LogoMark, Wordmark } from '@/components/brand/Logo';
import { useQuickSearch } from '@/components/overlays/QuickSearch';
import { useLiveBadges } from '@/components/session/SessionProvider';
import { cn } from '@/lib/cn';
import type { NavBadges, NavItem } from '@/types/nav';
import { RAIL_TOOLTIP, RailItem } from './RailItem';

interface RailProps {
  /** Badge counts from getNavBadges(), fetched by the admin layout on the server. */
  badges: NavBadges;
  open: boolean;
  onToggle: () => void;
  /** True only after the user toggles, so the first paint never animates. */
  animate: boolean;
}

/*
 * Floating black rail. Right padding is 0 so the active tab touches the rail's right edge.
 * No overflow clipping: the tab fillets and tooltips sit just outside the rail.
 */
/** A data-fed badge, or the item's fixed placeholder count. */
const badgeFor = (item: NavItem, badges: NavBadges) =>
  item.badgeKey ? badges[item.badgeKey] : item.badge;

export function Rail({ badges: serverBadges, open, onToggle, animate }: RailProps) {
  // Server counts, updated by this session's packing and stock adjustments.
  const badges = useLiveBadges(serverBadges);
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className={cn(
        'fixed top-[var(--rail-inset)] bottom-[var(--rail-inset)] left-[var(--rail-inset)] z-20 flex flex-col rounded-[var(--rail-radius)] bg-ink pl-2',
        // Closed: logo top 16px below the rail top; the expand arrow's 30px row ends 28px above
        // the rail bottom (09-products, arrow centre 842).
        // pb-5: 28px in 09; step 13 trimmed it with the other gaps so 14 items fit at 900px.
        open ? 'w-rail-open py-[18px]' : 'w-rail pt-4 pb-5',
        animate && 'transition-[width] duration-200 ease-out motion-reduce:transition-none',
      )}
    >
      {open ? (
        <OpenRail pathname={pathname} badges={badges} onToggle={onToggle} animate={animate} />
      ) : (
        <ClosedRail pathname={pathname} badges={badges} onToggle={onToggle} />
      )}
    </nav>
  );
}

/*
 * Closed rail, measured in 09-products.png at 1440x900: logo top 30, search icon centre 108,
 * items 46px apart (overview centre 160), 10px from an item to the separator below it and 5px
 * from a separator to the next item, separators at 239, 347, 546, 700 and 808.
 * Step 13 added Assign staff (02-navigation's menu structure): items and the search button are
 * now 44px apart, separators 9px below an item, the logo 8px above the search button and the
 * bottom padding 20px, so the 14 items and the expand arrow still fit at 900px. Nothing here
 * may shrink: at shorter heights the rail overflows rather than squashing its controls.
 */
function ClosedRail({
  pathname,
  badges,
  onToggle,
}: {
  pathname: string;
  badges: NavBadges;
  onToggle: () => void;
}) {
  const SearchIcon = NAV_SEARCH.icon;
  const ExpandIcon = NAV_EXPAND.icon;
  const openSearch = useQuickSearch();
  const iconButton =
    'text-rail-text group relative flex w-[72px] items-center rounded-l-[var(--tab-radius)] pl-5 hover:text-white focus-visible:outline-lavender focus-visible:outline-2 focus-visible:-outline-offset-2';

  return (
    <>
      <LogoMark className="mb-2 ml-2 shrink-0" />

      <button
        type="button"
        onClick={openSearch}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        className={cn(iconButton, 'mb-[5px] h-[44px] shrink-0')}
      >
        <SearchIcon size={NAV_ICON_SIZE_CLOSED} weight={NAV_ICON_WEIGHT} aria-hidden />
        <span className={RAIL_TOOLTIP}>{NAV_SEARCH.label}</span>
      </button>

      {NAV_GROUPS.map((group, index) => (
        <Fragment key={group.label}>
          {index > 0 && <Separator className="mt-[9px] mb-[5px]" />}
          <ul aria-label={group.label} className="flex shrink-0 flex-col">
            {group.items.map((item) => (
              <li key={item.href} className="h-[44px]">
                <RailItem
                  item={item}
                  active={isActive(pathname, item.href)}
                  variant="closed"
                  badge={badgeFor(item, badges)}
                />
              </li>
            ))}
          </ul>
        </Fragment>
      ))}

      {/* 02-navigation: the arrow at the bottom of the closed rail opens the full menu. Sign out
          is only in the open rail's footer (no reference shows it in the closed rail). */}
      <div className="mt-auto flex shrink-0 flex-col pt-[9px]">
        <Separator className="mb-[18px]" />
        <button
          type="button"
          onClick={onToggle}
          aria-label={NAV_EXPAND.label}
          aria-expanded={false}
          className={cn(iconButton, 'h-[30px]')}
        >
          <ExpandIcon size={NAV_ICON_SIZE_CLOSED} weight={NAV_ICON_WEIGHT} aria-hidden />
          <span aria-hidden className={RAIL_TOOLTIP}>
            {NAV_EXPAND.label}
          </span>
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

/*
 * Open rail, measured in 03-overview, 05-bookings and 07-orders at 1440x900 (all three agree):
 * logo 44px at x 34 y 32, caret 28px at x 234, city pill 86-131, search pill 140-175, group
 * labels at x 40 every 39px item plus 20px per label, items' tab from x 26 (icon centre 52,
 * label 76), active tab 37px, footer pill 814-867.
 * Step 13 added Assign staff: items 38px apart, group labels 18px, and the header and search
 * pill 2px tighter, so the footer still clears Settings at 900px.
 */
function OpenRail({
  pathname,
  badges,
  onToggle,
  animate,
}: {
  pathname: string;
  badges: NavBadges;
  onToggle: () => void;
  animate: boolean;
}) {
  const SearchIcon = NAV_SEARCH.icon;
  const SignOutIcon = NAV_SIGN_OUT.icon;
  const openSearch = useQuickSearch();
  const pill = 'bg-rail-surface mr-3.5 ml-1 flex items-center rounded-full';

  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', animate && 'rail-fade-in')}>
      <div className="mb-2 flex shrink-0 items-center gap-2.5 pr-3.5">
        <LogoMark className="ml-3" />
        <Wordmark />
        <button
          type="button"
          onClick={onToggle}
          aria-label="Collapse menu"
          aria-expanded
          className="ml-auto grid size-7 place-items-center rounded-full bg-rail-surface-2 text-white hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-lavender"
        >
          <CaretLeft size={14} weight="bold" aria-hidden />
        </button>
      </div>

      <button
        type="button"
        className={cn(pill, 'h-[46px] shrink-0 gap-2.5 pr-3.5 pl-[11px] text-left')}
      >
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
        onClick={openSearch}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        className={cn(
          pill,
          'mt-2 mb-1.5 h-9 shrink-0 gap-[7px] pr-[10px] pl-[11px] text-[13px] text-rail-text-open',
        )}
      >
        <SearchIcon size={18} weight={NAV_ICON_WEIGHT} aria-hidden />
        <span>{NAV_SEARCH.label}</span>
        <kbd className="ml-auto rounded-full bg-rail-kbd pr-2 pl-[7px] font-sans text-[10px] leading-[17px] text-white/70">
          Ctrl K
        </kbd>
      </button>

      {NAV_GROUPS.map((group) => {
        const labelId = `rail-group-${group.label.toLowerCase()}`;
        return (
          <div key={group.label} className="shrink-0">
            <p
              id={labelId}
              className="mt-1 mb-[2px] ml-[18px] text-[10px] leading-3 tracking-[0.12em] text-rail-label uppercase"
            >
              {group.label}
            </p>
            <ul aria-labelledby={labelId}>
              {group.items.map((item) => (
                <li key={item.href}>
                  <RailItem
                    item={item}
                    active={isActive(pathname, item.href)}
                    variant="open"
                    badge={badgeFor(item, badges)}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <div className={cn(pill, 'mt-auto h-[54px] shrink-0 gap-2.5 pr-1 pl-2')}>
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
