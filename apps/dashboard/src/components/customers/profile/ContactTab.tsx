'use client';

import { Phone } from '@phosphor-icons/react/ssr';
import { Facts } from '@/components/detail/parts';
import { FormSection } from '@/components/form/FormSection';
import { Button } from '@/components/ui/Button';
import { ContactCard } from './ContactCard';
import type { LiveCustomer } from './useCustomerPage';

/** The first section for someone whose role is only the calls: who to call, and where they are. */
export function ContactTab({ live }: { live: LiveCustomer }) {
  const { customer: c, phone, profile } = live;
  const open = live.tickets.filter((t) => t.status !== 'resolved').length;
  return (
    <div className="@container">
      <div className="grid items-start gap-[23px] @min-[760px]:grid-cols-2 phone:gap-3.5">
        <ContactCard
          live={live}
          action={
            phone ? (
              <Button
                size="sm"
                icon={Phone}
                href={`tel:${phone.replace(/\s/g, '')}`}
                aria-label={`Call ${profile.contactName}`}
              >
                Call
              </Button>
            ) : undefined
          }
        />
        <FormSection title="About them">
          <Facts
            className="-mt-2"
            items={[
              { label: 'Area', value: c.area },
              { label: 'Customer since', value: c.since },
              {
                label: 'Sites',
                value: c.sites.map((s) => s.label).join(', '),
              },
              { label: 'Open complaints', value: String(open) },
            ]}
          />
        </FormSection>
      </div>
    </div>
  );
}
