import { Plus_Jakarta_Sans } from 'next/font/google';

/** The one typeface (tokens.md), shared by the root layout and global-error. */
export const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});
