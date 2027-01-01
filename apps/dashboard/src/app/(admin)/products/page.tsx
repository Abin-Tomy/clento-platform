import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ProductsFromUrl, ProductsView } from '@/components/products/ProductsView';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { getProductsData } from '@/lib/data/products';
import { getVendorsData } from '@/lib/data/vendors';

const meta = getPageMeta('/products');

export const metadata: Metadata = { title: meta.title };

/*
 * Products (09). Static: the list reads ?status=, ?category=, ?vendor=, ?q=, ?sort= and ?page=
 * in the browser and applies the products saved and the stock changed in this session. The
 * static HTML is the default list (the Suspense fallback) until the URL is read.
 */
export default async function ProductsPage() {
  const props = {
    meta,
    products: await getProductsData(),
    vendors: await getVendorsData(),
    noDataIllustration: <Illustration name="empty" height={96} />,
  };
  return (
    <Suspense fallback={<ProductsView {...props} search="" />}>
      <ProductsFromUrl {...props} />
    </Suspense>
  );
}
