import type { Metadata } from 'next';
import { NotFoundView } from '@/components/layout/NotFoundView';
import { Illustration } from '@/components/ui/Illustration';
import { VendorDetailView } from '@/components/vendors/VendorDetailView';
import { getVendorIds, getVendorsData } from '@/lib/data/vendors';

/** Every stored vendor is prerendered; one added in this session is looked up in the browser. */
export async function generateStaticParams() {
  return (await getVendorIds()).map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<'/vendors/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const { vendors } = await getVendorsData();
  return { title: vendors.find((v) => v.id === id)?.name ?? 'Vendor' };
}

export default async function VendorPage({ params }: PageProps<'/vendors/[id]'>) {
  const { id } = await params;
  return (
    <VendorDetailView
      key={id}
      id={id}
      data={await getVendorsData()}
      notFound={<NotFoundView illustration={<Illustration name="empty" height={120} />} />}
    />
  );
}
