'use client';

import type { ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Phone } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionTabs } from '@/components/list/SectionTabs';
import { useCanOpen } from '@/components/session/PageLink';
import { useStockRequests } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { getPageMeta } from '@/config/pages';
import { inTaskTab } from '@/lib/data/customerAppRules';
import { INDUSTRY_LABELS } from '@/lib/data/industryRules';
import { parseEnum } from '@/lib/list';
import type { CustomerPageData, SuggestProduct } from '@/types/customerApp';
import { useCustomerParts, type CustomerParts } from '../useCustomerParts';
import { ComplaintsTab } from './ComplaintsTab';
import { ContactTab } from './ContactTab';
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
type Section = (typeof SECTIONS)[number];

/** Which sections each part of the role opens. Everyone has the first. */
const OPENS: Record<Section, (parts: CustomerParts) => boolean> = {
  details: () => true,
  suggestions: (p) => p.sales,
  property: (p) => p.work,
  tasks: (p) => p.work,
  team: (p) => p.work,
  materials: (p) => p.sales || p.work,
  complaints: (p) => p.calls,
  reports: (p) => p.work,
};

/**
 * One customer: what they said about their business at sign-up, what to offer them, and what they
 * run in the customer app (property, cleaning tasks, team, materials, complaints, reports).
 * ?tab= picks the section. Customers added in this session are found here too.
 * Sections, buttons and links follow the role (useCustomerParts): sales, calls and cleaning work
 * each see only their own, also when a link names another section.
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
  const parts = useCustomerParts();
  const canOpen = useCanOpen();
  const requests = useStockRequests();
  if (!live) return notFound;

  const { customer: c, profile, clock } = live;
  const sections = SECTIONS.filter((s) => OPENS[s](parts));
  const section = parseEnum(params.get('tab') ?? undefined, sections) ?? 'details';
  const onlyCalls = parts.calls && !parts.sales && !parts.work;
  const asked = requests.filter((r) => r.sourceId === id && r.status === 'waiting').length;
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
              {parts.calls && live.phone && (
                <Button
                  variant="secondary"
                  icon={Phone}
                  href={`tel:${live.phone.replace(/\s/g, '')}`}
                  aria-label={`Call ${profile.contactName}`}
                >
                  Call
                </Button>
              )}
              {parts.sales && canOpen('/bookings/new') && (
                <Button href={`/bookings/new?customer=${c.id}`}>New booking</Button>
              )}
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
            { value: 'details' as Section, label: onlyCalls ? 'Contact' : 'Business details' },
            { value: 'suggestions' as Section, label: 'Suggestions' },
            { value: 'property' as Section, label: 'Property' },
            { value: 'tasks' as Section, label: 'Cleaning tasks', count: attention || undefined },
            { value: 'team' as Section, label: 'Team' },
            {
              value: 'materials' as Section,
              label: parts.sales ? 'Materials and requests' : 'Materials',
              count: (parts.sales && asked) || undefined,
            },
            {
              value: 'complaints' as Section,
              label: 'Complaints',
              count: live.tickets.filter((t) => t.status !== 'resolved').length || undefined,
            },
            { value: 'reports' as Section, label: 'Reports' },
          ].filter((i) => sections.includes(i.value))}
        />
      }
    >
      <div className="mt-3">
        {section === 'details' &&
          (onlyCalls ? <ContactTab live={live} /> : <DetailsTab live={live} products={products} />)}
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
