import type { Metadata } from 'next';
import { CustomerForm } from '@/components/customers/CustomerForm';
import { getPageMeta } from '@/config/pages';
import { getCustomerAreas, getCustomerChoices } from '@/lib/data/customers';

const meta = getPageMeta('/customers/new');

export const metadata: Metadata = { title: meta.title };

/** Add customer (step 20). Static; saving keeps the customer for the session only. */
export default async function AddCustomerPage() {
  const [areas, customers] = await Promise.all([getCustomerAreas(), getCustomerChoices()]);
  return <CustomerForm meta={meta} areas={areas} ids={customers.map((c) => c.id)} />;
}
