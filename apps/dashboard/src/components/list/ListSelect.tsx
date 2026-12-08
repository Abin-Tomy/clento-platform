'use client';

import { useOptimistic } from 'react';
import { Dropdown } from '@/components/ui/Dropdown';
import { cn } from '@/lib/cn';
import { listControlShell, type ListSurface } from './controls';
import { useListParams } from './useListParams';

export interface ListSelectOption {
  value: string;
  label: string;
}

export interface ListSelectProps {
  param: string;
  options: ListSelectOption[];
  /** Current value, parsed and validated by the server page. */
  value: string;
  /** The value that means "no param" (kept out of the URL). */
  defaultValue: string;
  /** Accessible name, e.g. "Day". The visible text is the selected option. */
  label: string;
  surface?: ListSurface;
  className?: string;
}

/** Dropdown bound to one URL param. A change pushes a history entry and resets ?page=. */
export function ListSelect({
  param,
  options,
  value,
  defaultValue,
  label,
  surface = 'page',
  className,
}: ListSelectProps) {
  const { navigate } = useListParams();
  const [selected, setSelected] = useOptimistic(value);

  return (
    <Dropdown
      label={label}
      value={selected}
      options={options}
      onChange={(next) =>
        navigate(
          { [param]: next === defaultValue ? null : next },
          { before: () => setSelected(next) },
        )
      }
      className={cn(listControlShell(surface), className)}
      // The pill fits the selected option, not the longest one (05, 07).
      triggerClassName="h-full rounded-full pr-[34px] pl-3.5 whitespace-nowrap"
      caretClassName="right-3.5"
    />
  );
}
