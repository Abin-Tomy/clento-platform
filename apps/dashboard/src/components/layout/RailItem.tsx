'use client';

import Link from 'next/link';
import { NAV_ICON_SIZE, NAV_ICON_SIZE_CLOSED, NAV_ICON_WEIGHT } from '@/config/nav';
import { cn } from '@/lib/cn';
import type { NavItem } from '@/types/nav';

/** Closed-rail hover label. Needs a `group` parent; also shows on keyboard focus. */
export const RAIL_TOOLTIP =
  'pointer-events-none absolute top-1/2 left-[78px] z-30 -translate-y-1/2 rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap text-ink opacity-0 shadow-md shadow-ink/10 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100';

interface RailItemProps {
  item: NavItem;
  active: boolean;
  variant: 'closed' | 'open';
  /** Count that needs attention, already resolved from badgeKey or badge. 0 or none: no badge. */
  badge?: number;
}

/*
 * One rail link. Active styling (white tab + SVG fillets) keys off aria-current,
 * see .rail-item in globals.css.
 */
export function RailItem({ item, active, variant, badge }: RailItemProps) {
  const { label, href, icon: Icon } = item;
  const hasBadge = badge !== undefined && badge > 0;

  if (variant === 'closed') {
    return (
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          // 09-products: the active tab is 42px tall. Items sit 44px apart (46px in 09, which has
          // no Assign staff item; step 13 tightened them so all 18 fit at 900px), so the link is
          // 42px with 1px margins inside its 44px <li>.
          'rail-item group relative my-px flex h-[42px] w-[72px] shrink-0 items-center rounded-l-[var(--tab-radius)] pl-5',
          'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lavender',
          active ? 'bg-white text-ink' : 'text-rail-text hover:text-white',
        )}
      >
        <Icon size={NAV_ICON_SIZE_CLOSED} weight={NAV_ICON_WEIGHT} aria-hidden />
        {hasBadge && (
          <>
            <span
              aria-hidden
              className={cn(
                'absolute top-[11px] right-[24px] size-[9px] rounded-full border-2 bg-lavender',
                active ? 'border-white' : 'border-ink',
              )}
            />
            <span className="sr-only">{`, ${badge} need attention`}</span>
          </>
        )}
        {/* Tooltip doubles as the link's accessible name. */}
        <span className={RAIL_TOOLTIP}>{label}</span>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        // -mr-[2px]: the tab overhangs the rail edge by 2px (like the closed 72px item and the
        // fillets) so the rail's anti-aliased edge never shows as a hairline beside the tab.
        // ml-1: the tab starts at x 26 like the pills; 37px tab, items 38px apart (39px in 03, 05
        // and 07, which have no Assign staff item; step 13 tightened them so all 18 fit at 900px).
        'rail-item relative -mr-[2px] mb-px ml-1 flex h-[37px] items-center gap-3 rounded-l-[var(--tab-radius)] px-4 text-[14px] font-medium whitespace-nowrap',
        'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lavender',
        active ? 'bg-white text-ink' : 'text-rail-text-open hover:text-white',
      )}
    >
      <Icon size={NAV_ICON_SIZE} weight={NAV_ICON_WEIGHT} aria-hidden className="shrink-0" />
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
