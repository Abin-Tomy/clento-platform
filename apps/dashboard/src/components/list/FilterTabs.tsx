'use client';

import { useOptimistic } from 'react';
import { Tabs, type TabsProps } from '@/components/ui/Tabs';
import { useListParams } from './useListParams';

export interface FilterTabItem {
  value: string;
  label: string;
  count?: number;
}

export interface FilterTabsProps {
  /** The URL param the tabs write, e.g. "status" or "view". */
  param: string;
  items: FilterTabItem[];
  /** Current value, parsed and validated by the server page. */
  value: string;
  /** The value that means "no param" (kept out of the URL). */
  defaultValue: string;
  'aria-label': string;
  variant?: TabsProps['variant'];
  className?: string;
}

/**
 * Tabs bound to one URL param. Selecting a tab pushes a history entry and resets ?page=;
 * the selection shows at once (optimistic) while the server renders the new view.
 */
export function FilterTabs({
  param,
  items,
  value,
  defaultValue,
  'aria-label': ariaLabel,
  variant,
  className,
}: FilterTabsProps) {
  const { navigate } = useListParams();
  const [selected, setSelected] = useOptimistic(value);

  return (
    <Tabs
      aria-label={ariaLabel}
      variant={variant}
      className={className}
      value={selected}
      onValueChange={(next) => {
        if (next === selected) return;
        navigate(
          { [param]: next === defaultValue ? null : next },
          { before: () => setSelected(next) },
        );
      }}
      items={items.map((item) => ({ id: item.value, label: item.label, count: item.count }))}
    />
  );
}
