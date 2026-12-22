import type { Metadata, Viewport } from 'next';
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
    <html lang="en" className={`${plusJakartaSans.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
