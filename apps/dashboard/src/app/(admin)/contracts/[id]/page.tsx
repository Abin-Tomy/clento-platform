import type { Metadata } from 'next';
import { ContractDetailView } from '@/components/contracts/ContractDetailView';
import { NotFoundView } from '@/components/layout/NotFoundView';
import { Illustration } from '@/components/ui/Illustration';
import { getContractPageData, getContracts } from '@/lib/data/contracts';

/** Every stored contract is prerendered; one made in this session is looked up in the browser. */
export async function generateStaticParams() {
  return (await getContracts()).map(({ id }) => ({ id }));
}

export async function generateMetadata({
  params,
}: PageProps<'/contracts/[id]'>): Promise<Metadata> {
  return { title: `Contract ${(await params).id}` };
}

export default async function ContractPage({ params }: PageProps<'/contracts/[id]'>) {
  const { id } = await params;
  return (
    <ContractDetailView
      key={id}
      id={id}
      data={await getContractPageData()}
      notFound={<NotFoundView illustration={<Illustration name="empty" height={120} />} />}
    />
  );
}
