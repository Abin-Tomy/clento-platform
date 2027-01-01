import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CustomerProfileView } from '@/components/customers/profile/CustomerProfileView';
import { NotFoundView } from '@/components/layout/NotFoundView';
import { CustomerDetailLoading } from '@/components/skeletons/pages';
import { Illustration } from '@/components/ui/Illustration';
import { getCustomerIds, getCustomerPage, getSuggestProducts } from '@/lib/data/customers';

/** Every stored customer is prerendered; one added in this session is looked up in the browser. */
export async function generateStaticParams() {
  return (await getCustomerIds()).map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: PageProps<'/customers/[id]'>): Promise<Metadata> {
  const data = await getCustomerPage((await params).id);
  return { title: data?.customer.name ?? 'Customer' };
}

export default async function CustomerPage({ params }: PageProps<'/customers/[id]'>) {
  const { id } = await params;
  const [data, products] = await Promise.all([getCustomerPage(id), getSuggestProducts()]);
  return (
    <Suspense fallback={<CustomerDetailLoading />}>
      <CustomerProfileView
        key={id}
        id={id}
        data={data}
        products={products}
        notFound={<NotFoundView illustration={<Illustration name="empty" height={120} />} />}
      />
    </Suspense>
  );
}
