import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Plus } from '@phosphor-icons/react/ssr';
import { CustomerList } from '@/components/customers/CustomerList';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { getCustomersData } from '@/lib/data/customers';

const meta = getPageMeta('/customers');

export const metadata: Metadata = { title: meta.title };

/*
 * Customers (14). Static: the list reads ?type=, ?q=, ?page= and ?c= in the browser and merges
 * the customers added in this session (Add customer).
 */
export default async function CustomersPage() {
  const { customers, sinceToday } = await getCustomersData();
  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          actions={
            <Button href="/customers/new">
              <Plus size={16} weight="bold" aria-hidden />
              Add customer
            </Button>
          }
        />
      }
    >
      {/* 14 at 1440, rail closed: 826px list and 449px panel, 23px apart, from y 140. */}
      <div className="@container mt-[3px] flex min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] gap-[23px] @max-[960px]:shrink-0 @max-[960px]:pb-[18px] @min-[960px]:grid-cols-[minmax(0,826fr)_minmax(0,449fr)] @min-[960px]:grid-rows-[minmax(0,1fr)] phone:gap-3.5">
          <Suspense
            fallback={
              <Card fill as="section" aria-label="Customers">
                <p className="text-[13px] text-muted">Loading customers…</p>
              </Card>
            }
          >
            <CustomerList
              customers={customers}
              sinceToday={sinceToday}
              noDataIllustration={<Illustration name="empty" height={96} />}
            />
          </Suspense>
        </div>
      </div>
    </PageFrame>
  );
}
