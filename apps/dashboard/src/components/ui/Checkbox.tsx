'use client';

import { useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { Check, Minus } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export interface CheckboxProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'size'
> {
  /** Shows a dash. Sets the native indeterminate property (aria reads it as "mixed"). */
  indeterminate?: boolean;
  /** Optional visible label next to the box. Without it, pass aria-label. */
  label?: ReactNode;
  /** dark: for the dark login panel (white outline, lavender when checked). */
  tone?: 'light' | 'dark';
  /** md: 18px. sm: 16px, for table rows (07-orders). */
  size?: 'md' | 'sm';
  /**
   * tick (default): a white check on ink. solid: a filled ink square with no check, cream
   * border when off (18-settings role permissions).
   */
  look?: 'tick' | 'solid';
}

/**
 * Native checkbox, restyled. Controlled (checked + onChange) or uncontrolled (defaultChecked).
 */
export function Checkbox({
  indeterminate = false,
  label,
  tone = 'light',
  size = 'md',
  look = 'tick',
  className,
  ...rest
}: CheckboxProps) {
  const dark = tone === 'dark';
  const solid = look === 'solid' && !dark;
  const box = size === 'sm' ? 'size-4 rounded-[5px]' : 'size-[18px] rounded-[6px]';
  const ref = useRef<HTMLInputElement>(null);

  // indeterminate is a DOM property only, not an attribute.
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  const control = (
    <span className={cn('relative inline-grid shrink-0 place-items-center', box)}>
      <input
        ref={ref}
        type="checkbox"
        {...rest}
        className={cn(
          'peer cursor-pointer appearance-none border transition-colors motion-reduce:transition-none',
          box,
          dark
            ? 'border-white/40 bg-white/10 checked:border-lavender checked:bg-lavender indeterminate:border-lavender indeterminate:bg-lavender'
            : cn(
                solid ? 'border-cream-strong' : 'border-control-border',
                'bg-white checked:border-ink checked:bg-ink indeterminate:border-ink indeterminate:bg-ink',
              ),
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
      ) : solid ? null : (
        <Check
          size={12}
          weight="bold"
          aria-hidden
          className={cn(
            'pointer-events-none absolute scale-50 opacity-0 transition-[opacity,scale] duration-150 ease-settle peer-checked:scale-100 peer-checked:opacity-100 motion-reduce:transition-none',
            dark ? 'text-ink' : 'text-white',
          )}
        />
      )}
    </span>
  );

  if (!label) return control;
  return (
    <label
      className={cn(
        'inline-flex cursor-pointer items-center gap-2.5 text-[13px] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 phone:min-h-11',
        dark ? 'text-white/85' : 'text-ink',
        className,
      )}
    >
      {control}
      {label}
    </label>
  );
}
