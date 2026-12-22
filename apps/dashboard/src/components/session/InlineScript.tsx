'use client';

/**
 * A script that runs while the browser reads the server's HTML, before the page paints. After a
 * move inside the app (signing in, for example) React builds the tag in the browser, where a
 * script never runs and React logs an error, so there it is plain text instead
 * (node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md).
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
