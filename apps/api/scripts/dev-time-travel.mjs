/**
 * Local testing helper for Login and roles expiry rules: shows how long codes, challenges,
 * sessions, invites and reset links have left, and makes them expire now, so a manual test of
 * "after 90 days" or "after 7 days" does not need the wait. Refuses to run unless APP_ENV=local.
 *
 *   npm run time-travel -w api -- status  <email | phone>   what is live and when it expires (IST)
 *   npm run time-travel -w api -- otp     <phone>           the pending sign-in code expires
 *   npm run time-travel -w api -- challenge <email>         the admin's open challenges expire
 *   npm run time-travel -w api -- session <email | phone>   that person's sessions reach their end
 *   npm run time-travel -w api -- invite  <email>           the pending invite expires
 *   npm run time-travel -w api -- reset   <email>           unused reset links expire
 *   npm run time-travel -w api -- unlock  [email | phone]   clears rate limits and lockouts
 *
 * Needs `npm run build -w api` (it uses dist/) and apps/api/.env. Access tokens are signed JWTs
 * and cannot be expired early: to test their expiry quickly, set ACCESS_TOKEN_TTL_SECONDS=60 in
 * .env and restart the API.
 */
import { Redis } from 'ioredis';

const [, , command, target] = process.argv;
const { loadConfig } = await import('../dist/common/config/config.js');
const { PrismaService } = await import('../dist/prisma/prisma.service.js');
const { normalizeIndianMobile } = await import('../dist/modules/auth/crypto/phone.js');

const config = loadConfig(process.env);
if (config.appEnv !== 'local') {
  console.error(`Refused: APP_ENV is "${config.appEnv}". This helper is for local machines only.`);
  process.exit(1);
}

const prisma = new PrismaService(config);
const redis = new Redis(config.cacheRedisUrl, { lazyConnect: true, maxRetriesPerRequest: 1 });
const PAST = () => new Date(Date.now() - 1000);
const ist = (d) =>
  d
    ? `${new Date(d.getTime() + 19_800_000).toISOString().replace('T', ' ').slice(0, 19)} IST`
    : '-';
const left = (d) => {
  const s = Math.round((d.getTime() - Date.now()) / 1000);
  if (s <= 0) return 'expired';
  if (s < 120) return `${s} s left`;
  if (s < 7200) return `${Math.round(s / 60)} min left`;
  if (s < 172_800) return `${Math.round(s / 3600)} h left`;
  return `${Math.round(s / 86_400)} days left`;
};

/** Users matched by an email (admins, customers) or a phone (customers, staff). */
async function usersFor(value) {
  if (!value) throw new Error('Give an email or a phone number.');
  if (value.includes('@')) return prisma.user.findMany({ where: { email: value.toLowerCase() } });
  const phone = normalizeIndianMobile(value);
  if (!phone) throw new Error(`${value} is not an email or an Indian mobile number.`);
  return prisma.user.findMany({ where: { phone } });
}

async function scanDelete(pattern) {
  let cursor = '0';
  let removed = 0;
  do {
    const [next, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 200);
    cursor = next;
    if (keys.length > 0) removed += await redis.del(...keys);
  } while (cursor !== '0');
  return removed;
}

const commands = {
  async status(value) {
    for (const user of await usersFor(value)) {
      console.log(
        `\n${user.role} ${user.email ?? user.phone} (${user.status}${user.archivedAt ? ', archived' : ''})`,
      );
      const sessions = await prisma.session.findMany({
        where: { userId: user.id, revokedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 5,
      });
      for (const s of sessions) {
        console.log(
          `  session ${s.group}${s.remember ? ' (remember me)' : ''}: ends ${ist(s.expiresAt)}, ${left(s.expiresAt)}`,
        );
      }
      const challenges = await prisma.adminChallenge.findMany({
        where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
      });
      for (const c of challenges) {
        console.log(`  challenge ${c.purpose}: ${left(c.expiresAt)}, attempts ${c.attempts}/5`);
      }
      const resets = await prisma.passwordReset.findMany({
        where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
      });
      for (const r of resets) console.log(`  reset link: ${left(r.expiresAt)}`);
      if (user.phone) {
        for (const group of ['customer', 'staff']) {
          const ttl = await redis.ttl(`auth:otp:code:${group}:${user.phone}`);
          if (ttl > 0) console.log(`  ${group} sign-in code: ${ttl} s left`);
        }
      }
    }
    if (value?.includes('@')) {
      const invite = await prisma.invite.findFirst({
        where: { email: value.toLowerCase(), acceptedAt: null, cancelledAt: null },
      });
      if (invite)
        console.log(
          `\ninvite ${invite.email}: ${left(invite.expiresAt)} (${ist(invite.expiresAt)})`,
        );
    }
  },

  async otp(value) {
    const phone = normalizeIndianMobile(value ?? '');
    if (!phone) throw new Error('Give the phone number the code was sent to.');
    const removed = await redis.del(
      `auth:otp:code:customer:${phone}`,
      `auth:otp:code:staff:${phone}`,
    );
    console.log(
      removed > 0 ? `The sign-in code for ${phone} has expired.` : `No pending code for ${phone}.`,
    );
  },

  async challenge(value) {
    const users = await usersFor(value);
    const { count } = await prisma.adminChallenge.updateMany({
      where: {
        userId: { in: users.map((u) => u.id) },
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { expiresAt: PAST() },
    });
    console.log(
      `${count} open challenge(s) expired. The next /totp call with one gives CHALLENGE_INVALID.`,
    );
  },

  async session(value) {
    const users = await usersFor(value);
    const { count } = await prisma.session.updateMany({
      where: {
        userId: { in: users.map((u) => u.id) },
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { expiresAt: PAST() },
    });
    console.log(
      `${count} session(s) reached their end. Requests now give UNAUTHENTICATED, refresh gives REFRESH_INVALID.`,
    );
  },

  async invite(value) {
    const { count } = await prisma.invite.updateMany({
      where: { email: (value ?? '').toLowerCase(), acceptedAt: null, cancelledAt: null },
      data: { expiresAt: PAST() },
    });
    console.log(`${count} invite(s) expired. Opening the link now gives INVITE_INVALID.`);
  },

  async reset(value) {
    const users = await usersFor(value);
    const { count } = await prisma.passwordReset.updateMany({
      where: {
        userId: { in: users.map((u) => u.id) },
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { expiresAt: PAST() },
    });
    console.log(`${count} reset link(s) expired. Using one now gives RESET_INVALID.`);
  },

  async unlock(value) {
    let removed = 0;
    if (!value) {
      for (const p of [
        'auth:otp:send*',
        'auth:otp:attempts:*',
        'auth:admin:fail:*',
        'auth:reset:*',
      ]) {
        removed += await scanDelete(p);
      }
    } else if (value.includes('@')) {
      const email = value.toLowerCase();
      removed += await redis.del(`auth:admin:fail:account:${email}`, `auth:reset:${email}`);
      removed += await scanDelete('auth:admin:fail:ip:*');
    } else {
      const phone = normalizeIndianMobile(value);
      if (!phone) throw new Error(`${value} is not an Indian mobile number.`);
      removed += await scanDelete(`auth:otp:*${phone}`);
      removed += await scanDelete('auth:otp:send-ip:*');
    }
    // Authenticator attempts are counted in PostgreSQL: expire this person's recent challenges.
    if (value?.includes('@')) {
      const users = await usersFor(value);
      await prisma.adminChallenge.updateMany({
        where: { userId: { in: users.map((u) => u.id) } },
        data: { createdAt: new Date(Date.now() - 16 * 60_000), expiresAt: PAST() },
      });
    }
    console.log(`Cleared ${removed} rate-limit counter(s).`);
  },
};

try {
  const run = commands[command];
  if (!run) {
    console.log(
      'Commands: status, otp, challenge, session, invite, reset, unlock (see the top of this file).',
    );
    process.exitCode = 1;
  } else {
    await redis.connect();
    await run(target);
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
  redis.disconnect();
}
