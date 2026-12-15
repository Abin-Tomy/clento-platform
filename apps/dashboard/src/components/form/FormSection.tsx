import { useId, type ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';

export interface FormSectionProps {
  /** Card heading. Without it the section is named by its first field's label instead. */
  title?: ReactNode;
  description?: string;
  /** Right of the heading: a link-style button or a chip. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * One card of a form (10-product-edit): optional heading row, then the fields, laid out by the
 * caller. Large card surface and padding; the heading is 17px bold, 14px above the first label
 * (or 4px above its description, which then keeps 14px to the first label).
 */
export function FormSection({ title, description, action, children, className }: FormSectionProps) {
  const headingId = useId();
  return (
    <Card
      as="section"
      aria-labelledby={title ? headingId : undefined}
      className={cn('min-w-0', className)}
    >
      {(title || action) && (
        <div
          className={cn(
            'flex items-center justify-between gap-4',
            description ? 'mb-1' : 'mb-[14px]',
          )}
        >
          {title && (
            <h2 id={headingId} className="text-[17px] leading-[22px] font-bold tracking-[-0.01em]">
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      {description && <p className="mb-[14px] text-[11px] leading-4 text-muted">{description}</p>}
      {children}
    </Card>
  );
}
