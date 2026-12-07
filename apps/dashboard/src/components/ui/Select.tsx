'use client';

import {
  Children,
  isValidElement,
  useState,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { cn } from '@/lib/cn';
import { Dropdown, type DropdownOption } from './Dropdown';
import { controlShell, type ControlTone } from './Input';

export type SelectOption = DropdownOption;

/** What onChange receives: the shape of a native change event's target, so handlers read e.target.value. */
export interface SelectChangeEvent {
  target: { value: string };
  currentTarget: { value: string };
}

export interface SelectProps {
  value?: string;
  /** Uncontrolled starting value. */
  defaultValue?: string;
  onChange?: (event: SelectChangeEvent) => void;
  /** The options, or pass <option> children as with a native select. */
  options?: SelectOption[];
  children?: ReactNode;
  /** Accessible name when no Field label names the control. */
  label?: string;
  /** Muted text before the value, e.g. "Sort". */
  prefixLabel?: string;
  /** Shown muted while nothing is chosen (also the label of a value="" option). */
  placeholder?: string;
  disabled?: boolean;
  /** Error state without a Field (a Field passes aria-invalid itself). */
  error?: boolean;
  name?: string;
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  'aria-labelledby'?: string;
  /** Classes for the pill wrapper. */
  className?: string;
  /** light (default, bordered) or card (borderless, inside a card). */
  tone?: Exclude<ControlTone, 'dark'>;
  /** The trigger button, e.g. to focus it after a failed submit. */
  ref?: Ref<HTMLButtonElement>;
  /** Start open without taking focus (/dev/components). */
  defaultOpen?: boolean;
}

type OptionElement = ReactElement<{ value?: string; disabled?: boolean; children?: ReactNode }>;

const textOf = (node: ReactNode): string =>
  Children.toArray(node)
    .map((n) => (typeof n === 'string' || typeof n === 'number' ? String(n) : ''))
    .join('');

/** <option> children to options, so call sites written for the native select stay unchanged. */
function optionsFrom(children: ReactNode): SelectOption[] {
  return Children.toArray(children)
    .filter((c): c is OptionElement => isValidElement(c) && c.type === 'option')
    .map((c) => {
      const label = textOf(c.props.children);
      return { value: c.props.value ?? label, label, disabled: c.props.disabled };
    });
}

/**
 * Dropdown styled like Input (light or card pill, 38px) with a CaretDown, built on Dropdown: a
 * listbox popup with a check on the selected option. Replaces the native select; the props of
 * a native select it was used with (value, onChange reading e.target.value, <option> children,
 * disabled options, Field's id and aria props) keep working.
 */
export function Select({
  value: controlled,
  defaultValue = '',
  onChange,
  options: given,
  children,
  label,
  prefixLabel,
  placeholder,
  disabled,
  error,
  name,
  id,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  'aria-labelledby': labelledBy,
  className,
  tone = 'light',
  ref,
  defaultOpen,
}: SelectProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = controlled ?? own;
  const options = given ?? optionsFrom(children);
  const blank = options.find((o) => o.value === '');

  return (
    <Dropdown
      ref={ref}
      defaultOpen={defaultOpen}
      id={id}
      name={name}
      value={value}
      options={options}
      onChange={(next) => {
        if (controlled === undefined) setOwn(next);
        onChange?.({ target: { value: next }, currentTarget: { value: next } });
      }}
      label={label}
      // A Field's label (Field gives it the id "<control id>-label").
      labelledBy={labelledBy ?? (!label && id ? `${id}-label` : undefined)}
      prefixLabel={prefixLabel}
      placeholder={placeholder ?? blank?.label}
      disabled={disabled}
      aria-describedby={describedBy}
      aria-invalid={invalid ?? (error || undefined)}
      className={cn(controlShell(tone), 'pr-0', className)}
      triggerClassName="h-full w-full flex-1 rounded-full pr-9"
      caretClassName="right-3 text-ink"
    />
  );
}
