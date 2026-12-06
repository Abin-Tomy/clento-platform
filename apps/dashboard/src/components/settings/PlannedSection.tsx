import { Card } from '@/components/ui/Card';

/** A Settings tab without a design yet: its title, what will live there, and a neutral note. */
export function PlannedSection({ title, description }: { title: string; description: string }) {
  return (
    <Card as="section" aria-labelledby="planned-title" className="min-w-0">
      <h2 id="planned-title" className="text-[15px] leading-tight font-bold">
        {title}
      </h2>
      <p className="mt-[3px] text-[13px] text-muted">{description}</p>
      <p className="mt-[18px] rounded-2xl bg-mist px-4 py-3 text-xs text-muted">
        This section is built in a later step.
      </p>
    </Card>
  );
}
