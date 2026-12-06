import type { ReactNode } from 'react';
import { FunnelSimple, MagnifyingGlass } from '@phosphor-icons/react/ssr';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

/** A Button target: a URL (server lists) or a handler (client lists). */
export type EmptyAction = { href: string } | { onClick: () => void };

export interface ListEmptyStateProps {
  /** Plural, lower case: "products". */
  noun: string;
  /** The search text as typed ("" when there is none). */
  query: string;
  /** Clears the search only, keeping tab and filters. */
  clearSearch?: EmptyAction;
  /** Filters or a tab other than the first are narrowing the list. */
  filtered: boolean;
  clearFilters?: EmptyAction;
  /** At least one record exists before any search, tab or filter. */
  hasData: boolean;
  /** The no data at all case (19: "No products yet"). */
  noData: { description: string; illustration?: ReactNode; action?: ReactNode };
}

function ActionButton({
  target,
  variant,
  children,
}: {
  target: EmptyAction;
  variant: 'primary' | 'secondary';
  children: string;
}) {
  return 'href' in target ? (
    <Button href={target.href} size="sm" variant={variant}>
      {children}
    </Button>
  ) : (
    <Button onClick={target.onClick} size="sm" variant={variant}>
      {children}
    </Button>
  );
}

/**
 * The empty states every list shares, so no list ever shows a bare empty table:
 *   no data       illustration, "No products yet", one line, an optional create action
 *   no results    search icon, "No results for "x"", Clear search
 *   empty filter  funnel icon, "No products here", Clear filters when something is set
 */
export function ListEmptyState({
  noun,
  query,
  clearSearch,
  filtered,
  clearFilters,
  hasData,
  noData,
}: ListEmptyStateProps) {
  if (!hasData) {
    return (
      <EmptyState
        as="h3"
        title={`No ${noun} yet`}
        description={noData.description}
        illustration={noData.illustration}
        action={noData.action}
      />
    );
  }
  const q = query.trim();
  if (q) {
    return (
      <EmptyState
        as="h3"
        icon={MagnifyingGlass}
        title={`No results for "${q}"`}
        description={`No ${noun} match this search${filtered ? ' with these filters' : ''}. Check the spelling or try another word.`}
        action={
          clearSearch && (
            <ActionButton target={clearSearch} variant="primary">
              Clear search
            </ActionButton>
          )
        }
      />
    );
  }
  return (
    <EmptyState
      as="h3"
      icon={FunnelSimple}
      title={`No ${noun} here`}
      description={`Nothing in this view for the filters chosen.`}
      action={
        filtered && clearFilters ? (
          <ActionButton target={clearFilters} variant="secondary">
            Clear filters
          </ActionButton>
        ) : undefined
      }
    />
  );
}
