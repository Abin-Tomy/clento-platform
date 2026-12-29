'use client';

import { useEffect } from 'react';
import { ArrowClockwise, House, WarningCircle } from '@phosphor-icons/react/ssr';
import { ThemeSync } from '@/components/theme/ThemeSync';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { plusJakartaSans } from './fonts';
import './globals.css';

/*
 * The root layout itself failed, so there is no shell: this renders its own document with the
 * same font, tokens and page glow, and one card with a way to recover.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // TODO(api): report to error monitoring once it exists.
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className={`${plusJakartaSans.variable} h-full antialiased`}>
      <body className="page-glow grid min-h-full place-items-center p-6 font-sans text-ink">
        <ThemeSync />
        <title>Something went wrong · Clento Admin</title>
        <main className="w-full max-w-[480px]">
          <Card as="section" aria-label="Error">
            <EmptyState
              as="h2"
              icon={WarningCircle}
              title="Something went wrong"
              description="The dashboard could not load. Try again, or go back to Overview."
              action={
                <div className="flex flex-wrap justify-center gap-[9px]">
                  <Button icon={ArrowClockwise} onClick={() => retry()}>
                    Try again
                  </Button>
                  <Button variant="secondary" href="/overview" icon={House}>
                    Back to Overview
                  </Button>
                </div>
              }
            />
          </Card>
        </main>
      </body>
    </html>
  );
}
