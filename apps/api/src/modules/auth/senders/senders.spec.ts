import type { Transporter } from 'nodemailer';
import { describe, expect, it, vi } from 'vitest';
import type { SmtpConfig } from '../../../common/config/config.js';
import { SmtpEmailSender, maskEmail } from './senders.js';

const smtp: SmtpConfig = {
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  user: 'clento.test@gmail.com',
  password: 'abcdefghijklmnop',
  from: 'Clento <clento.test@gmail.com>',
};

function fakeTransport(result: Promise<unknown> = Promise.resolve({})) {
  const sendMail = vi.fn(() => result);
  return { transport: { sendMail } as unknown as Transporter, sendMail };
}

describe('SmtpEmailSender', () => {
  it('sends a plain-text email from EMAIL_FROM', async () => {
    const { transport, sendMail } = fakeTransport();
    await new SmtpEmailSender(smtp, transport).send({
      to: 'priya@example.com',
      subject: 'You are invited to the Clento dashboard',
      text: 'Accept the invite: http://localhost:3000/accept-invite?token=t',
    });
    expect(sendMail).toHaveBeenCalledWith({
      from: 'Clento <clento.test@gmail.com>',
      to: 'priya@example.com',
      subject: 'You are invited to the Clento dashboard',
      text: 'Accept the invite: http://localhost:3000/accept-invite?token=t',
    });
  });

  it('throws when the server refuses, so the caller can log it', async () => {
    const { transport } = fakeTransport(
      Promise.reject(new Error('535 Username and Password not accepted')),
    );
    await expect(
      new SmtpEmailSender(smtp, transport).send({ to: 'a@b.co', subject: 's', text: 't' }),
    ).rejects.toThrow('535');
  });
});

describe('maskEmail', () => {
  it('keeps the first letter and the domain', () => {
    expect(maskEmail('priya@gmail.com')).toBe('p***@gmail.com');
    expect(maskEmail('not-an-email')).toBe('***');
  });
});
