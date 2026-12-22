import { useId, type ReactNode } from 'react';

/**
 * A set of checkboxes with one label and one error, for forms. The caller gives each checkbox
 * the props it is handed, so the error is read with every one of them.
 */
export function ChoiceGroup({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: (control: { 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode;
}) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-xs font-semibold">{label}</legend>
      {children({ 'aria-describedby': errorId, 'aria-invalid': error ? true : undefined })}
      {error && (
        <p id={errorId} className="reveal mt-1.5 text-[11px] text-status-red">
          {error}
        </p>
      )}
      {hint && <p className="mt-1.5 text-[11px] text-muted">{hint}</p>}
    </fieldset>
  );
}
