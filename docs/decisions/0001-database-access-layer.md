# 0001. Database access layer

- Status: Accepted
- Date: 2026-12-15
- Proposed by: Ankith. Accepted by: Abin, Nehal and Ankith, 2026-12-15
- Clarified: 2026-12-15, in the cross-check and by 0004 rule 9 (see
  [Clarifications](#clarifications))

## Context

The backend is one NestJS application on one PostgreSQL database. The guide recommends Prisma for
migrations and typed queries, with hand-written SQL for finance reports, but it is not confirmed.
It must be settled before the API starter (phase 1, project setup, step 1), because the first
migration and every module build on it.

What the database layer has to handle in this project:

- **One-step writes.** An order or booking and its outbox row are saved in one transaction.
- **Races.** Stock reservation must never sell the same unit twice. In dispatch, the first accept
  wins and later ones are refused.
- **Safe migrations.** Every migration keeps the previous release working, so a bad release can
  roll back.
- **Reports.** Finance and business reports are hand-written SQL.
- **Location.** Phase 4 finds available staff near an address.
- **Three developers, one style.** Types should catch mistakes, and the tool should push everyone
  the same way.

## Options

**Prisma.** Schema file, generated typed client, Prisma Migrate.

- Gains: strongest generated types; a readable schema all three can review; migrations are plain
  SQL files we can edit; interactive transactions; well-documented with NestJS; the guide already
  recommends it.
- Costs: no `SELECT ... FOR UPDATE` or PostGIS types in its query API, so those use raw SQL; a
  generate step after every schema change; the client sits between us and SQL, which can hide
  slow queries.

**Drizzle ORM.** TypeScript schema, SQL-like query builder, Drizzle Kit migrations.

- Gains: close to SQL, so locking, PostGIS and reports are easy; light; no generate step.
- Costs: less guidance, so the three of us drift into different styles; typed relations take
  more work; not what the guide planned.

**TypeORM.** Decorator entities, long-standing NestJS pairing.

- Gains: familiar NestJS pattern.
- Costs: weaker type safety; lazy relations and entity managers make it easy to read another
  module's tables; migration generation is less predictable. Not recommended.

## Decision

Use **Prisma** for schema, migrations and everyday queries. Use raw SQL through Prisma's
parameterised `$queryRaw` (never string-built SQL) for:

- finance and business reports;
- row locks (`FOR UPDATE`, and `FOR UPDATE SKIP LOCKED` in the outbox relay, see
  [0003](0003-api-and-workers-layout.md));
- location queries.

Rules that go with it:

1. **Races use conditional writes, not read-then-write.**
   - Stock reservation is one `UPDATE` with `WHERE available >= quantity`, then a check that one
     row changed.
   - The dispatch accept is one `UPDATE` with `WHERE status = 'offered'`. The second accept
     changes zero rows and is refused.
2. **Module ownership.**
   - Split the schema into one file per module (Prisma's multi-file schema).
   - A module's code reads and writes only its own models, through that module's service.
   - Foreign keys across modules are allowed for integrity. Queries that reach into another
     module's tables are not.
3. **Migrations.**
   - Migration SQL files are committed and reviewed like code.
   - Changes follow add, switch, then remove. A column is dropped only in a later release than
     the one that stopped using it.
4. **One client.** One `PrismaService` in the API, shared by every module. Connection limits are
   set for two API copies plus two worker copies.
5. **Version.** Pin the current Prisma major when the starter is created, and follow that
   version's own NestJS setup guide.

## Consequences

- Reports, locks and location queries are raw SQL. Reviewers check them more closely, and each
  gets a test against a real PostgreSQL. The guide already plans hand-written report SQL, so this
  adds little.
- **Location (phase 4):** choose between PostGIS (Prisma marks the column as unsupported and
  queries it with raw SQL) and plain latitude/longitude with a distance query. Decide in the
  Staff location module, not now.
- **Money type, decide in the first migration.** Paise in a 32-bit integer tops out at about
  ₹2.14 crore per value. That is probably enough for one order, but maybe not for a large annual
  contract or a report total. Prisma's `BigInt` becomes a JavaScript `bigint`, which JSON cannot
  serialise without a converter. Accepted with this record: `Int` for line and order amounts; `BigInt`, with a
  serialiser, for contract values and any stored totals.
- CI runs `prisma validate` and checks that the schema and the committed migrations agree.

## Clarifications

- **2026-12-15, cross-check.** "Line and order amounts" and "stored totals" overlapped (an order
  total is stored too), and invoices were not named. The intended split, now used everywhere:
  - **`Int`:** any amount on one document: a price, a line, tax, an order total, an invoice
    total, a payment, a refund (invoices, credit notes, payments and refunds later moved to
    `BigInt`, see below).
  - **`BigInt`:** contract values, and totals across many documents (report and ledger totals,
    a customer's lifetime value).
- **2026-12-15, [0004](0004-data-and-api-conventions.md) rule 9.** A single invoice for a large
  contract billed yearly could exceed the `Int` limit, so invoices and payments moved to
  `BigInt`. The split that applies now:
  - **`BigInt`:** every amount on an invoice or a credit note (lines, tax, totals), every payment
    and refund amount, contract values, and totals across many documents.
  - **`Int`:** every other amount on one document: a price, and the lines, tax and totals of a
    cart, order, quotation or booking.
