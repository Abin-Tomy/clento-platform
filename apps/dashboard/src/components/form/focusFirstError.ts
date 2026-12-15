/**
 * After a failed save, moves focus to the first field marked invalid in the form, so a keyboard
 * user lands on what needs fixing. Runs after React has rendered the error states.
 */
export function focusFirstError(formId: string) {
  requestAnimationFrame(() => {
    const form = document.getElementById(formId);
    const field = form?.querySelector<HTMLElement>('[aria-invalid="true"]');
    field?.focus();
  });
}
