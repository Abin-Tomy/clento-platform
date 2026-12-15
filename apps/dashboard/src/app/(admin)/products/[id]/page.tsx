import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductForm } from '@/components/products/ProductForm';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { getProduct, getProductFormOptions, getProductIds } from '@/lib/data/products';
import { formatDate, formatTime } from '@/lib/format';

/** Every mock product is prerendered; an unknown id renders the not-found page. */
export async function generateStaticParams() {
  return (await getProductIds()).map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<'/products/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);
  return { title: product ? product.name : 'Product not found' };
}

/** Product edit: the product form, prefilled (10-product-edit). */
export default async function ProductPage({ params }: PageProps<'/products/[id]'>) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();
  const options = await getProductFormOptions();

  const base = getPageMeta('/products/[id]', { name: product.name });
  // 10-product-edit: "Edit product · last saved 4 Dec, 9:42 am".
  const subtitle = product.updatedAt
    ? `${base.subtitle} · last saved ${formatDate(product.updatedAt.slice(0, 10), 'day')}, ${formatTime(product.updatedAt.slice(11, 16))}`
    : base.subtitle;

  return (
    <ProductForm
      // A new id is a new form: no state carries over between products.
      key={product.id}
      product={product}
      options={options}
      meta={{ ...base, subtitle }}
      illustration={<Illustration name="image-upload" height={52} />}
    />
  );
}
