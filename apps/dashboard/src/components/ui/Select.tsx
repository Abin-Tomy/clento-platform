import type { SelectHTMLAttributes } from 'react';
import { CaretDown } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { CONTROL_INNER, CONTROL_SHELL } from './Input';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** Classes for the pill wrapper. */
  className?: string;
}

/** Native <select>, styled like Input, with a CaretDown. */
export function Select({ className, children, ...rest }: SelectProps) {
  return (
    <span className={cn(CONTROL_SHELL, 'relative pr-0', className)}>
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
