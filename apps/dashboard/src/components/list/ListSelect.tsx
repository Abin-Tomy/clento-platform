'use client';

import { useOptimistic } from 'react';
import { CaretDown } from '@phosphor-icons/react/ssr';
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

/** Native select bound to one URL param. A change pushes a history entry and resets ?page=. */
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
    <span className={cn(listControlShell(surface), className)}>
      <select
        aria-label={label}
        value={selected}
        onChange={(event) => {
          const next = event.target.value;
          navigate(
            { [param]: next === defaultValue ? null : next },
            { before: () => setSelected(next) },
          );
        }}
        // field-sizing: the pill fits the selected option, not the longest one (05, 07).
        className="field-sizing-content h-full cursor-pointer appearance-none rounded-full bg-transparent pr-[34px] pl-3.5 outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <CaretDown
        size={14}
        weight="bold"
        aria-hidden
        className="pointer-events-none absolute right-3.5"
      />
    </span>
  );
}
