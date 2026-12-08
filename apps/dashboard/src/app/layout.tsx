import type { Metadata } from 'next';
import { plusJakartaSans } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Clento Admin', template: '%s · Clento Admin' },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
