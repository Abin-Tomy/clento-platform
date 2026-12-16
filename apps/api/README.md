# API and workers (`apps/api`)

The Clento backend: one NestJS application with two entry points, built into one image
([0003](../../docs/decisions/0003-api-and-workers-layout.md)).

| Entry point     | Runs                                                                 | Command               | Health check                 |
| --------------- | -------------------------------------------------------------------- | --------------------- | ---------------------------- |
| `src/main.ts`   | The HTTP API: `/v1/admin`, `/v1/customer`, `/v1/staff` and `/health` | `node dist/main.js`   | `GET /health`                |
| `src/worker.ts` | No HTTP. Queue processors, the outbox relay, schedulers              | `node dist/worker.js` | `node dist/worker-health.js` |

## Status

Project setup step 1, the starter: config, logging, the error shape with request ids, the
bigint serializer, Prisma, the two Redis clients, the health checks and the OpenAPI export. No
business module, no table and no migration yet. See [STATUS.md](../../docs/STATUS.md).

## Running it locally

From the repository root, with Docker Desktop running:

```sh
cp apps/api/.env.example apps/api/.env   # once; the values match compose.yaml
npm run db:up                            # PostgreSQL and the two Redis instances
npm run dev:api                          # API on http://127.0.0.1:3001 and the worker, rebuilt on save
```

`npm run dev:api` builds once, then runs `tsc --watch` and restarts each process when its output
changes. To run only one of them: `npm run dev:main -w api` or `npm run dev:worker -w api`.

Both processes start even while PostgreSQL or Redis is down; connections open on first use.
`GET /health/ready` says which dependency is unreachable.

## Scripts (`npm run <script> -w api`)

| Script             | What it does                                                                       |
| ------------------ | ---------------------------------------------------------------------------------- |
| `build`            | Generate the Prisma client, then compile `src` to `dist`                           |
| `dev`              | Build, then watch and run the API and the worker together                          |
| `start`            | Run the built API (`dist/main.js`); `start:worker` runs the worker                 |
| `lint`             | ESLint, with type-aware rules                                                      |
| `typecheck`        | Generate the Prisma client, then type-check `src` and `test`                       |
| `test`             | Unit and end-to-end tests (Vitest). No database or Redis needed: they use fakes    |
| `test:integration` | Tests against a real PostgreSQL. Needs `npm run db:up` and `apps/api/.env`         |
| `openapi`          | Build, then write `openapi.json` from the controllers and DTOs. Commit the result  |
| `openapi:check`    | Build, then fail if the committed `openapi.json` does not match the code (for CI)  |
| `prisma:validate`  | Check the Prisma schema. Works without a database                                  |
| `db:migrate`       | Create and apply a migration locally (`prisma migrate dev`)                        |
| `db:deploy`        | Apply committed migrations (`prisma migrate deploy`), as staging and production do |
| `db:status`        | Show which migrations are applied                                                  |

## Layout

```
apps/api/
├── src/
│   ├── main.ts, worker.ts       Entry points
│   ├── worker-health.ts         ECS health check command for the worker
│   ├── openapi.ts               Writes openapi.json (`npm run openapi`); not run in production
│   ├── app.module.ts            API side of every module
│   ├── worker.module.ts         Worker side of every module (never a controller or the cache Redis)
│   ├── common/
│   │   ├── config/              Settings, checked at start-up (config.ts lists every variable)
│   │   ├── errors/              ApiError, the error shape, the global filter, validation
│   │   ├── http/                Request id, bigint JSON serializer, route groups, configureApp
│   │   ├── logging/             JSON logs (pino) with the request id on every line
│   │   ├── openapi/             The OpenAPI document, the error shape schema, ApiErrorResponse
│   │   ├── redis/               CacheRedis (API only) and QueueRedis (both)
│   │   └── health/              /health, /health/ready, the worker heartbeat
│   ├── prisma/                  PrismaService
│   ├── generated/prisma/        Prisma client, generated on build (git-ignored, never edit)
│   └── modules/<module>/        Business modules, added from phase 1 (Login and roles first)
├── prisma/
│   ├── schema/                  schema.prisma (generator, datasource) + one file per module
│   └── migrations/              Committed SQL, created by `db:migrate`
├── test/                        End-to-end tests; test/integration needs a real PostgreSQL
├── openapi.json                 Generated, committed; @clento/api-client is generated from it
└── prisma.config.ts             Schema and migration paths, database URL
```

## Writing code here

The rules are in [CLAUDE.md](../../CLAUDE.md#backend-and-shared-code-rules) and
[CONTRIBUTING.md](../../CONTRIBUTING.md#code-rules-for-every-workspace); the decisions in
[docs/decisions](../../docs/decisions/README.md) win if they disagree. In practice:

- **ESM.** NestJS 12 is published only as ES modules, so this app is too
  (`"type": "module"`). Relative imports end in `.js`, even from `.ts` files:
  `import { ApiError } from '../common/errors/api-error.js'`.
- **Errors:** throw `ApiError(status, 'UPPER_SNAKE_CODE', 'Message a person can read.')` for
  anything the caller should see. Anything else becomes a 500 `INTERNAL_ERROR`, with the details
  only in the logs. Never build an error response by hand.
- **Validation:** request bodies, queries and params are DTO classes with `class-validator`
  decorators. Unknown properties are refused. Failures come back as `VALIDATION_FAILED` with one
  `fields` entry per field, for example `lines[0].quantity`.
- **Routes first:** build a module's routes from its Agreed file in
  [docs/routes](../../docs/routes/README.md), never from a Draft; change the file before changing a
  route.
- **Route groups:** put every business controller under one group, using `RouteGroup` from
  `src/common/http/route-groups.ts`, for example `@Controller(`${RouteGroup.Customer}/bookings`)`.
  Role guards come with the Login and roles module.
- **OpenAPI:** `openapi.json` is read from the decorators, and there is no Swagger compiler
  plugin (no Nest CLI), so nothing is inferred from TypeScript types. For every route:
  - Give every DTO property an `@ApiProperty` (or `@ApiPropertyOptional`) next to its
    `class-validator` decorators, including `type: [LineDto]` for arrays, `type: LineDto` for
    nested objects and `enum` for unions. A property without one would be missing from the
    file, so `test/openapi-properties.spec.ts` fails on it. It treats a class as a DTO when it
    is in a `dto/` folder or a `*.dto.ts` file, has `@ApiSchema`, or has any `class-validator`
    or Swagger decorator on a property; keep response DTOs in `dto/` so they are covered.
  - Return DTO classes, not inline types, and declare them with `@ApiOkResponse({ type })` (or
    `@ApiCreatedResponse`). Name each schema with `@ApiSchema({ name })` when the class name
    ends in `Dto`. Lists use `{ items, page, pageSize, total }` (0004).
  - Document each error the route can return with `@ApiErrorResponse(status, 'CODE: when')`
    from `src/common/openapi/error-schema.ts`; 500 is on every route already.
  - Money: `@ApiProperty({ type: 'integer' })` for `Int` paise, and
    `@ApiProperty({ type: 'integer', format: 'int64' })` for `BigInt` paise. Calendar days:
    `{ type: 'string', format: 'date' }`; times: `{ type: 'string', format: 'date-time' }`.
  - Operation ids come from the controller and method (`AdminBookingsController.list` ->
    `adminBookingsList`), so name controllers by group and module. A test fails on duplicates.
  - Run `npm run openapi -w api` and commit `openapi.json` with the change. `npm run test` checks
    the document; `npm run openapi:check` checks the committed file.
  - See `src/common/health` for a worked example.
- **Money:** `BigInt` columns come back as `bigint`; return them as they are, and the serializer
  turns them into whole-paise JSON numbers (it refuses values above 2^53 - 1 rather than round
  them). Never mix `bigint` and `number` in arithmetic.
- **Raw SQL:** only the tagged `$queryRaw` / `$executeRaw`; ESLint rejects the `...Unsafe`
  versions. Each raw query gets a test in `test/integration`.
- **Logging:** use Nest's `Logger`. Inside a request, every line carries `requestId`. Never log
  secrets or whole request bodies; `Authorization`, cookies and the Razorpay signature header are
  removed automatically.
- **Settings:** add new variables to `src/common/config/config.ts` (checked at start-up),
  `.env.example` and, later, the Terraform task definition. Never read `process.env` elsewhere.

## Notes

- Tests run through `scripts/vitest.mjs`, which works around a Vitest bug on Windows when the
  terminal reports the drive letter in lower case (`c:\`).
- The Nest CLI is not installed: `tsc` builds the app, so the repository has one TypeScript
  version (the CLI brings its own TypeScript 6). Write module, controller and service files by
  hand; they are short. Without the CLI there is no Swagger compiler plugin, so OpenAPI
  decorators are written by hand (see OpenAPI above); the plugin is not worth a second
  TypeScript.
- `npm install` reports a high-severity advisory in `effect`, which only the Prisma CLI uses to
  read `prisma.config.ts`. It is not part of the running API. Recorded in STATUS.md until Prisma
  updates it.
