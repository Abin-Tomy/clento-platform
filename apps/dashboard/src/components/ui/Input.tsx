import type { InputHTMLAttributes, ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import { FOCUS_WITHIN_RING } from '@/lib/ui';

/** light: white on light surfaces (10-product-edit). dark: on the dark login panel (20). */
export type ControlTone = 'light' | 'dark';
/** md: 38px (10-product-edit). lg: 54px (20-login). */
export type ControlSize = 'md' | 'lg';

const SHELL_TONE: Record<ControlTone, string> = {
  light: 'border border-line bg-white text-ink has-[[aria-invalid=true]]:outline-status-red',
  dark: 'bg-white/10 text-white has-[[aria-invalid=true]]:outline-status-red-light',
};

const SHELL_SIZE: Record<ControlSize, string> = {
  md: 'h-[38px] gap-2 px-3 text-[13px]',
  lg: 'h-[54px] gap-3 pr-3.5 pl-6 text-[15px]',
};

/** Pill shell for Input, Select and SearchInput. */
export function controlShell(tone: ControlTone = 'light', size: ControlSize = 'md') {
  return cn(
    'flex w-full items-center rounded-full',
    SHELL_TONE[tone],
    SHELL_SIZE[size],
    'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50',
    'has-[[aria-invalid=true]]:outline-2 has-[[aria-invalid=true]]:outline-offset-2',
    FOCUS_WITHIN_RING,
  );
}

/** The default (light, 38px) shell, used by Select and SearchInput. */
export const CONTROL_SHELL = controlShell();

/** Classes for the bare native control inside the shell. */
export function controlInner(tone: ControlTone = 'light') {
  return cn(
    'h-full min-w-0 flex-1 bg-transparent text-inherit outline-none disabled:cursor-not-allowed',
    tone === 'dark' ? 'placeholder:text-white/60' : 'placeholder:text-muted',
  );
}

export const CONTROL_INNER = controlInner();

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix' | 'size'> {
  /** Leading icon (Phosphor, duotone 16px). */
  prefixIcon?: Icon;
  /** Trailing icon (Phosphor, duotone 16px). */
  suffixIcon?: Icon;
  /** Trailing content such as a unit, key chip or icon button. */
  suffix?: ReactNode;
  tone?: ControlTone;
  size?: ControlSize;
  /** Classes for the pill wrapper (width, margins). */
  className?: string;
}

export function Input({
  prefixIcon: Prefix,
  suffixIcon: Suffix,
  suffix,
  tone = 'light',
  size = 'md',
  className,
  type = 'text',
  ...rest
}: InputProps) {
  const iconClass = cn('shrink-0', tone === 'dark' ? 'text-white/60' : 'text-muted');
  return (
    <span className={cn(controlShell(tone, size), className)}>
      {Prefix && <Prefix size={16} weight="duotone" aria-hidden className={iconClass} />}
      <input type={type} {...rest} className={controlInner(tone)} />
      {Suffix && <Suffix size={16} weight="duotone" aria-hidden className={iconClass} />}
      {suffix}
    </span>
  );
}
