'use client';

import { Fragment, useEffect, useRef, type RefObject } from 'react';
import { usePathname } from 'next/navigation';
import { CaretLeft, CaretRight, MapPin } from '@phosphor-icons/react/ssr';
import {
  NAV_COLLAPSE_LABEL,
  NAV_EXPAND_LABEL,
  NAV_FOOTER,
  NAV_ICON_SIZE_CLOSED,
  NAV_ICON_WEIGHT,
  NAV_MIDDLE_GROUPS,
  NAV_SEARCH,
  NAV_SIGN_OUT,
  isActive,
} from '@/config/nav';
import { LogoMark, Wordmark } from '@/components/brand/Logo';
import { useQuickSearch } from '@/components/overlays/QuickSearch';
import { useAccount, useSignOut } from '@/components/session/AccountProvider';
import { useLiveBadges } from '@/components/session/SessionProvider';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { useTooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';
import type { NavBadges, NavItem } from '@/types/nav';
import { RailItem } from './RailItem';

interface RailProps {
  /** Badge counts from getNavBadges(), fetched by the admin layout on the server. */
  badges: NavBadges;
  open: boolean;
  onToggle: () => void;
  /** True only after the user toggles, so the first paint never animates. */
  animate: boolean;
}

/** A data-fed badge, or the item's fixed placeholder count. */
const badgeFor = (item: NavItem, badges: NavBadges) =>
  item.badgeKey ? badges[item.badgeKey] : item.badge;

const RAIL_ID = 'app-rail';
const NAV_REGION_ID = 'app-rail-nav';
/** Room kept around the active open-rail tab when the nav scrolls it into view (fillet size). */
const ACTIVE_EDGE = 24;

/*
 * Floating black rail (step 14 structure): a fixed top block, a middle nav region that scrolls
 * (hidden scrollbar, soft edge fades) only when its rows no longer fit after stepping down
 * (.app-rail in globals.css), and a pinned bottom block with Settings and sign out, so those are
 * always visible. Right padding is 0 so the active tab touches the rail's right edge; the nav
 * region reaches 8px past that edge so the tab's 2px overhang and its fillets are not clipped,
 * and has 24px of inner padding where a fillet could meet its top or bottom edge. Tooltips
 * render through a portal (useTooltip), so the region never cuts them off.
 */
export function Rail({ badges: serverBadges, open, onToggle, animate }: RailProps) {
  // Server counts, updated by this session's packing and stock adjustments.
  const badges = useLiveBadges(serverBadges);
  const pathname = usePathname();
  // The closed and open toggles are different buttons, so after a toggle the new one takes focus.
  const refocusToggleRef = useRef(false);
  const toggle = () => {
    refocusToggleRef.current = true;
    onToggle();
  };

  return (
    <nav
      id={RAIL_ID}
      aria-label="Main"
      className={cn(
        'app-rail fixed top-[var(--rail-inset)] bottom-[var(--rail-inset)] left-[var(--rail-inset)] z-20 flex flex-col rounded-[var(--rail-radius)] bg-ink pl-2',
        open ? 'w-rail-open py-[var(--rail-open-pad)]' : 'w-rail py-[14px]',
        animate && 'transition-[width] duration-200 ease-out motion-reduce:transition-none',
      )}
    >
      {open ? (
        <OpenRail
          pathname={pathname}
          badges={badges}
          onToggle={toggle}
          refocusRef={refocusToggleRef}
          animate={animate}
        />
      ) : (
        <ClosedRail
          pathname={pathname}
          badges={badges}
          onToggle={toggle}
          refocusRef={refocusToggleRef}
        />
      )}
    </nav>
  );
}

/** Collapse and expand buttons: tooltip, aria-expanded and aria-controls on both. */
function RailToggle({
  open,
  onToggle,
  refocusRef,
}: {
  open: boolean;
  onToggle: () => void;
  refocusRef: RefObject<boolean>;
}) {
  const label = open ? NAV_COLLAPSE_LABEL : NAV_EXPAND_LABEL;
  const { triggerProps, tooltip } = useTooltip(label);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!refocusRef.current) return;
    refocusRef.current = false;
    ref.current?.focus();
  }, [refocusRef]);
  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={onToggle}
        aria-label={label}
        aria-expanded={open}
        aria-controls={RAIL_ID}
        {...triggerProps}
        className={cn(
          'grid place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender',
          open
            ? 'ml-auto size-7 shrink-0 bg-rail-surface-2 text-white hover:bg-white hover:text-ink'
            : // Closed: a 26px round button on the rail's right edge at the logo's height, half
              // outside the rail, with a white ring so it reads against the page.
              'absolute top-[23px] -right-[13px] z-10 size-[26px] border-2 border-white bg-ink text-white hover:bg-graphite-2',
        )}
      >
        {open ? (
          <CaretLeft size={14} weight="bold" aria-hidden />
        ) : (
          <CaretRight size={12} weight="bold" aria-hidden />
        )}
      </button>
      {tooltip}
    </>
  );
}

/** Closed-rail icon button (search, sign out) with a portal tooltip. */
function ClosedIconButton({
  label,
  icon: Icon,
  onClick,
  className,
  ...rest
}: {
  label: string;
  icon: NavItem['icon'];
  onClick?: () => void;
  className?: string;
  'aria-haspopup'?: 'dialog';
  'aria-keyshortcuts'?: string;
}) {
  const { triggerProps, tooltip } = useTooltip(label);
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        {...rest}
        {...triggerProps}
        className={cn(
          'flex h-[calc(var(--rail-pitch)-2px)] w-[72px] shrink-0 items-center rounded-l-[var(--tab-radius)] pl-5 text-rail-text hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lavender',
          className,
        )}
      >
        <Icon size={NAV_ICON_SIZE_CLOSED} weight={NAV_ICON_WEIGHT} aria-hidden />
      </button>
      {tooltip}
    </>
  );
}

/*
 * Closed rail, 1440x900: logo 44px at the top (14px in), the search row under it, then the
 * groups split by separators, then Settings and sign out pinned at the bottom. Rows are 42px
 * apart at 900px and taller (09-products drew 46px; steps 13 and 14 tightened them to fit
 * Assign staff and the pinned footer), 40px up to 890px tall and 38px up to 858px tall.
 */
function ClosedRail({
  pathname,
  badges,
  onToggle,
  refocusRef,
}: {
  pathname: string;
  badges: NavBadges;
  onToggle: () => void;
  refocusRef: RefObject<boolean>;
}) {
  const openSearch = useQuickSearch();
  const signOut = useSignOut();

  return (
    <>
      <RailToggle open={false} onToggle={onToggle} refocusRef={refocusRef} />
      <div className="flex shrink-0 flex-col">
        <LogoMark className="ml-2 shrink-0" />
        <div className="mt-1.5 flex h-[var(--rail-pitch)] items-center">
          <ClosedIconButton
            label={NAV_SEARCH.label}
            icon={NAV_SEARCH.icon}
            onClick={openSearch}
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+K Meta+K"
          />
        </div>
      </div>

      <ScrollArea
        id={NAV_REGION_ID}
        scrollbar="hidden"
        fade="both"
        className="-mr-2 min-h-0 flex-1 py-6 pr-2"
      >
        {NAV_MIDDLE_GROUPS.map((group, index) => (
          <Fragment key={group.label}>
            {index > 0 && <Separator className="my-[var(--rail-sep)]" />}
            <ul aria-label={group.label} className="flex flex-col">
              {group.items.map((item) => (
                <li key={item.href} className="h-[var(--rail-pitch)]">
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
      </ScrollArea>

      <div className="flex shrink-0 flex-col">
        <Separator className="mb-[var(--rail-sep)]" />
        <ul aria-label="Account" className="flex flex-col">
          {NAV_FOOTER.map((item) => (
            <li key={item.href} className="h-[var(--rail-pitch)]">
              <RailItem
                item={item}
                active={isActive(pathname, item.href)}
                variant="closed"
                badge={badgeFor(item, badges)}
              />
            </li>
          ))}
          <li className="flex h-[var(--rail-pitch)] items-center">
            <ClosedIconButton
              label={NAV_SIGN_OUT.label}
              icon={NAV_SIGN_OUT.icon}
              onClick={signOut}
            />
          </li>
        </ul>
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
 * Open rail, 1440x900 (03-overview, 05-bookings, 07-orders): logo 44px with the collapse button
 * beside it, the city and search pills, then the five groups, each with its label and the same
 * gap before it, then Settings and the profile pill pinned at the bottom. Tabs are 36px (the
 * floor), 37px apart; labels 18px, then 16px and 14px. Shorter screens step down further, see
 * .app-rail in globals.css.
 */
function OpenRail({
  pathname,
  badges,
  onToggle,
  refocusRef,
  animate,
}: {
  pathname: string;
  badges: NavBadges;
  onToggle: () => void;
  refocusRef: RefObject<boolean>;
  animate: boolean;
}) {
  const SearchIcon = NAV_SEARCH.icon;
  const SignOutIcon = NAV_SIGN_OUT.icon;
  const openSearch = useQuickSearch();
  const signOut = useSignOut();
  const { user, cityLabel } = useAccount();
  const pill = 'bg-rail-surface mr-3.5 ml-1 flex items-center rounded-full';

  // When the rail opens or the route changes, scroll only the nav region (never the page) so
  // the active tab sits fully in view, 24px clear of the edges: room for its fillets and for
  // the 18px edge fades. Nothing happens when the region does not scroll.
  useEffect(() => {
    const region = document.getElementById(NAV_REGION_ID);
    const item = region?.querySelector<HTMLElement>('a[aria-current="page"]');
    if (!region || !item || region.scrollHeight <= region.clientHeight) return;
    const box = region.getBoundingClientRect();
    const tab = item.getBoundingClientRect();
    if (tab.bottom > box.bottom - ACTIVE_EDGE) {
      region.scrollTop += tab.bottom - (box.bottom - ACTIVE_EDGE);
    } else if (tab.top < box.top + ACTIVE_EDGE) {
      region.scrollTop -= box.top + ACTIVE_EDGE - tab.top;
    }
  }, [pathname]);

  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', animate && 'rail-fade-in')}>
      <div className="flex shrink-0 flex-col">
        <div className="flex items-center gap-2.5 pr-3.5">
          <LogoMark className="ml-3" />
          <Wordmark />
          <RailToggle open onToggle={onToggle} refocusRef={refocusRef} />
        </div>

        {/*
          The current city (AccountProvider); the topbar city menu changes it. Hidden up to 800px
          tall, where the topbar menu is enough.
        */}
        <div
          className={cn(
            pill,
            'mt-2 h-[44px] shrink-0 gap-2.5 pr-3.5 pl-[11px] [@media(max-height:800px)]:hidden',
          )}
        >
          <MapPin
            size={20}
            weight={NAV_ICON_WEIGHT}
            aria-hidden
            className="shrink-0 text-rail-text-open"
          />
          <span className="flex min-w-0 flex-col">
            <span className="text-[10px] leading-3 tracking-[0.06em] text-rail-label uppercase">
              City
            </span>
            <span className="truncate text-[14px] leading-5 font-semibold text-white">
              {cityLabel}
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={openSearch}
          aria-haspopup="dialog"
          aria-keyshortcuts="Control+K Meta+K"
          className={cn(
            pill,
            'mt-[var(--rail-open-gap)] h-9 shrink-0 gap-[7px] pr-[10px] pl-[11px] text-[13px] text-rail-text-open',
          )}
        >
          <SearchIcon size={18} weight={NAV_ICON_WEIGHT} aria-hidden />
          <span>{NAV_SEARCH.label}</span>
          <kbd className="ml-auto rounded-full bg-rail-kbd pr-2 pl-[7px] font-sans text-[10px] leading-[17px] text-white/70">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/*
        pt-1.5: the first group label already leaves room for a fillet above Overview. pb-6 is
        the fillet room below Finance; on short screens the region reaches into the Settings
        row by --rail-open-overlap (that row has no fill), so less of it costs height.
      */}
      <ScrollArea
        id={NAV_REGION_ID}
        scrollbar="hidden"
        fade="both"
        className="-mr-2 mb-[calc(0px-var(--rail-open-overlap))] min-h-0 flex-1 pt-1.5 pr-2 pb-6"
      >
        {NAV_MIDDLE_GROUPS.map((group) => {
          const labelId = `rail-group-${group.label.toLowerCase()}`;
          return (
            <div key={group.label}>
              <p
                id={labelId}
                className="ml-[18px] flex h-[var(--rail-open-label)] items-center text-[10px] leading-3 tracking-[0.12em] text-rail-label uppercase"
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
      </ScrollArea>

      <div className="flex shrink-0 flex-col">
        <ul aria-label="Account">
          {NAV_FOOTER.map((item) => (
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
        <div
          className={cn(
            pill,
            'mt-[var(--rail-open-gap)] h-[var(--rail-open-profile)] shrink-0 gap-2.5 pr-1 pl-2',
          )}
        >
          <span
            aria-hidden
            className="grid size-[min(36px,calc(var(--rail-open-profile)-8px))] shrink-0 place-items-center rounded-full bg-white text-[13px] font-bold text-ink"
          >
            {user?.initials}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[13px] leading-4 font-semibold text-white">
              {user?.name}
            </span>
            <span className="text-[11px] leading-4 text-rail-label">{user?.role}</span>
          </span>
          <button
            type="button"
            onClick={signOut}
            aria-label={NAV_SIGN_OUT.label}
            className="ml-auto grid size-8 place-items-center rounded-full text-rail-text-open hover:text-white focus-visible:outline-2 focus-visible:outline-lavender"
          >
            <SignOutIcon size={20} weight={NAV_ICON_WEIGHT} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
