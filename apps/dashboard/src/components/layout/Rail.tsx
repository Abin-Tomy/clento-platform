'use client';

import {
  Fragment,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from 'react';
import { usePathname } from 'next/navigation';
import { MapPin, SidebarSimple } from '@phosphor-icons/react/ssr';
import {
  NAV_COLLAPSE_LABEL,
  NAV_EXPAND_LABEL,
  NAV_FOOTER,
  NAV_ICON_SIZE_CLOSED,
  NAV_ICON_WEIGHT,
  NAV_MIDDLE_GROUPS,
  NAV_SEARCH,
  NAV_SIGN_OUT,
  navFor,
  isActive,
} from '@/config/nav';
import { LogoMark, Wordmark } from '@/components/brand/Logo';
import { useQuickSearch } from '@/components/overlays/QuickSearch';
import { useAccount } from '@/components/session/AccountProvider';
import { SIGN_IN_ENABLED } from '@/config/access';
import { useConfirmSignOut } from '@/components/session/SignOutConfirm';
import { useLiveBadges } from '@/components/session/SessionProvider';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { useTooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';
import type { NavBadges, NavItem } from '@/types/nav';
import { RailItem, railReveal } from './RailItem';

interface RailProps {
  /** Badge counts from getNavBadges(), fetched by the admin layout on the server. */
  badges: NavBadges;
  open: boolean;
  onToggle: () => void;
  /** True only after the user toggles, so the first paint never animates. */
  animate: boolean;
}

/** A data-fed badge, or the item's fixed placeholder count. */
export const badgeFor = (item: NavItem, badges: NavBadges) =>
  item.badgeKey ? badges[item.badgeKey] : item.badge;

const RAIL_ID = 'app-rail';
const NAV_REGION_ID = 'app-rail-nav';
/** Room kept around the active open-rail tab when the nav scrolls it into view (fillet size). */
const ACTIVE_EDGE = 24;
/** The pointer rests this long on the closed rail before it peeks. */
const PEEK_DELAY_MS = 200;
/** After the pointer leaves, the peek waits this long before closing (forgives a brief slip). */
const PEEK_CLOSE_MS = 250;
/** Keeps the menu open or collapses it, like clicking the logo. */
const TOGGLE_KEY = '[';

/*
 * Peek: with a mouse, resting on the closed rail widens it over the page (the page keeps its
 * width) and slides the labels out beside the icons, which stay where they are, so a click
 * aimed at an icon never misses. It closes when the pointer leaves or on Escape. Not on touch,
 * where the logo is the way in. After a pin or unpin under the pointer it waits until the
 * pointer has left, so the rail does not pop straight back.
 */
function usePeek(open: boolean) {
  const [peek, setPeek] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const inside = useRef(false);
  const blocked = useRef(false);

  const schedule = (next: boolean, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPeek(next), ms);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const end = () => {
    window.clearTimeout(timer.current);
    blocked.current = inside.current;
    setPeek(false);
  };

  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape' && peek) end();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onEscape(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const props = {
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      inside.current = true;
      if (event.pointerType !== 'mouse' || open || blocked.current) return;
      if (peek) window.clearTimeout(timer.current);
      else schedule(true, PEEK_DELAY_MS);
    },
    onPointerLeave: () => {
      inside.current = false;
      blocked.current = false;
      if (peek) schedule(false, PEEK_CLOSE_MS);
      else window.clearTimeout(timer.current);
    },
  };

  return { peek: peek && !open, peekProps: props, endPeek: end };
}

/** The [ key toggles the menu, except while typing or with a modifier held. */
function useToggleShortcut(onToggle: () => void) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== TOGGLE_KEY || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.defaultPrevented || event.repeat) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]'))
      return;
    // A dialog (quick search, a modal) owns the keyboard while it is open.
    if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
    event.preventDefault();
    onToggle();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
}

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
  // The closed and open logos are different buttons, so after a click the new one takes focus.
  const refocusToggleRef = useRef(false);
  const { peek, peekProps, endPeek } = usePeek(open);
  // What last changed the width: a pin (the page moves too, 400ms) or a peek (the rail alone,
  // a little quicker). Nothing yet: the first paint never animates.
  const [motion, setMotion] = useState<'pin' | 'peek' | null>(null);
  if (peek && motion !== 'peek') setMotion('peek');

  const toggle = (refocus: boolean) => {
    refocusToggleRef.current = refocus;
    endPeek();
    setMotion('pin');
    onToggle();
  };
  useToggleShortcut(() => toggle(false));

  return (
    <nav
      id={RAIL_ID}
      aria-label="Main"
      {...peekProps}
      data-peek={peek ? '' : undefined}
      className={cn(
        // Absolute, not fixed: the shell never scrolls, and a fixed rail is drawn on its own layer,
        // whose edge shifts during the theme change at display scales like 110% and 125%.
        // The clip keeps content that is wider than the rail hidden past its edge while it
        // widens (8px spare for the active tab's overhang and fillets).
        'app-rail absolute top-[var(--rail-inset)] bottom-[var(--rail-inset)] left-[var(--rail-inset)] z-20 flex flex-col rounded-[var(--rail-radius)] bg-navy pl-2 [clip-path:inset(0_-8px_0_0)] phone:hidden',
        open ? 'w-rail-open py-[var(--rail-open-pad)]' : 'py-[var(--rail-pad)]',
        open || peek ? 'w-rail-open' : 'w-rail',
        // A pin uses the content margin's duration and curve (AppShell.tsx).
        (animate || motion) && 'transition-[width] ease-glide motion-reduce:transition-none',
        motion === 'peek' ? 'duration-300' : 'duration-[400ms]',
      )}
    >
      {open ? (
        <OpenRail
          pathname={pathname}
          badges={badges}
          onToggle={() => toggle(true)}
          refocusRef={refocusToggleRef}
          animate={animate}
        />
      ) : (
        <ClosedRail
          pathname={pathname}
          badges={badges}
          peek={peek}
          onToggle={() => toggle(true)}
          refocusRef={refocusToggleRef}
          animate={animate}
        />
      )}
    </nav>
  );
}

/*
 * When the rail mounts (opens or closes) or the route changes, scroll only the nav region
 * (never the page) so the active tab sits fully in view, 24px clear of the edges: room for its
 * fillets and for the 18px edge fades, which would otherwise wash out a tab at the edge (the
 * closed rail on short screens). Nothing happens when the region does not scroll.
 */
function useActiveTabInView(pathname: string) {
  useEffect(() => {
    const region = document.getElementById(NAV_REGION_ID);
    const item = region?.querySelector<HTMLElement>('a[aria-current="page"]');
    if (!region || !item || region.scrollHeight <= region.clientHeight) return;
    const box = region.getBoundingClientRect();
    const tab = item.getBoundingClientRect();
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    if (tab.bottom > box.bottom - ACTIVE_EDGE) {
      region.scrollBy({ top: tab.bottom - (box.bottom - ACTIVE_EDGE), behavior });
    } else if (tab.top < box.top + ACTIVE_EDGE) {
      region.scrollBy({ top: -(box.top + ACTIVE_EDGE - tab.top), behavior });
    }
  }, [pathname]);
}

/*
 * The logo is the menu toggle (there is no separate expand or collapse button): click it, or
 * press [, to keep the menu open (the page makes room) or to collapse it. On hover or keyboard
 * focus the mark turns into a sidebar icon so it reads as a control. Tooltip: always in the open
 * rail; in the closed one only on keyboard focus, since a hover there starts the peek, which
 * shows its own hint.
 */
function RailLogoToggle({
  open,
  onToggle,
  refocusRef,
  className,
}: {
  open: boolean;
  onToggle: () => void;
  refocusRef: RefObject<boolean>;
  className?: string;
}) {
  const label = open ? NAV_COLLAPSE_LABEL : NAV_EXPAND_LABEL;
  const { triggerProps, tooltip } = useTooltip(`${label} · [`);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!refocusRef.current) return;
    refocusRef.current = false;
    ref.current?.focus();
  }, [refocusRef]);
  const tooltipProps = open
    ? triggerProps
    : { onFocus: triggerProps.onFocus, onBlur: triggerProps.onBlur };
  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={onToggle}
        aria-label={label}
        aria-expanded={open}
        aria-controls={RAIL_ID}
        aria-keyshortcuts={TOGGLE_KEY}
        {...tooltipProps}
        className={cn(
          'group/logo relative shrink-0 rounded-[11px] transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100',
          className,
        )}
      >
        <LogoMark />
        <span
          aria-hidden
          className="absolute inset-0 grid scale-75 place-items-center rounded-[11px] bg-white text-black opacity-0 transition-[opacity,scale] duration-200 group-hover/logo:scale-100 group-hover/logo:opacity-100 group-focus-visible/logo:scale-100 group-focus-visible/logo:opacity-100 motion-reduce:transition-none"
        >
          <SidebarSimple size={20} weight={NAV_ICON_WEIGHT} />
        </span>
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
  peek,
  className,
  ...rest
}: {
  label: string;
  icon: NavItem['icon'];
  onClick?: () => void;
  /** The rail is peeking: show the label instead of a tooltip. */
  peek: boolean;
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
        // Keyboard focus only: a mouse resting here peeks the rail and shows the label itself.
        {...(peek ? {} : { onFocus: triggerProps.onFocus, onBlur: triggerProps.onBlur })}
        className={cn(
          // As wide as the rail plus 2px, like the closed nav tabs (RailItem.tsx).
          'flex h-(--rail-tab) w-[calc(100%+2px)] shrink-0 items-center rounded-l-[var(--tab-radius)] pl-5 text-rail-text transition-colors duration-200 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky',
          className,
        )}
      >
        <Icon
          size={NAV_ICON_SIZE_CLOSED}
          weight={NAV_ICON_WEIGHT}
          aria-hidden
          className="shrink-0"
        />
        <span
          aria-hidden
          className={cn('ml-[14px] text-[14px] font-medium whitespace-nowrap', railReveal(peek))}
        >
          {label}
        </span>
      </button>
      {!peek && tooltip}
    </>
  );
}

/** The rail's groups and footer items this admin may open (role permissions, Settings). */
export function useNav() {
  const { permissions } = useAccount();
  return useMemo(
    () => ({
      middle: navFor(NAV_MIDDLE_GROUPS, permissions),
      footer: navFor([{ label: 'Account', items: NAV_FOOTER }], permissions).flatMap(
        (g) => g.items,
      ),
    }),
    [permissions],
  );
}

/*
 * Closed rail, 1440x900: logo 44px at the top (14px in), the search row under it, then the
 * groups split by separators, then Settings and sign out pinned at the bottom. Rows are 42px
 * apart at 900px and taller (09-products drew 46px; steps 13 and 14 tightened them to fit
 * Assign staff and the pinned footer), 40px up to 890px tall and 38px up to 858px tall. Below 800px
 * the tabs themselves shrink in steps (.app-rail in globals.css), so the whole menu shows down to
 * 600px tall.
 */
function ClosedRail({
  pathname,
  badges,
  peek,
  onToggle,
  refocusRef,
  animate,
}: {
  pathname: string;
  badges: NavBadges;
  peek: boolean;
  onToggle: () => void;
  refocusRef: RefObject<boolean>;
  animate: boolean;
}) {
  const openSearch = useQuickSearch();
  const [signOut, signOutDialog] = useConfirmSignOut();
  const nav = useNav();
  useActiveTabInView(pathname);

  return (
    // After a collapse the closed content fades in while the rail narrows (it already fits).
    <div className={cn('flex min-h-0 flex-1 flex-col', animate && 'rail-fade-in-fast')}>
      <div className="flex shrink-0 flex-col">
        {/* While peeking: the wordmark, and a hint that the logo (or [) keeps the menu open. */}
        <div className="flex items-center gap-2.5 pr-3.5">
          <RailLogoToggle
            open={false}
            onToggle={onToggle}
            refocusRef={refocusRef}
            className="ml-2"
          />
          <Wordmark className={cn('whitespace-nowrap', railReveal(peek))} />
          <span
            aria-hidden
            className={cn(
              'ml-auto flex items-center gap-1.5 text-[11px] whitespace-nowrap text-rail-label',
              railReveal(peek),
            )}
          >
            Keep open
            <kbd className="rounded-full bg-rail-kbd px-[7px] font-sans text-[10px] leading-[17px] text-white/70">
              [
            </kbd>
          </span>
        </div>
        <div className="mt-1.5 flex h-[var(--rail-pitch)] items-center">
          <ClosedIconButton
            label={NAV_SEARCH.label}
            icon={NAV_SEARCH.icon}
            onClick={openSearch}
            peek={peek}
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+K Meta+K"
          />
        </div>
      </div>

      {/*
        Flexible rhythm: rows prefer 44px (at least --rail-row, at most 46px) and separators 19px
        (at least --rail-sep-min), so tall screens spread out and short ones tighten; below those floors
        the region scrolls (the active tab is kept in view).
      */}
      <ScrollArea
        id={NAV_REGION_ID}
        scrollbar="hidden"
        fade="both"
        className="-mr-2 flex min-h-0 flex-1 flex-col py-(--rail-fillet) pr-2"
      >
        {nav.middle.map((group, index) => (
          <Fragment key={group.label}>
            {index > 0 && <FlexSeparator className="flex" />}
            <ul
              aria-label={group.label}
              className="flex shrink flex-col"
              style={{ minHeight: `calc(${group.items.length} * var(--rail-row))` }}
            >
              {group.items.map((item) => (
                <li
                  key={item.href}
                  className="flex max-h-[46px] min-h-(--rail-row) flex-[1_1_44px] items-center"
                >
                  <RailItem
                    item={item}
                    active={isActive(pathname, item.href)}
                    variant="closed"
                    badge={badgeFor(item, badges)}
                    peek={peek}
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
          {nav.footer.map((item) => (
            <li key={item.href} className="flex h-[var(--rail-pitch)] items-center">
              <RailItem
                item={item}
                active={isActive(pathname, item.href)}
                variant="closed"
                badge={badgeFor(item, badges)}
                peek={peek}
              />
            </li>
          ))}
          {SIGN_IN_ENABLED && (
            <li className="flex h-[var(--rail-pitch)] items-center">
              <ClosedIconButton
                label={NAV_SIGN_OUT.label}
                icon={NAV_SIGN_OUT.icon}
                onClick={signOut}
                peek={peek}
              />
              {signOutDialog}
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

/**
 * A group separator whose spacing flexes with the room (closed rail; open rail on short
 * screens). className must set its display (flex, or hidden with a variant that shows it).
 */
function FlexSeparator({ className }: { className: string }) {
  return (
    <div
      aria-hidden
      className={cn('max-h-[22px] min-h-(--rail-sep-min) flex-[1_1_19px] items-center', className)}
    >
      {/* z-index below the sliding tab (.rail-tab is -1), so the tab passes over the line. */}
      <span className="relative -z-10 ml-[18px] h-px w-[30px] bg-rail-sep" />
    </div>
  );
}

function Separator({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('relative -z-10 ml-[18px] h-px w-[30px] shrink-0 bg-rail-sep', className)}
    />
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
  const [signOut, signOutDialog] = useConfirmSignOut();
  const { user, cityLabel } = useAccount();
  const nav = useNav();
  const pill = 'bg-rail-surface mr-3.5 ml-1 flex items-center rounded-full';

  useActiveTabInView(pathname);

  return (
    // Laid out at the open width from the first frame (the rail clips it while it widens), so
    // the contents are uncovered as the rail grows instead of squeezing and popping in.
    <div
      className={cn(
        'flex min-h-0 w-[calc(var(--spacing-rail-open)-8px)] flex-1 shrink-0 flex-col',
        animate && 'rail-fade-in',
      )}
    >
      <div className="flex shrink-0 flex-col">
        <div className="flex items-center gap-2.5 pr-3.5">
          <RailLogoToggle open onToggle={onToggle} refocusRef={refocusRef} className="ml-3" />
          <Wordmark />
        </div>

        {/*
          The current city (AccountProvider); the topbar city menu changes it. Hidden up to 800px
          tall, where the topbar menu is enough.
        */}
        <div
          className={cn(
            pill,
            'mt-2 h-[44px] shrink-0 gap-2.5 pr-3.5 pl-[11px] [@media(max-height:860px)]:hidden',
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
        pt-1.5: the first group label already leaves room for a fillet above Overview (pt-6 when
        the labels give way to separators). pb-6 is the fillet room below Finance; on short
        screens the region reaches into the Settings row by --rail-open-overlap (that row has no
        fill), so less of it costs height.
        Flexible rhythm: rows prefer 39px (36px tab and a gap, at most 40px, at least 36px) and
        group labels 28px with the text sitting low, next to its group (at least 16px). Up to
        860px tall the labels give way to thin separators, which keeps the rows from crowding;
        each list is still named by its (hidden) label. Below the floors the region scrolls.
      */}
      <ScrollArea
        id={NAV_REGION_ID}
        scrollbar="hidden"
        fade="both"
        className="-mr-2 mb-[calc(0px-var(--rail-open-overlap))] flex min-h-0 flex-1 flex-col pt-1.5 pr-2 pb-(--rail-fillet) [@media(max-height:860px)]:pt-(--rail-fillet)"
      >
        {nav.middle.map((group, index) => {
          const labelId = `rail-group-${group.label.toLowerCase()}`;
          return (
            <Fragment key={group.label}>
              <p
                id={labelId}
                className="ml-[18px] flex max-h-[30px] min-h-4 flex-[1_1_28px] shrink items-end pb-[5px] text-[10px] leading-3 tracking-[0.12em] text-rail-label uppercase [@media(max-height:860px)]:hidden"
              >
                {group.label}
              </p>
              {index > 0 && <FlexSeparator className="hidden [@media(max-height:860px)]:flex" />}
              <ul
                aria-labelledby={labelId}
                className="flex shrink flex-col"
                style={{ minHeight: `calc(${group.items.length} * var(--rail-open-tab))` }}
              >
                {group.items.map((item) => (
                  <li
                    key={item.href}
                    className="flex max-h-10 min-h-(--rail-open-tab) flex-[1_1_39px] flex-col"
                  >
                    <RailItem
                      item={item}
                      active={isActive(pathname, item.href)}
                      variant="open"
                      badge={badgeFor(item, badges)}
                    />
                  </li>
                ))}
              </ul>
            </Fragment>
          );
        })}
      </ScrollArea>

      <div className="flex shrink-0 flex-col">
        <ul aria-label="Account">
          {nav.footer.map((item) => (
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
            className="grid size-[min(36px,calc(var(--rail-open-profile)-8px))] shrink-0 place-items-center rounded-full bg-white text-[13px] font-bold text-black"
          >
            {user?.initials}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[13px] leading-4 font-semibold text-white">
              {user?.name}
            </span>
            <span className="text-[11px] leading-4 text-rail-label">{user?.role}</span>
          </span>
          {SIGN_IN_ENABLED && (
            <button
              type="button"
              onClick={signOut}
              aria-label={NAV_SIGN_OUT.label}
              className="ml-auto grid size-8 place-items-center rounded-full text-rail-text-open hover:text-white focus-visible:outline-2 focus-visible:outline-sky"
            >
              <SignOutIcon size={20} weight={NAV_ICON_WEIGHT} aria-hidden />
            </button>
          )}
          {signOutDialog}
        </div>
      </div>
    </div>
  );
}
