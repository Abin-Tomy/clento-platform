'use client';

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
}

/*
 * One rail link. Active styling (white tab + SVG fillets) keys off aria-current, see
 * .rail-item in globals.css. Row heights come from the rail's CSS variables (.app-rail), which
 * step down on short viewports.
 */
export function RailItem({ item, active, variant, badge }: RailItemProps) {
  const { label, href, icon: Icon } = item;
  const hasBadge = badge !== undefined && badge > 0;
  const { triggerProps, tooltip } = useTooltip(label);

  if (variant === 'closed') {
    return (
      <>
        <Link
          href={href}
          aria-current={active ? 'page' : undefined}
          aria-label={hasBadge ? `${label}, ${badge} need attention` : label}
          {...triggerProps}
          className={cn(
            // The tab is 2px shorter than its row (1px margins), 72px wide so it overhangs the
            // rail edge by 2px like the fillets. 42px tall at 900px (09-products).
            'rail-item group relative my-px flex h-[calc(var(--rail-pitch)-2px)] w-[72px] shrink-0 items-center rounded-l-[var(--tab-radius)] pl-5',
            'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lavender',
            active ? 'bg-white text-ink' : 'text-rail-text hover:text-white',
          )}
        >
          <Icon size={NAV_ICON_SIZE_CLOSED} weight={NAV_ICON_WEIGHT} aria-hidden />
          {hasBadge && (
            <span
              aria-hidden
              className={cn(
                'absolute top-[calc(50%-10px)] right-[24px] size-[9px] rounded-full border-2 bg-lavender',
                active ? 'border-white' : 'border-ink',
              )}
            />
          )}
        </Link>
        {tooltip}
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
        // ml-1: the tab starts at x 26 like the pills. The tab is always 36px (the floor); the
        // rest of the row pitch is the gap under it (1px, none on short screens).
        'rail-item relative -mr-[2px] mb-[calc(var(--rail-open-pitch)-36px)] ml-1 flex h-9 items-center gap-3 rounded-l-[var(--tab-radius)] px-4 text-[14px] font-medium whitespace-nowrap',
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
