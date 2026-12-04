import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Props a Field hands to its control so label, hint and error are linked. */
export interface FieldControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}

export interface FieldProps {
  label: string;
  hint?: string;
  /** Error text. Also marks the control aria-invalid. */
  error?: string;
  /** Render prop: spread the given props onto the control. */
  children: (control: FieldControlProps) => ReactNode;
  /** dark: label and error colours for the dark login panel (20). */
  tone?: 'light' | 'dark';
  className?: string;
}

/**
 * Label + control + hint/error. 6px between label and control; consecutive Fields are
 * 18px apart.
 *
 *   <Field label="Title" hint="Shown to customers">{(p) => <Input {...p} />}</Field>
 */
export function Field({ label, hint, error, children, tone = 'light', className }: FieldProps) {
  const dark = tone === 'dark';
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div
      className={cn(
        'flex flex-col',
        dark ? 'gap-2.5 not-last:mb-4' : 'gap-1.5 not-last:mb-[18px]',
        className,
      )}
    >
      <label
        htmlFor={id}
        className={cn(
          dark ? 'pl-1.5 text-[13px] leading-4 text-white/85' : 'text-xs font-semibold text-ink',
        )}
      >
        {label}
      </label>
      {children({
        id,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
      })}
      {error && (
        <p
          id={errorId}
          className={cn(
            dark ? 'pl-1.5 text-xs text-status-red-light' : 'text-[11px] text-status-red',
          )}
        >
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className={cn('text-[11px]', dark ? 'pl-1.5 text-white/60' : 'text-muted')}>
          {hint}
        </p>
      )}
    </div>
  );
}
