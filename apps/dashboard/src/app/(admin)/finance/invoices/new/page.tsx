import type { Metadata } from 'next';
import { InvoiceForm } from '@/components/finance/InvoiceForm';
import { getPageMeta } from '@/config/pages';
import { getCustomerChoices } from '@/lib/data/customers';
import { getInvoicesData } from '@/lib/data/finance';

const meta = getPageMeta('/finance/invoices/new');

export const metadata: Metadata = { title: meta.title };

/** Create invoice. Static; saving keeps a draft for the session only. */
export default async function NewInvoicePage() {
  const [customers, { termsDays }] = await Promise.all([getCustomerChoices(), getInvoicesData()]);
  return <InvoiceForm meta={meta} customers={customers} termsDays={termsDays} />;
}
