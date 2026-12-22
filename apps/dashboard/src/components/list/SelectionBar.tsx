'use client';

import type { ReactNode } from 'react';
import { Checkbox } from '@/components/ui/Checkbox';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export interface SelectionBarAction {
  label: string;
  onClick?: () => void;
}

export interface SelectionBarProps {
  /** Rows selected. The actions are disabled at 0. */
  count: number;
  /** Rows the select-all box covers, usually the rows on screen. 0 disables it. */
  total: number;
  onToggleAll: () => void;
  /** Names the select-all box, e.g. "Select all products on this page". */
  toggleLabel: string;
  actions: SelectionBarAction[];
  /** Right-hand slot, e.g. a "Bulk edit" link. */
  aside?: ReactNode;
  className?: string;
}

/* 09-products: 42px board-coloured bar, 30px mist pills with 12px labels, 12px apart and 12px
   inside its edges. */
const PILL =
  'h-[30px] phone:h-9 shrink-0 rounded-full bg-mist px-3 text-[12px] font-semibold whitespace-nowrap text-ink';

/**
 * Bulk-selection bar above a table: a select-all box, the count and actions on the selection.
 * Pair it with DataTable selectAll="outside" so the table has no second select-all.
 */
export function SelectionBar({
  count,
  total,
  onToggleAll,
  toggleLabel,
  actions,
  aside,
  className,
}: SelectionBarProps) {
  const all = total > 0 && count >= total;
  const none = count === 0;
  return (
    <div
      role="group"
      aria-label="Bulk actions"
      className={cn(
        'flex h-[42px] items-center gap-3 overflow-x-auto rounded-[14px] bg-board px-3 phone:h-[52px]',
        className,
      )}
    >
      <label className="flex shrink-0 phone:-ml-3 phone:h-11 phone:items-center phone:pr-2 phone:pl-3">
        <Checkbox
          size="sm"
          aria-label={toggleLabel}
          checked={all}
          indeterminate={!all && !none}
          onChange={onToggleAll}
          disabled={total === 0}
        />
      </label>
      <span
        aria-live="polite"
        className="shrink-0 text-[13px] font-semibold whitespace-nowrap text-ink tabular-nums"
      >
        {`${count} selected`}
      </span>
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          onClick={action.onClick}
          disabled={none}
          className={cn(
            PILL,
            'hover:bg-mist-strong disabled:cursor-not-allowed disabled:text-muted disabled:hover:bg-mist',
            FOCUS_RING,
          )}
        >
          {action.label}
        </button>
      ))}
      {aside && <span className="ml-auto shrink-0 pl-3">{aside}</span>}
    </div>
  );
}
