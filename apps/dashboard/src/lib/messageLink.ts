import type { MessageChannel } from '@/types/store';

interface MessageTo {
  email?: string;
  phone?: string;
  subject?: string;
}

/** The address that opens a written message in WhatsApp or the mail app. */
export function messageLink(channel: MessageChannel, message: string, to: MessageTo = {}): string {
  if (channel === 'whatsapp') {
    const number = (to.phone ?? '').replace(/\D/g, '');
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  }
  const query = [
    to.subject && `subject=${encodeURIComponent(to.subject)}`,
    `body=${encodeURIComponent(message)}`,
  ].filter(Boolean);
  return `mailto:${encodeURIComponent(to.email ?? '').replace('%40', '@')}?${query.join('&')}`;
}

/**
 * Opens a written message in WhatsApp (a new tab) or the mail app, ready to send by hand. WhatsApp
 * and email sending are not connected yet, so this is how a message leaves the dashboard today.
 */
export function openMessage(channel: MessageChannel, message: string, to: MessageTo = {}): void {
  const link = messageLink(channel, message, to);
  if (channel === 'whatsapp') window.open(link, '_blank', 'noopener');
  else window.location.assign(link);
}
