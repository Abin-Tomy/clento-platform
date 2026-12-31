import { ChatCircleText, EnvelopeSimple, WhatsappLogo } from '@phosphor-icons/react/ssr';
import { formatAt } from '@/components/detail/parts';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { CHANNEL_LABELS } from '@/lib/data/storeRules';
import { messageLink } from '@/lib/messageLink';
import type { StoreContact, StoreIntimation } from '@/types/store';

/** The intimations sent from one store, newest first, each with its text. */
export function MessagesSent({
  sent,
  contacts,
}: {
  sent: StoreIntimation[];
  contacts: StoreContact[];
}) {
  if (sent.length === 0)
    return (
      <Card className="mt-3">
        <EmptyState
          icon={ChatCircleText}
          title="No messages yet"
          description="An intimation sent from this store shows here with who sent it and when."
        />
      </Card>
    );
  return (
    <Card fill as="section" aria-label="Messages sent" className="mt-3 min-w-0">
      <CardBody>
        <ul>
          {sent.map((m) => {
            const Icon = m.channel === 'whatsapp' ? WhatsappLogo : EnvelopeSimple;
            return (
              <li
                key={m.id}
                className="flex items-start gap-3.5 border-b border-line-soft py-4 first:pt-0 last:border-b-0 last:pb-0 phone:flex-wrap"
              >
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-frost text-link"
                >
                  <Icon size={20} weight="duotone" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold">
                    {CHANNEL_LABELS[m.channel]} to {m.sentTo}
                  </p>
                  <p className="text-[11px] text-muted">
                    {m.id} · {formatAt(m.at)} · by {m.sentBy}
                  </p>
                  <p className="mt-2 text-[13px] leading-[19px] whitespace-pre-line">{m.message}</p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  href={messageLink(m.channel, m.message, {
                    email: contacts.find((c) => c.name === m.sentTo)?.email,
                    subject: 'Restock request',
                  })}
                  target={m.channel === 'whatsapp' ? '_blank' : undefined}
                  rel="noopener"
                  className="phone:ml-[54px]"
                >
                  Open in {CHANNEL_LABELS[m.channel]}
                </Button>
              </li>
            );
          })}
        </ul>
      </CardBody>
    </Card>
  );
}
