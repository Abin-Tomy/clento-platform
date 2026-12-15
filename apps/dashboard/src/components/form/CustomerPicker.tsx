'use client';

import { useMemo, useState } from 'react';
import { useSession } from '@/components/session/SessionProvider';
import { Field } from '@/components/ui/Field';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { formatNumber } from '@/lib/format';
import type { CustomerChoice } from '@/types/customer';

/** The stored customers and the ones added in this session (Add customer), A to Z. */
export function useCustomerChoices(base: CustomerChoice[]): CustomerChoice[] {
  const { changes } = useSession();
  return useMemo(
    () =>
      [
        ...base,
        ...changes.customers.map((c) => ({
          id: c.id,
          name: c.name,
          area: c.area,
          address: c.address ?? null,
          sites: [
            {
              id: c.site.id,
              label: c.site.label,
              address: c.site.address,
              service: c.site.service,
              staff: c.site.staff,
            },
          ],
        })),
      ].sort((a, b) => a.name.localeCompare(b.name)),
    [base, changes.customers],
  );
}

/**
 * Customer field with a search box: typing narrows the list to names and localities that match,
 * then the list is picked from by mouse or keyboard (arrows, typeahead, Enter).
 */
export function CustomerPicker({
  customers,
  value,
  onChange,
  error,
}: {
  customers: CustomerChoice[];
  value: string;
  onChange: (id: string) => void;
  error?: string;
}) {
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const matching = needle
    ? customers.filter((c) => `${c.name} ${c.area}`.toLowerCase().includes(needle))
    : customers;
  // The chosen customer stays in the list while a search hides it, so the field still shows it.
  const chosen = customers.find((c) => c.id === value);
  const options = chosen && !matching.includes(chosen) ? [chosen, ...matching] : matching;

  return (
    <Field
      spacing="none"
      label="Customer"
      hint={
        needle
          ? `${formatNumber(matching.length)} ${matching.length === 1 ? 'match' : 'matches'}`
          : undefined
      }
      error={error}
    >
      {(p) => (
        <div className="grid gap-1.5">
          <SearchInput
            tone="card"
            aria-label="Search customers"
            placeholder="Search by name or locality"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Select
            {...p}
            tone="card"
            value={value}
            placeholder={matching.length === 0 ? 'No customer matches' : 'Choose a customer'}
            onChange={(e) => onChange(e.target.value)}
            options={options.map((c) => ({ value: c.id, label: `${c.name} · ${c.area}` }))}
          />
        </div>
      )}
    </Field>
  );
}
