'use client';

import { useLayoutEffect, useRef } from 'react';
import Link from 'next/link';
import { NAV_ICON_SIZE, NAV_ICON_SIZE_CLOSED, NAV_ICON_WEIGHT } from '@/config/nav';
import { useTooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';
import type { NavItem } from '@/types/nav';

interface RailItemProps {
  item: NavItem;
  active: boolean;
  variant: 'closed' | 'open';
  /** Count that needs attention, already resolved from badgeKey or badge. 0 or none: no badge. */
  badge?: number;
  /** Closed rail only: the rail is peeking (widened under the pointer), so show the label. */
  peek?: boolean;
}

/**
 * Labels and counts that slide out beside the closed rail's icons while it peeks (Rail.tsx).
 * They fade in a moment after the rail starts to widen and leave at once when it narrows.
 * Hidden (visibility) otherwise, so they never catch the pointer past the rail's edge.
 */
export function railReveal(peek: boolean) {
  return cn(
    'transition-[opacity,translate,visibility] motion-reduce:transition-none',
    peek
      ? 'visible translate-x-0 opacity-100 duration-200 delay-75'
      : 'invisible -translate-x-1 opacity-0 duration-100',
  );
}

/** The tab shown last, so the next active item knows where to slide in from. */
let lastTab: HTMLElement | null = null;

const SLIDE_MS = 380;
const SLIDE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/*
 * The white tab is its own layer (.rail-tab, behind the icon and label, see globals.css) in
 * every item and shows only on the active one. When the route changes, the new tab starts where
 * the old one was and slides into place (FLIP), so the selection flows from one item to the
 * next instead of jumping. Skipped when the rail has just switched between closed and open (the
 * old tab is gone) and under prefers-reduced-motion.
 */
function useTabSlide(active: boolean) {
  const tabRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const tab = tabRef.current;
    if (!active || !tab) return;
    const previous = lastTab;
    lastTab = tab;
    if (!previous || previous === tab || !previous.isConnected) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dy = previous.getBoundingClientRect().top - tab.getBoundingClientRect().top;
    if (Math.abs(dy) < 1) return;
    tab.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }], {
      duration: SLIDE_MS,
      easing: SLIDE_EASE,
    });
  }, [active]);
  return tabRef;
}

/*
 * One rail link. Active styling (white tab + SVG fillets) keys off aria-current, see
 * .rail-item and .rail-tab in globals.css. Row heights come from the rail's CSS variables
 * (.app-rail), which step down on short viewports.
 */
export function RailItem({ item, active, variant, badge, peek = false }: RailItemProps) {
  const { label, href, icon: Icon } = item;
  const hasBadge = badge !== undefined && badge > 0;
  const { triggerProps, tooltip } = useTooltip(label);
  const tabRef = useTabSlide(active);
  const tab = <span ref={tabRef} aria-hidden className="rail-tab rounded-l-[var(--tab-radius)]" />;

  if (variant === 'closed') {
    return (
      <>
        <Link
          href={href}
          aria-current={active ? 'page' : undefined}
          aria-label={hasBadge ? `${label}, ${badge} need attention` : label}
          // Keyboard focus only: a mouse resting here peeks the rail and shows the label itself.
          {...(peek ? {} : { onFocus: triggerProps.onFocus, onBlur: triggerProps.onBlur })}
          className={cn(
            // A 38px tab (less on short screens, --rail-tab) centred in its row, as wide as the rail plus
            // 2px so it overhangs the rail edge like the fillets: 72px closed, and it widens with
            // the rail when it peeks.
            'rail-item group relative flex h-(--rail-tab) w-[calc(100%+2px)] shrink-0 items-center rounded-l-[var(--tab-radius)] pl-5',
            'transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lavender motion-reduce:transition-none',
            // The new item turns ink only as the sliding tab arrives under it (delay-150).
            active ? 'text-ink delay-150' : 'text-rail-text hover:text-white',
          )}
        >
          {tab}
          <Icon
            size={NAV_ICON_SIZE_CLOSED}
            weight={NAV_ICON_WEIGHT}
            aria-hidden
            className="shrink-0 transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none"
          />
          <span
            aria-hidden
            className={cn('ml-[14px] text-[14px] font-medium whitespace-nowrap', railReveal(peek))}
          >
            {label}
          </span>
          {hasBadge && (
            <>
              {/* The dot sits on the icon's top right corner (x 39 in the tab). */}
              <span
                aria-hidden
                className={cn(
                  'absolute top-[calc(50%-10px)] left-[39px] size-[9px] rounded-full border-2 bg-lavender transition-colors duration-200',
                  active ? 'border-white' : 'border-ink',
                )}
              />
              <span
                aria-hidden
                className={cn(
                  'mr-6 ml-auto rounded-full bg-lavender px-1.5 text-[11px] leading-[15px] font-semibold text-ink',
                  railReveal(peek),
                )}
              >
                {badge}
              </span>
            </>
          )}
        </Link>
        {!peek && tooltip}
      </>
    );
  }

  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        // -mr-[2px]: the tab overhangs the rail edge by 2px (like the closed 72px item and the
        // fillets) so the rail's anti-aliased edge never shows as a hairline beside the tab.
        // ml-1: the tab starts at x 26 like the pills. The tab is 36px (less on short screens); the rest of its
        // flexible row (Rail.tsx) is the gap under it.
        'rail-item group relative -mr-[2px] ml-1 flex h-(--rail-open-tab) shrink-0 items-center gap-3 rounded-l-[var(--tab-radius)] px-4 text-[14px] font-medium whitespace-nowrap',
        'transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lavender motion-reduce:transition-none',
        // The new item turns ink only as the sliding tab arrives under it (delay-150).
        active ? 'text-ink delay-150' : 'text-rail-text-open hover:text-white',
      )}
    >
      {tab}
      <Icon
        size={NAV_ICON_SIZE}
        weight={NAV_ICON_WEIGHT}
        aria-hidden
        className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
      />
      <span>{label}</span>
      {hasBadge && (
        // mr-4 on top of the item's 16px right padding puts the pill ~30px from the rail edge
        // (the item overhangs the rail by 2px), as in 03-overview.png. 15px tall: "24" is 27px wide.
        <span className="mr-4 ml-auto rounded-full bg-lavender px-1.5 text-[11px] leading-[15px] font-semibold text-ink">
          {badge}
          <span className="sr-only"> need attention</span>
        </span>
      )}
    </Link>
  );
}
