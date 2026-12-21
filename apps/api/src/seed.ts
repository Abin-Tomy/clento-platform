import 'reflect-metadata';
import { parseArgs } from 'node:util';
import { loadConfig, loadSeedConfig } from './common/config/config.js';
import { seedAuth } from './modules/auth/seed-auth.js';
import { PrismaAuthStore } from './modules/auth/store/prisma-auth.repo.js';
import { PrismaService } from './prisma/prisma.service.js';

/*
 * The seed command: `npm run db:seed -w api` (or `node dist/seed.js` on AWS, as a one-off task).
 * Run after the migrations (`npm run db:migrate -w api` locally, `db:deploy` on AWS).
 *
 *   --reset-two-factor   the Super admin sets up the authenticator again
 *   --reset-password     the Super admin's password is set again from SEED_SUPER_ADMIN_PASSWORD
 *   --replace-super-admin  hand the role to someone else: archive the current Super admin, end
 *                        their sessions, and create a new one from SEED_SUPER_ADMIN_*
 *   --staff <phone>      local only: a staff user to try the staff app sign-in
 *
 * Reference data (Hyderabad, the default permissions) is in the first migration, not here.
 */

const { values } = parseArgs({
  options: {
    'reset-two-factor': { type: 'boolean', default: false },
    'reset-password': { type: 'boolean', default: false },
    'replace-super-admin': { type: 'boolean', default: false },
    staff: { type: 'string' },
  },
});

const config = loadConfig(process.env);
const seed = loadSeedConfig(process.env, config.appEnv);
if (values.staff !== undefined && config.appEnv !== 'local') {
  throw new Error('--staff is for local machines only (APP_ENV=local)');
}

const prisma = new PrismaService(config);
try {
  await seedAuth(
    new PrismaAuthStore(prisma),
    seed,
    {
      resetTwoFactor: values['reset-two-factor'],
      resetPassword: values['reset-password'],
      replaceSuperAdmin: values['replace-super-admin'],
      staffPhone: values.staff,
    },
    (line) => console.log(line),
  );
} finally {
  await prisma.$disconnect();
}
