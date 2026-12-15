import type { TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** light (default): line border. card: no border, inside a card (10-product-edit). */
  tone?: 'light' | 'card';
  /** Show the resize grip (vertical only). Default true. */
  resize?: boolean;
}

export function Textarea({
  className,
  rows = 3,
  tone = 'light',
  resize = true,
  ...rest
}: TextareaProps) {
  return (
    <textarea
      rows={rows}
      {...rest}
      className={cn(
        'block min-h-[84px] w-full rounded-[22px] bg-white px-3 py-2.5 text-[13px] leading-relaxed text-ink placeholder:text-muted',
        resize ? 'resize-y' : 'resize-none',
        tone === 'light'
          ? 'border border-line'
          : 'border border-pale-strong transition-colors hover:border-lavender',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'aria-invalid:outline-2 aria-invalid:outline-offset-2 aria-invalid:outline-status-red',
        FOCUS_RING,
        className,
      )}
    />
  );
}
