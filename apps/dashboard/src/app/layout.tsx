import type { Metadata, Viewport } from 'next';
import { InlineScript } from '@/components/session/InlineScript';
import { ThemeSync } from '@/components/theme/ThemeSync';
import { THEME_SCRIPT } from '@/lib/theme';
import { plusJakartaSans } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Clento Admin', template: '%s · Clento Admin' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // The page reaches under a phone's notch and home bar; bars at the edges pad for them.
  viewportFit: 'cover',
  // The keyboard shrinks the page, so a bar at the bottom sits above it.
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // The script sets data-theme on <html> before React starts, hence suppressHydrationWarning.
    <html
      lang="en"
      className={`${plusJakartaSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body className="min-h-full font-sans">
        <ThemeSync />
        {children}
      </body>
    </html>
  );
}
