import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ListToolbarProps {
  /** Left side, e.g. FilterTabs. */
  start?: ReactNode;
  /** Right side: the ListSearch. On phones it takes a line of its own. */
  search?: ReactNode;
  /** After the search: the ListSelects. On phones they are one line that scrolls sideways. */
  children?: ReactNode;
  /**
   * Let the controls take all the width next to `start` (07-orders, where the search has
   * flex-1 and stretches). Default: the controls keep their own widths, right-aligned.
   */
  grow?: boolean;
  className?: string;
}

/**
 * One row: tabs on the left, search and filters on the right (05-bookings). When both do not
 * fit, the controls move to their own row as a group, still right-aligned.
 */
export function ListToolbar({
  start,
  children,
  search,
  grow = false,
  className,
}: ListToolbarProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-6 gap-y-3 phone:block phone:space-y-2.5',
        className,
      )}
    >
      {start}
      <div
        className={cn(
          'ml-auto flex flex-wrap items-center justify-end gap-[9px]',
          grow && 'min-w-0 flex-1',
          'phone:ml-0 phone:block phone:space-y-2',
          // Tablets: one line again while everything fits on it.
          'tablet:flex tablet:justify-start tablet:space-y-0 tablet:[--row-bleed:4px] tablet:*:first:min-w-[220px] tablet:*:first:flex-1',
        )}
      >
        {search}
        {children && <div className="phone-row contents">{children}</div>}
      </div>
    </div>
  );
}
