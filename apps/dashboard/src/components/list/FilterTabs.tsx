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
 * Tabs bound to one URL param. A click, Enter or Space pushes a history entry; arrow keys
 * (and Home/End) replace it, so Back skips the tabs passed on the way. Any change resets
 * ?page=; the selection shows at once (optimistic) while the server renders the new view.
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
      onValueChange={(next, source) => {
        if (next === selected) return;
        navigate(
          { [param]: next === defaultValue ? null : next },
          { replace: source === 'arrow', before: () => setSelected(next) },
        );
      }}
      items={items.map((item) => ({ id: item.value, label: item.label, count: item.count }))}
    />
  );
}
