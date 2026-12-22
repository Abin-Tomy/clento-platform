import type { Metadata } from 'next';
import { ContractForm } from '@/components/contracts/ContractForm';
import { getPageMeta } from '@/config/pages';
import { getContracts } from '@/lib/data/contracts';
import { getCustomerChoices } from '@/lib/data/customers';

const meta = getPageMeta('/contracts/new');

export const metadata: Metadata = { title: meta.title };

/** New contract. Static; saving keeps the contract for the session only. */
export default async function NewContractPage() {
  const [customers, contracts] = await Promise.all([getCustomerChoices(), getContracts()]);
  return <ContractForm meta={meta} customers={customers} contracts={contracts} />;
}
