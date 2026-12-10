import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

export const metadata: Metadata = { title: 'Page not found' };

/*
 * Any URL no other route matches lands here, so the (admin) not-found page renders inside the
 * dashboard shell (the root not-found would render without it).
 */
export default function MissingPage() {
  notFound();
}
