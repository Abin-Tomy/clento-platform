'use client';

import type { ReactNode } from 'react';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import type { PageMeta } from '@/config/pages';

/**
 * A page that is one form: the page header with Cancel and the save button, and the form below
 * it. The save button sits outside the form, so it points at it by id.
 */
export function FormPage({
  meta,
  formId,
  cancelHref,
  cancelLabel = 'Cancel',
  submitLabel,
  onSubmit,
  children,
}: {
  meta: PageMeta;
  formId: string;
  cancelHref: string;
  cancelLabel?: string;
  submitLabel: string;
  onSubmit: () => void;
  children: ReactNode;
}) {
  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          phoneActions="bar"
          actions={
            <>
              <Button variant="secondary" href={cancelHref}>
                {cancelLabel}
              </Button>
              <Button type="submit" form={formId}>
                {submitLabel}
              </Button>
            </>
          }
        />
      }
    >
      <form
        id={formId}
        noValidate
        aria-label={meta.title}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        className="@container mt-[3px]"
      >
        {children}
      </form>
    </PageFrame>
  );
}
