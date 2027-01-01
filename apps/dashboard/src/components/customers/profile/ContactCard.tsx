'use client';

import type { ReactNode } from 'react';
import { EnvelopeSimple, MapPin, Phone, UserCircle } from '@phosphor-icons/react/ssr';
import { ContactLines, Facts } from '@/components/detail/parts';
import { FormSection } from '@/components/form/FormSection';
import { formatDate } from '@/lib/format';
import { useCustomerParts } from '../useCustomerParts';
import type { LiveCustomer } from './useCustomerPage';

/** Who to speak to. The phone number is for the people who call, the GSTIN for sales. */
export function ContactCard({ live, action }: { live: LiveCustomer; action?: ReactNode }) {
  const { profile } = live;
  const { sales, calls } = useCustomerParts();
  return (
    <FormSection title="Contact" action={action}>
      <ContactLines
        items={[
          {
            icon: UserCircle,
            label: 'Contact person',
            value: [profile.contactName, profile.contactRole.toLowerCase()]
              .filter(Boolean)
              .join(', '),
          },
          ...(calls
            ? [
                {
                  icon: Phone,
                  label: 'Phone',
                  value: live.phone,
                  href: `tel:${(live.phone ?? '').replace(/\s/g, '')}`,
                },
              ]
            : []),
          ...(sales || calls
            ? [
                {
                  icon: EnvelopeSimple,
                  label: 'Email',
                  value: live.email,
                  href: `mailto:${live.email ?? ''}`,
                },
              ]
            : []),
          { icon: MapPin, label: 'Billing address', value: live.address },
        ]}
      />
      {sales && (
        <Facts
          className="mt-3"
          items={[
            { label: 'GSTIN', value: profile.gstin },
            { label: 'Signed up', value: formatDate(live.joinedOn) },
          ]}
        />
      )}
    </FormSection>
  );
}
