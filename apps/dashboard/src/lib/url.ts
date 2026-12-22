/**
 * Changes params of the current URL without a server request. push adds a history entry (a step
 * Back returns to); otherwise the entry is replaced. null removes a param. Next.js picks the
 * change up, so useSearchParams follows.
 */
export function setUrlParams(patch: Record<string, string | null>, push = false) {
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) params.delete(key);
    else params.set(key, value);
  }
  const search = params.toString();
  const url = `${window.location.pathname}${search ? `?${search}` : ''}`;
  if (push) window.history.pushState(null, '', url);
  else window.history.replaceState(null, '', url);
}
