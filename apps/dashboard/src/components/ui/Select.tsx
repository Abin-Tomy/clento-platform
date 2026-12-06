import type { Ref, SelectHTMLAttributes } from 'react';
import { CaretDown } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { CONTROL_INNER, controlShell, type ControlTone } from './Input';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** Classes for the pill wrapper. */
  className?: string;
  /** light (default, bordered) or card (borderless, inside a card). */
  tone?: Exclude<ControlTone, 'dark'>;
  /** The native select, e.g. to focus it after a failed submit. */
  ref?: Ref<HTMLSelectElement>;
}

/** Native <select>, styled like Input, with a CaretDown. */
export function Select({ className, children, tone = 'light', ...rest }: SelectProps) {
  return (
    <span className={cn(controlShell(tone), 'relative pr-0', className)}>
      <select {...rest} className={cn(CONTROL_INNER, 'cursor-pointer appearance-none pr-9')}>
        {children}
      </select>
      <CaretDown
        size={14}
        weight="bold"
        aria-hidden
        className="pointer-events-none absolute right-3 text-ink"
      />
    </span>
  );
}
