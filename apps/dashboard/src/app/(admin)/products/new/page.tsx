import type { Metadata } from 'next';
import { ProductForm } from '@/components/products/ProductForm';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { getProductFormOptions } from '@/lib/data/products';

const meta = getPageMeta('/products/new');

export const metadata: Metadata = { title: meta.title };

/** Add product: the product form, empty (10-product-edit). */
export default async function NewProductPage() {
  const options = await getProductFormOptions();
  return (
    <ProductForm
      product={null}
      options={options}
      meta={meta}
      illustration={<Illustration name="image-upload" height={52} />}
    />
  );
}
