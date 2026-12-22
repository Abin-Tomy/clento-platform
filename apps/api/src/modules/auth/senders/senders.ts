import { Inject, Injectable, Logger } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { APP_CONFIG } from '../../../common/config/config.module.js';
import type { AppConfig, SmtpConfig } from '../../../common/config/config.js';
import { maskPhone } from '../crypto/phone.js';

/*
 * How sign-in codes and emails leave the API. Behind interfaces so the real providers can wait:
 * SMS on the DLT registration in the client's name, email on Amazon SES (route list, questions
 * 7 and 8). The fake senders write the code or the link to the log, and only when
 * APP_ENV=local; in tests they keep what was sent for the test to read. EMAIL_SENDER=smtp sends
 * real email through any SMTP server: Gmail with an app password now, SES's SMTP endpoint later.
 *
 * Emails leave from the worker, through the outbox (invite-email.handler.ts,
 * reset-email.handler.ts), so a slow provider never holds up a request. SMS codes are still sent
 * in the request.
 */

export abstract class SmsSender {
  abstract sendOtp(phone: string, code: string): Promise<void>;
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export abstract class EmailSender {
  abstract send(message: EmailMessage): Promise<void>;
}

@Injectable()
export class FakeSmsSender extends SmsSender {
  private readonly logger = new Logger('FakeSmsSender');
  /** What was sent, newest last. Tests read it; nothing else should. */
  readonly sent: { phone: string; code: string }[] = [];

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    super();
  }

  sendOtp(phone: string, code: string): Promise<void> {
    if (this.config.appEnv === 'test') {
      this.sent.push({ phone, code });
    } else if (this.config.appEnv === 'local') {
      this.logger.log(`Sign-in code for ${maskPhone(phone)}: ${code} (fake SMS, local only)`);
    } else {
      this.logger.warn(`Fake SMS sender: no code sent to ${maskPhone(phone)}`);
    }
    return Promise.resolve();
  }
}

@Injectable()
export class FakeEmailSender extends EmailSender {
  private readonly logger = new Logger('FakeEmailSender');
  readonly sent: EmailMessage[] = [];

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    super();
  }

  send(message: EmailMessage): Promise<void> {
    if (this.config.appEnv === 'test') {
      this.sent.push(message);
    } else if (this.config.appEnv === 'local') {
      this.logger.log(
        `Email to ${message.to}: ${message.subject}\n${message.text}\n(fake email, local only)`,
      );
    } else {
      this.logger.warn(`Fake email sender: nothing sent ("${message.subject}")`);
    }
    return Promise.resolve();
  }
}

/** Masks an address for logs: `priya@gmail.com` -> `p***@gmail.com`. */
export function maskEmail(address: string): string {
  const at = address.lastIndexOf('@');
  return at < 1 ? '***' : `${address[0]}***${address.slice(at)}`;
}

/**
 * Real email through an SMTP server (EMAIL_SENDER=smtp, settings SMTP_* and EMAIL_FROM). Plain
 * text only. A failure throws, and the outbox tries again.
 */
@Injectable()
export class SmtpEmailSender extends EmailSender {
  private readonly logger = new Logger('SmtpEmailSender');
  private readonly transport: Transporter;

  constructor(
    private readonly smtp: SmtpConfig,
    transport?: Transporter,
  ) {
    super();
    this.transport =
      transport ??
      nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        // Port 587: refuse to send the password unless the server upgrades to TLS.
        requireTLS: !smtp.secure,
        auth: { user: smtp.user, pass: smtp.password },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
      });
  }

  async send(message: EmailMessage): Promise<void> {
    await this.transport.sendMail({
      from: this.smtp.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
    // The address is masked: logs are kept longer than email needs to be.
    this.logger.log(`Email sent to ${maskEmail(message.to)}: ${message.subject}`);
  }
}
