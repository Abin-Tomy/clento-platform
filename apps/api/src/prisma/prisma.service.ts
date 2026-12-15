import { Inject, Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { APP_CONFIG } from '../common/config/config.module.js';
import type { AppConfig } from '../common/config/config.js';
import { PrismaClient } from '../generated/prisma/client.js';

/**
 * The one database client (docs/decisions/0001). Modules inject it and touch only their own
 * models. Raw SQL goes only through the tagged `$queryRaw` / `$executeRaw`; the `...Unsafe`
 * variants are banned by the lint rules.
 *
 * Connections open on first use, so the process starts even while PostgreSQL is still coming up;
 * /health/ready reports whether it can be reached.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    super({ adapter: new PrismaPg({ connectionString: config.databaseUrl }) });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
