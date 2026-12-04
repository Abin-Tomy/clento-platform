'use client';

import { useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { Check, Minus } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** Shows a dash. Sets the native indeterminate property (aria reads it as "mixed"). */
  indeterminate?: boolean;
  /** Optional visible label next to the box. Without it, pass aria-label. */
  label?: ReactNode;
  /** dark: for the dark login panel (white outline, lavender when checked). */
  tone?: 'light' | 'dark';
}

/**
 * Native checkbox, restyled. Controlled (checked + onChange) or uncontrolled (defaultChecked).
 */
export function Checkbox({
  indeterminate = false,
  label,
  tone = 'light',
  className,
  ...rest
}: CheckboxProps) {
  const dark = tone === 'dark';
  const ref = useRef<HTMLInputElement>(null);

  // indeterminate is a DOM property only, not an attribute.
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  const box = (
    <span className="relative inline-grid size-[18px] shrink-0 place-items-center">
      <input
        ref={ref}
        type="checkbox"
        {...rest}
        className={cn(
          'peer size-[18px] cursor-pointer appearance-none rounded-[6px] border transition-colors motion-reduce:transition-none',
          dark
            ? 'border-white/40 bg-white/10 checked:border-lavender checked:bg-lavender indeterminate:border-lavender indeterminate:bg-lavender'
            : 'border-control-border bg-white checked:border-ink checked:bg-ink indeterminate:border-ink indeterminate:bg-ink',
          'disabled:cursor-not-allowed disabled:opacity-40',
          FOCUS_RING,
          !label && className,
        )}
      />
      {indeterminate ? (
        <Minus
          size={12}
          weight="bold"
          aria-hidden
          className={cn('pointer-events-none absolute', dark ? 'text-ink' : 'text-white')}
        />
      ) : (
        <Check
          size={12}
          weight="bold"
          aria-hidden
          className={cn(
            'pointer-events-none absolute hidden peer-checked:block',
            dark ? 'text-ink' : 'text-white',
          )}
        />
      )}
    </span>
  );

  if (!label) return box;
  return (
    <label
      className={cn(
        'inline-flex cursor-pointer items-center gap-2.5 text-[13px] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60',
        dark ? 'text-white/85' : 'text-ink',
        className,
      )}
    >
      {box}
      {label}
    </label>
  );
}
