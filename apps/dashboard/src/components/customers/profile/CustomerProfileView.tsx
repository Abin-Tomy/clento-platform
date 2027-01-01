'use client';

import type { ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Phone } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionTabs } from '@/components/list/SectionTabs';
import { Button } from '@/components/ui/Button';
import { getPageMeta } from '@/config/pages';
import { inTaskTab, isLow } from '@/lib/data/customerAppRules';
import { INDUSTRY_LABELS } from '@/lib/data/industryRules';
import { parseEnum } from '@/lib/list';
import type { CustomerPageData, SuggestProduct } from '@/types/customerApp';
import { ComplaintsTab } from './ComplaintsTab';
import { DetailsTab } from './DetailsTab';
import { MaterialsTab } from './MaterialsTab';
import { PropertyTab } from './PropertyTab';
import { ReportsTab } from './ReportsTab';
import { SuggestionsTab } from './SuggestionsTab';
import { TasksTab } from './TasksTab';
import { TeamTab } from './TeamTab';
import { useCustomerPage } from './useCustomerPage';

const SECTIONS = [
  'details',
  'suggestions',
  'property',
  'tasks',
  'team',
  'materials',
  'complaints',
  'reports',
] as const;

/**
 * One customer: what they said about their business at sign-up, what to offer them, and what they
 * run in the customer app (property, cleaning tasks, team, materials, complaints, reports).
 * ?tab= picks the section. Customers added in this session are found here too.
 */
export function CustomerProfileView({
  id,
  data,
  products,
  notFound,
}: {
  id: string;
  data: CustomerPageData | null;
  products: SuggestProduct[];
  notFound: ReactNode;
}) {
  const params = useSearchParams();
  const live = useCustomerPage(id, data);
  if (!live) return notFound;

  const { customer: c, profile, clock } = live;
  const section = parseEnum(params.get('tab') ?? undefined, SECTIONS) ?? 'details';
  const meta = getPageMeta('/customers/[id]', {
    name: c.name,
    industry: INDUSTRY_LABELS[profile.industry],
    area: c.area,
  });
  const attention = live.tasks.filter(
    (t) => inTaskTab(t, 'overdue', clock) || inTaskTab(t, 'to-check', clock),
  ).length;

  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          actions={
            <>
              {live.phone && (
                <Button
                  variant="secondary"
                  icon={Phone}
                  href={`tel:${live.phone.replace(/\s/g, '')}`}
                  aria-label={`Call ${profile.contactName}`}
                >
                  Call
                </Button>
              )}
              <Button href={`/bookings/new?customer=${c.id}`}>New booking</Button>
            </>
          }
        />
      }
      summary={
        <SectionTabs
          className="mt-[11px]"
          param="tab"
          aria-label="Customer sections"
          value={section}
          items={[
            { value: 'details', label: 'Business details' },
            { value: 'suggestions', label: 'Suggestions' },
            { value: 'property', label: 'Property' },
            { value: 'tasks', label: 'Cleaning tasks', count: attention || undefined },
            { value: 'team', label: 'Team' },
            {
              value: 'materials',
              label: 'Materials',
              count: live.materials.filter(isLow).length || undefined,
            },
            {
              value: 'complaints',
              label: 'Complaints',
              count: live.tickets.filter((t) => t.status !== 'resolved').length || undefined,
            },
            { value: 'reports', label: 'Reports' },
          ]}
        />
      }
    >
      <div className="mt-3">
        {section === 'details' && <DetailsTab live={live} products={products} />}
        {section === 'suggestions' && <SuggestionsTab live={live} products={products} />}
        {section === 'property' && <PropertyTab live={live} />}
        {section === 'tasks' && <TasksTab live={live} />}
        {section === 'team' && <TeamTab live={live} />}
        {section === 'materials' && <MaterialsTab live={live} />}
        {section === 'complaints' && <ComplaintsTab live={live} />}
        {section === 'reports' && <ReportsTab live={live} />}
      </div>
    </PageFrame>
  );
}
