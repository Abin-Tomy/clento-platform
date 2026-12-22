import type { Metadata } from 'next';
import { NotFoundView } from '@/components/layout/NotFoundView';
import { ProductForm } from '@/components/products/ProductForm';
import { SessionProduct } from '@/components/products/SessionProduct';
import { Illustration } from '@/components/ui/Illustration';
import { getProduct, getProductFormOptions, getProductIds } from '@/lib/data/products';

/** Every mock product is prerendered. */
export async function generateStaticParams() {
  return (await getProductIds()).map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<'/products/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);
  return { title: product ? product.name : 'Product' };
}

/**
 * Product edit: the product form, prefilled (10-product-edit). A product added in this session
 * lives in the browser only, so an unknown id is looked up there before the not-found view.
 */
export default async function ProductPage({ params }: PageProps<'/products/[id]'>) {
  const { id } = await params;
  const [product, options] = await Promise.all([getProduct(id), getProductFormOptions()]);
  const illustration = <Illustration name="image-upload" height={52} />;
  return product ? (
    // A new id is a new form: no state carries over between products.
    <ProductForm key={id} product={product} options={options} illustration={illustration} />
  ) : (
    <SessionProduct
      key={id}
      id={id}
      options={options}
      illustration={illustration}
      notFound={<NotFoundView illustration={<Illustration name="empty" height={120} />} />}
    />
  );
}
