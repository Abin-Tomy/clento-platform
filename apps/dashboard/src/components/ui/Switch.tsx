'use client';

import { useId, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export interface SwitchProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onChange' | 'value'
> {
  /** Controlled value. */
  checked?: boolean;
  /** Uncontrolled initial value. */
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Optional visible label. Without it, pass aria-label. */
  label?: ReactNode;
}

/** On/off toggle: 40x22 track, role="switch". */
export function Switch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  label,
  className,
  disabled,
  onClick,
  id,
  ...rest
}: SwitchProps) {
  const autoId = useId();
  const switchId = id ?? autoId;
  const [internal, setInternal] = useState(defaultChecked);
  const isControlled = checked !== undefined;
  const on = isControlled ? checked : internal;

  const button = (
    <button
      type="button"
      id={switchId}
      role="switch"
      aria-checked={on}
      disabled={disabled}
      {...rest}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (!isControlled) setInternal(!on);
        onCheckedChange?.(!on);
      }}
      className={cn(
        'relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        on ? 'bg-ink dark:bg-sky' : 'bg-line',
        FOCUS_RING,
        !label && className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute top-[3px] left-[3px] size-4 rounded-full transition-transform duration-150 motion-reduce:transition-none',
          on ? 'translate-x-[18px] bg-sky dark:bg-navy' : 'translate-x-0 bg-white',
        )}
      />
    </button>
  );

  if (!label) return button;
  // A <label for> names the switch and toggles it when clicked (buttons are labelable).
  return (
    <span className={cn('inline-flex items-center gap-2.5 text-[13px] text-ink', className)}>
      {button}
      <label htmlFor={switchId} className="cursor-pointer">
        {label}
      </label>
    </span>
  );
}
