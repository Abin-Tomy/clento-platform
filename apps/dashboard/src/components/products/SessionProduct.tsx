'use client';

import type { ReactNode } from 'react';
import { useSession } from '@/components/session/SessionProvider';
import type { ProductFormOptions } from '@/types/product';
import { ProductForm } from './ProductForm';

/** The page of a product added in this session, or not found (after a reload it is gone). */
export function SessionProduct({
  id,
  options,
  illustration,
  notFound,
}: {
  id: string;
  options: ProductFormOptions;
  illustration: ReactNode;
  notFound: ReactNode;
}) {
  const product = useSession().changes.products[id];
  return product ? (
    <ProductForm product={product} options={options} illustration={illustration} />
  ) : (
    notFound
  );
}
