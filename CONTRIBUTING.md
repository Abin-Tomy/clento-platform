# Contributing

How the three of us work in this repository. The rules come from the Clento Project Guide (v3
draft, "How we work"). Where this file adds a convention the guide does not state, it says so.

## Branches

- `master` is protected. Nobody pushes to it directly.
- Working branches: `dev-abin`, `dev-nehal` and `dev-ankith`. Each developer works on their own.
- Update your branch from `master` every day:

  ```sh
  git fetch origin
  git merge origin/master
  ```

  Merge, do not rebase, a branch someone else may have pulled, and never force-push `master`.

## Pull requests

- Pull requests go to `master` only.
- Each needs one approving review and passing checks.
- A pull request that finishes, starts or blocks something also updates
  [docs/STATUS.md](docs/STATUS.md).
- Keep them small: one concern each. A refactor, a feature and a fix are three pull requests.
- The reviewer is the next developer in the order Abin → Nehal → Ankith → Abin. The third
  developer tests the change on their own machine. See [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md).
- Abin also checks anything touching payments or security, and the phase demos.

A pull request description says:

1. **What** changed, in one or two sentences.
2. **Why**: the module and build-plan step it belongs to (for example "Phase 1, Login and roles,
   step 2").
3. **How to test** it locally.
4. **Risks**: database changes, new environment variables, anything a rollback must know.

## Commit messages

Convention already used in this repository's history (not stated in the guide):

```
type(scope): short summary in the present tense
```

- `type`: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `build`, `ci`.
- `scope`: the workspace or area, for example `dashboard`, `api`, `customer`, `staff`,
  `shared`, `infra`, `docs`.
- Example: `feat(dashboard): goods received screen, not-found and error pages`.

## Routes first

The API routes of a module are written down and agreed by all three developers before any screen
depends on them. The API publishes an OpenAPI file, and the apps use the client generated from
it. Never hand-edit the generated client.

- Each module's route list is a file in [docs/routes/](docs/routes/README.md), named after the
  module. It starts as a **Draft** with its open questions and proposed answers, and becomes
  **Agreed** when all three developers approve the pull request that settles them.
- Screens and apps depend only on Agreed routes. Changing an agreed route starts with a pull
  request to its file.
- Once built, `apps/api/openapi.json` is the exact contract; the route file keeps the reasons and
  the rules OpenAPI cannot express.

## Code rules for every workspace

Accepted decisions are rules. Read [0001](docs/decisions/0001-database-access-layer.md),
[0002](docs/decisions/0002-repository-layout.md) and
[0003](docs/decisions/0003-api-and-workers-layout.md) before working on the backend or shared
code. The rules below are the short version.

### Everywhere

- **Money** is stored in paise, as integers. Never floats, never rupees as decimals. `BigInt`
  for every amount on an invoice or credit note, every payment and refund, contract values and
  totals across many documents; `Int` for every other amount on one document (prices, and the
  lines, tax and totals of carts, orders, quotations and bookings). In JSON, money is a whole
  number of paise.
- **Times** are stored in UTC and shown in Indian time. Calendar days are IST dates.
- **Every error** has the same shape, with a request id (0004).
- **Event and webhook handlers** are safe to repeat.
- **Every query** is limited to the logged-in company or staff member.
- **Secrets** stay in AWS Secrets Manager, never in the repository. Commit only `.env.example`
  files with placeholder values. `.env` and `.env.*` are ignored by git.
- **Database changes** are written so the previous release keeps working: add new columns and
  tables first, switch the code, and remove old ones in a later release.
- **Cities:** every address, warehouse, staff, order and booking record carries a `city_id`.

### Database (0001)

- Prisma for the schema, migrations and everyday queries. Raw SQL only through Prisma's tagged
  `$queryRaw`, never built from strings: for reports, row locks and location queries. Each raw
  query gets a test against a real PostgreSQL.
- Races use one conditional write, never read-then-write: reserve stock with
  `UPDATE ... WHERE available >= quantity`, accept a dispatch with
  `UPDATE ... WHERE status = 'offered'`. Zero rows changed means refused.
- One Prisma schema file per module. A module's code touches only its own models. Foreign keys
  across modules are fine; queries into another module's tables are not.
- Migration SQL files are committed and reviewed like code. Changes go add, then switch the
  code, then remove; a column is dropped only in a later release than the one that stopped using
  it.

### Tables, time and API (0004)

- Primary keys are UUIDs (`String @id @default(uuid()) @db.Uuid`). Readable numbers such as
  `ORD-000123` are a separate unique column from a sequence. Invoice and credit note numbers
  come from a counter row (`UPDATE ... RETURNING`) in the same transaction as the invoice.
- Every table has `id`, `createdAt` and `updatedAt`. Models PascalCase, fields camelCase;
  tables and columns snake_case through `@@map` and `@map`.
- Every timestamp is `DateTime @db.Timestamptz(3)`. Calendar days are `DateTime @db.Date`
  holding the IST date, from the `@clento/shared` helpers.
- Never delete or edit orders, bookings, payments, refunds, invoices, credit notes, stock
  movements or the audit log: change the status or add a correcting record. Archive other
  records with `archivedAt`.
- Errors: `{ "error": { "code", "message", "requestId", "fields"? } }`. `code` is stable
  UPPER_SNAKE_CASE; `message` is safe to show; `requestId` matches `X-Request-Id`. No stack
  traces or SQL in a response.
- Lists: `?page=` (from 1) and `?pageSize=` (default 25, at most 100), returning
  `{ items, page, pageSize, total }`. JSON times are UTC ISO strings; calendar days are
  `YYYY-MM-DD`.

### Backend structure (0003)

- One NestJS app, two entry points: `main.ts` (HTTP API) and `worker.ts` (queue processors,
  outbox relay, schedulers). Never start a queue processor from the API side or a route from the
  worker side.
- One folder per module in `apps/api/src/modules/`. Other modules call it only through its
  `<module>.service.ts`.
- One controller per route group (`admin.controller.ts`, `customer.controller.ts`,
  `staff.controller.ts`), each with its role guard, and every query scoped to the caller.
- Background work goes in `<module>.worker.module.ts`, registered in `worker.module.ts`.
- Events are written to the outbox in the same transaction as the record. The relay checks every second
  and claims rows with `FOR UPDATE SKIP LOCKED`; the BullMQ job id is `<outbox-id>.<handler>` (never `:`, which
  BullMQ rejects); failed jobs are retried, not re-added; handlers skip events they have already
  handled.
- Scheduled jobs and reminders are saved in PostgreSQL first, then put on BullMQ, so they can be
  rebuilt after a Redis wipe.

### API code (`apps/api`)

How the starter works is in [apps/api/README.md](apps/api/README.md). In short:

- The app is ES modules (NestJS 12 is published only as ESM). Relative imports end in `.js`.
- Throw `ApiError(status, 'UPPER_SNAKE_CODE', 'Message a person can read.')` for errors the
  caller should see. Never write an error response by hand; the global filter does it.
- Request shapes are DTO classes with `class-validator` decorators. Unknown fields are refused.
- Every business controller sits under one route group (`RouteGroup` in
  `src/common/http/route-groups.ts`).
- Read settings only through `src/common/config/config.ts`. A new variable also goes in
  `apps/api/.env.example`.
- Unit tests sit next to the code (`*.spec.ts`); end-to-end tests in `test/`; tests that need a
  real PostgreSQL in `test/integration/`.

### Shared code and packages (0002)

- Packages are named `@clento/*` and marked `"private": true`. Depend on them by name
  (`"@clento/shared": "*"`), never by relative path.
- API types come only from `@clento/api-client`, which is generated. Never edit it by hand;
  change the API, update `apps/api/openapi.json` and regenerate.
- Apps keep their own view types. Only the layer that calls the API (`src/lib/data` in the
  dashboard) imports API types, converts paise to rupees and maps to the view types.
- `@clento/shared` holds no React, React Native, DOM or Node-only code.
- After changing a package, run its build (or keep `npm run dev -w @clento/shared` running).

Dashboard-specific rules (data layer, tokens, icons, list pages, gradients) are in
[CLAUDE.md](CLAUDE.md) and [apps/dashboard/design/tokens.md](apps/dashboard/design/tokens.md).

## Before you open a pull request

Run from the repository root:

```sh
npm run format
npm run lint
npm run typecheck
npm run test
npm run build
```

If you changed raw SQL, a migration or anything that talks to the database, also run
`npm run db:up` and `npm run test:integration -w api`.

CI (`.github/workflows/ci.yml`) runs the same commands on every pull request to `master`, plus
`npm run openapi:check`, `npm run db:check -w api` (a schema change has its migration), the
integration tests and the API image. A red check blocks the merge.

Use Node 24.23.0 (`.nvmrc`) and npm 11. Do not commit build output, `node_modules`, local
environment files, editor or OS files, or generated files that are already ignored (such as
`next-env.d.ts`, `*.tsbuildinfo` and `apps/api/src/generated`).

## Environments

There are two: local and production. There is no staging, so every change is tested on a
developer's machine before it is merged: the real API and worker, local PostgreSQL and Redis,
sample data and Razorpay test keys. Never test on production once it has customers. A bad release
rolls back to the previous version within minutes.

## Definition of done

A module is done when:

- [ ] the checks pass,
- [ ] the reviewer has approved it,
- [ ] the third developer has tested it locally,
- [ ] no sample data is left in its screens,
- [ ] its steps are ticked in [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md) and
      [docs/STATUS.md](docs/STATUS.md) is up to date.

## Picking up and handing off

[docs/STATUS.md](docs/STATUS.md) is where the project stands: every module and step, every
dashboard screen, what is half done and what comes next.

- **Starting work:** read STATUS.md, the newest entries in its handoff log, and the build-plan
  section of the module you are picking up.
- **Stopping with something half done:** update STATUS.md and add a handoff log entry (did, left,
  next, watch), in the same pull request as the work, or as a small docs commit on your branch.

## Daily status

Each developer posts a daily status of three lines:

```
Done:    what was finished
Next:    what comes next
Blocked: what is in the way, or "nothing"
```

## Decisions

A decision that changes how others build (a library, a schema rule, a route shape, a timing the
client must agree) is recorded in [docs/decisions/](docs/decisions/README.md) in the same pull
request that acts on it.
