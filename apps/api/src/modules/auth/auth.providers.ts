import type { Provider } from '@nestjs/common';
import { APP_CONFIG } from '../../common/config/config.module.js';
import type { AppConfig } from '../../common/config/config.js';
import { Clock, SystemClock } from './clock.js';
import { TokenHasher } from './crypto/tokens.js';
import { EmailLinks } from './email-links.js';
import { AuthStore } from './store/auth.repo.js';
import { PrismaAuthStore } from './store/prisma-auth.repo.js';

/** What both sides of the module need: AuthModule (API) and AuthWorkerModule. */
export const AUTH_SHARED_PROVIDERS: Provider[] = [
  { provide: Clock, useClass: SystemClock },
  { provide: AuthStore, useClass: PrismaAuthStore },
  {
    provide: TokenHasher,
    inject: [APP_CONFIG],
    useFactory: (config: AppConfig) => new TokenHasher(config.auth.tokenHashKey),
  },
  EmailLinks,
];
