import type { TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className, rows = 3, ...rest }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      {...rest}
      className={cn(
        'block min-h-[84px] w-full resize-y rounded-[22px] border border-line bg-white px-3 py-2.5 text-[13px] leading-relaxed text-ink placeholder:text-muted',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'aria-invalid:outline-2 aria-invalid:outline-offset-2 aria-invalid:outline-status-red',
        FOCUS_RING,
        className,
      )}
    />
  );
}
