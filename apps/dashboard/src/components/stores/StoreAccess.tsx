import { Storefront } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';

/** For a Store manager: no store assigned, or the link of somebody else's store. */
export function NoStore({ other = false }: { other?: boolean }) {
  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb="Stock / Stores"
          title="Stores"
          subtitle="Store managers see the store they run."
          spacing="tight"
        />
      }
    >
      <Card className="mt-[3px]">
        <EmptyState
          icon={Storefront}
          title={other ? 'This is not your store' : 'No store assigned yet'}
          description={
            other
              ? 'You can open the store you run. Ask the Super admin or a Main admin if this should be yours.'
              : 'Ask the Super admin or a Main admin to choose your store in Settings.'
          }
          action={
            other && (
              <Button href="/stores" size="sm">
                Go to my store
              </Button>
            )
          }
        />
      </Card>
    </PageFrame>
  );
}
