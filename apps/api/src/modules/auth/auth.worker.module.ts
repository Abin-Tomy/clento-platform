import { Module } from '@nestjs/common';
import { APP_CONFIG } from '../../common/config/config.module.js';
import type { AppConfig } from '../../common/config/config.js';
import { AUTH_SHARED_PROVIDERS } from './auth.providers.js';
import { InviteEmailHandler } from './invite-email.handler.js';
import { ResetEmailHandler } from './reset-email.handler.js';
import { EmailSender, FakeEmailSender, SmtpEmailSender } from './senders/senders.js';

/** Login and roles, worker side: sends the invite and password-reset emails. */
@Module({
  providers: [
    ...AUTH_SHARED_PROVIDERS,
    // `fake`, or `smtp` (Gmail now, SES's SMTP endpoint later), from config.auth.emailSender.
    {
      provide: EmailSender,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) =>
        config.auth.smtp ? new SmtpEmailSender(config.auth.smtp) : new FakeEmailSender(config),
    },
    InviteEmailHandler,
    ResetEmailHandler,
  ],
})
export class AuthWorkerModule {}
