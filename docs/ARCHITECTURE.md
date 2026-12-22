# Architecture

How Clento is built: the system, the repository, the backend modules, the data rules, the
infrastructure and what happens when a part fails. For what we build and why, see
[PROJECT_CONTEXT.md](PROJECT_CONTEXT.md).

Source: Clento Architecture, v3 draft (7 Dec 2026). Sections marked **proposal** are not in the
guide; they are to be agreed by the team and recorded in [decisions/](decisions/README.md).

## Principles

- **One backend, one set of records.** A booking made in the customer app is the same booking
  the admin assigns and the staff member completes.
- **Failures are handled by running spare copies,** not by one clever component. Every part runs
  as at least two copies in two availability zones, and a second region holds a recovery copy.
- **No event is lost.** Each event is saved in the database in the same step as the order or
  booking, and workers send it on afterwards.
- **Data stays in India.** Mumbai (ap-south-1) is the primary region and Hyderabad (ap-south-2)
  is the recovery region.
- **Everything is rebuilt from code.** Terraform describes the environments, so
  production and the recovery copy are built the same way.

## System overview

```
  Customer app          Staff app            Admin dashboard
 (Expo, Android+iOS)  (Expo, Android+iOS)    (Next.js, web)
        │                   │                      │
        └───────────────────┼──────────────────────┘
                            ▼
      Route 53 · CloudFront · WAF · load balancer across 2 zones
                            │
  ┌──────────────── Mumbai region (primary) ────────────────────┐
  │  Admin web            NestJS API               NestJS workers│
  │  Next.js, 2 tasks     2+ tasks, 3 route groups Outbox relay, │
  │                       role checked on every    notifications,│
  │                       call                     invoices,     │
  │                                                dispatch,     │
  │                                                reminders     │
  │                                                              │
  │  Redis (cache)   Redis (queues)   PostgreSQL       S3        │
  │  cache, rate     BullMQ jobs,     main data and    files,    │
  │  limits, live    delayed jobs     outbox, standby  versioned │
  │  updates                          in 2nd zone                │
  │                                                              │
  │  SNS and SQS: later stage only                               │
  │  Automated backups: 35 days, restore to any moment           │
  └──────────────────────────────────────────────────────────────┘
          │                                        │ continuous copy
          ▼                                        ▼
  Razorpay, push (FCM, APNs),           Hyderabad region (recovery)
  SMS and email, Google Maps            PostgreSQL copy, storage copy,
                                        standby app, locked vault in a
                                        separate AWS account
```

## Repository layout

One repository holds the dashboard, the API, the shared code and both apps. The website has its
own repository. The root `package.json` declares the npm workspaces `apps/*` and `packages/*`.

```
clento-platform/
├── apps/
│   ├── dashboard/       Admin dashboard. Next.js 16, React 19, Tailwind CSS v4   (exists)
│   ├── api/             NestJS API and workers                                    (starter)
│   ├── customer/        Customer app. Expo, builds Android and iOS                (README only)
│   └── staff/           Staff app. Expo, builds Android and iOS                   (README only)
├── packages/
│   ├── shared/          @clento/shared: money and time helpers, constants         (started)
│   └── api-client/      @clento/api-client: generated from the OpenAPI file       (started)
├── infra/terraform/     bootstrap, modules, envs: production, recovery            (planned)
├── tsconfig.base.json   Strict settings every workspace extends                   (exists)
├── docs/                Project documents
├── CLAUDE.md            Rules for AI coding agents
└── CONTRIBUTING.md      How we work
```

The folder and package names, and how packages are built and used, are accepted in
[0002](decisions/0002-repository-layout.md). How the API and the workers are laid out is accepted
in [0003](decisions/0003-api-and-workers-layout.md) (see [API and workers](#api-and-workers)).

### Monorepo rules

- Run installs and scripts from the repository root. One `package-lock.json` for the whole repo.
- A workspace depends on another by its package name, never by a relative path into its folder.
- Apps have short package names (`dashboard`, `api`, `customer`, `staff`). Packages that other
  code imports are scoped `@clento/*`. Every `package.json` has `"private": true`.
- `@clento/shared` holds code every app can run: money helpers (paise and rupees), time helpers
  (UTC and IST) and constants. No Node-only APIs (fs, process), no browser-only APIs (DOM) and no
  React or React Native code. Code that needs one of those stays in its app.
- `@clento/api-client` is generated from `apps/api/openapi.json`, which is committed and checked
  by CI. Never edit generated files by hand; change the API and regenerate.
- **Types:** API shapes come only from `@clento/api-client`. Each app keeps its own view types
  (the dashboard's `src/types`), and only the layer that calls the API (`src/lib/data` in the
  dashboard) imports API types and maps them to view types.
- Packages build to `dist` with `tsc`. The root `build` builds the packages first, then the apps.
  While changing a package, run `npm run dev -w @clento/shared` in a second terminal.
- The apps never import from each other. They share code only through `packages/*`.
- Root scripts: `dev:api`, `dev:customer`, `dev:staff` and `db:up`; `lint`, `build` and
  `typecheck` run across every workspace. `npm run dev` starts the dashboard only until the
  dashboard calls the API (phase 2); from then it starts the dashboard, API and worker together.
  The mobile apps and the local database always start on their own.

### Notes for the mobile apps (proposal)

Each app's folder has a README with its features by phase, its rules, the steps to create the
Expo project and the steps to move code in from an old repository:
[apps/customer](../apps/customer/README.md) and [apps/staff](../apps/staff/README.md).

- Each app is one Expo project that builds for both Android and iOS. Expo supports npm
  workspaces; check the Expo monorepo guide for the SDK version chosen before creating the apps.
- An Expo SDK pins its own React and React Native versions, which may differ from the
  dashboard's React 19.3.1. Keep each app on the versions its SDK requires and check that npm
  does not hoist a mismatched copy.
- iOS builds need macOS with Xcode, or a cloud build service such as EAS Build. How we build and
  submit is an open decision (see [decisions/](decisions/README.md)).
- The Apple Developer account needs the client's D-U-N-S number, which takes time to get.

## Backend

The backend is one NestJS application, written in TypeScript, split into modules, one for each
business area. All business data lives in one PostgreSQL database.

- Each module owns its own tables.
- Other modules use a module only through its public functions, never by reading its tables.
- Routes are described in an OpenAPI file. Routes of a module are written down in
  [docs/routes/](routes/README.md) and agreed by all three developers before any screen depends
  on them.
- Prisma handles migrations and typed queries. Finance reports, row locks and location queries
  use parameterised raw SQL. Accepted in [0001](decisions/0001-database-access-layer.md), with
  the rules that go with it (see [Data rules](#data-rules)).

### API and workers

Accepted in [0003](decisions/0003-api-and-workers-layout.md). The backend is one NestJS
application with **two entry points**, built into one image and run as two ECS services:

| Entry point | Starts                                                                | Runs as                                                   |
| ----------- | --------------------------------------------------------------------- | --------------------------------------------------------- |
| `main.ts`   | The HTTP API: every module's controllers for the three route groups   | `node dist/main.js`, behind the load balancer, `/health`  |
| `worker.ts` | No HTTP. Queue processors, the outbox relay, schedulers and reminders | `node dist/worker.js`, no load balancer, ECS health check |

Why two processes from one codebase: the API must answer people in under a second, while the
workers do slow or delayed jobs (invoice PDFs, push, SMS, dispatch timers). Separate processes
mean a slow or crashing job never slows the API, each scales on its own, and the workers are not
reachable from the internet. One codebase means both use the same modules and rules without
moving them into a package.

```
apps/api/src/
├── main.ts, worker.ts           the two entry points
├── app.module.ts                every module's API side
├── worker.module.ts             every module's worker side, outbox relay, schedulers
├── worker-health.ts             the worker's ECS health check command
├── common/                      config, errors, http (request id, bigint JSON, route groups),
│                                logging, redis (cache and queue clients), health; later auth
│                                and role guards, city and ownership scoping
├── prisma/                      the one PrismaService
├── generated/prisma/            Prisma client, generated on build (git-ignored)
├── outbox/                      outbox writes, the relay, the re-queue check
└── modules/<module>/
    ├── <module>.module.ts         API side
    ├── <module>.worker.module.ts  worker side, only if the module has background jobs
    ├── <module>.service.ts        the only functions other modules may call
    ├── admin.controller.ts, customer.controller.ts, staff.controller.ts   (groups it serves)
    └── dto/                       validated request and response shapes
apps/api/prisma/schema/          schema.prisma (generator, datasource) + one file per module
apps/api/prisma/migrations/      committed, reviewed SQL
apps/api/test/                   end-to-end tests; test/integration runs against a real PostgreSQL
```

The API and the workers always deploy together from the same commit. What exists today, and how
to run it, is in [apps/api/README.md](../apps/api/README.md).

- **Health:** `GET /health` answers while the process serves HTTP and checks no dependency, so
  the load balancer does not replace healthy tasks during a database outage. `GET /health/ready`
  checks PostgreSQL and both Redis instances and answers 503 with the shared error shape when one
  is down. The worker writes a heartbeat file; `node dist/worker-health.js` is its ECS health
  check.
- **Start-up:** settings are checked before anything starts, and a missing or malformed variable
  stops the process with a list of names (never values). Database and Redis connections open on
  first use, so a process starts while they are still coming up.
- **Logs** are JSON lines (pino) for CloudWatch. Inside a request every line carries `requestId`;
  `Authorization`, cookies and the Razorpay signature header are removed before writing.

### Modules

| Module                      | Data it owns                                                                                                   | Used by                 | Phase                 |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------- | --------------------- |
| Login and roles             | Users, roles, permissions, audit log, cities                                                                   | All apps                | 1                     |
| Customers                   | Company profiles (with GSTIN), contacts, addresses                                                             | Customer app, dashboard | 2                     |
| Catalog and stock           | Products, categories, variants, tax rates, HSN or SAC codes, stock levels, warehouse locations, goods received | Customer app, dashboard | 2                     |
| Orders and payments         | Carts, orders, payments, delivery slots, delivery assignments                                                  | Customer app, dashboard | 3A                    |
| Services and bookings       | Service types, bookings, urgent requests, status                                                               | Customer app, dashboard | 3A                    |
| Staff and notifications     | Staff records, availability, attendance, device tokens, notifications                                          | Staff app, dashboard    | 3A                    |
| Cancellations and refunds   | Cancellation rules, refunds                                                                                    | Customer app, dashboard | 3A                    |
| Delivery updates            | Delivery status and proof of delivery (delivery role in the staff app)                                         | Staff app, dashboard    | 3A                    |
| Quotations                  | Quote requests, prices, approvals                                                                              | Customer app, dashboard | 3A                    |
| Job assignment              | Jobs, assignments, status updates, photos, problem reports                                                     | Staff app, dashboard    | 3A (simple), 4 (full) |
| Basic invoices              | GST invoices, numbering, credit notes, PDFs                                                                    | Customer app, dashboard | 3B                    |
| Staff location              | Live location of staff on duty                                                                                 | Staff app, customer app | 4                     |
| Contracts and daily records | Contracts, included services, billing schedule, daily records                                                  | Customer app, dashboard | 4                     |
| Job dispatch                | Job offers and which staff member accepted                                                                     | Staff app, dashboard    | 5                     |
| Live tracking               | Nothing of its own: reads staff location for one booking                                                       | Customer app            | 5                     |
| Complaints and support      | Tickets, replies, internal notes                                                                               | Customer app, dashboard | 5                     |
| Invoices and payments       | Full invoice list, payment history, pending invoices                                                           | Customer app, dashboard | 6                     |
| Business reports, Overview  | Nothing of their own: they read the other modules                                                              | Dashboard               | 6                     |
| Advanced analytics          | The data behind the Analytics screen                                                                           | Dashboard               | 7                     |

The guide does not name an owning module for refunds, quotations and delivery updates tables;
the rows above follow each module's description. Confirm when the module's routes are agreed.

### Route groups

| Route group    | Called by       | Who may call it                              |
| -------------- | --------------- | -------------------------------------------- |
| `/v1/customer` | Customer app    | Business users, limited to their own company |
| `/v1/staff`    | Staff app       | Staff, limited to their own jobs             |
| `/v1/admin`    | Admin dashboard | Office team, by role permission              |

The role in the login token decides which group answers. Every query is also limited to the
logged-in company or staff member.

### Security

- Login is by phone OTP, with short-lived access tokens and refresh tokens. Login attempts are
  rate-limited in Redis.
- Admins also need a password and an authenticator app, so a stolen phone number alone cannot
  open the dashboard. How the admin steps fit together is being agreed in the
  [Login and roles route list](routes/login-and-roles.md) (Draft: email and password, then an
  authenticator code, no SMS).
- When a user is disabled, their refresh tokens are revoked and their account status is checked
  on each request.
- Razorpay webhooks are signature-checked and handled once.
- Secrets stay in AWS Secrets Manager, encrypted with KMS, never in the repository.
- WAF filters attacks at the edge. Admin actions are written to an audit log.
- Files are uploaded and downloaded with signed S3 links.

## Data rules

These apply to every module and every app.

- **Money** is stored in paise, as integers ([0001](decisions/0001-database-access-layer.md)):
  - `BigInt` for every amount on an invoice or a credit note (lines, tax, totals), every
    payment and refund, contract values, and totals across many documents (reports, ledgers),
    per [0004](decisions/0004-data-and-api-conventions.md) rule 9;
  - `Int` for every other amount on one document: a price, and the lines, tax and totals of a
    cart, order, quotation or booking;
  - in JSON, money is always a whole number of paise. One serializer in the API's `common/`
    converts `bigint` values, including `SUM()` and `COUNT()` results from raw SQL;
  - the dashboard works in rupees; only its `src/lib/data` converts, with the `@clento/shared`
    helpers, rounding rupees to a whole paisa (never a plain `* 100`).
- **Times** are stored in UTC as `timestamptz` and shown in Indian time (Asia/Kolkata).
  Calendar days (a service date, an invoice date, "today") are stored as the IST date, worked
  out with the `@clento/shared` helpers, never from UTC midnight.
- **Cities** are in the database from the first migration. Every address, warehouse, staff,
  order and booking record carries a `city_id`, with Hyderabad as the only city. Stock belongs to
  a warehouse; product availability and pricing link to a city. Phase 7 adds only the city picker
  and the second city, so a new city needs no schema change.
- **Errors** all have the same shape, with a request id.
- **Event and webhook handlers** are safe to repeat: they skip events they have already handled.
- **Ownership:** every query is limited to the logged-in company or staff member.
- **Stock figures** shown to people are available stock: on hand minus units reserved by orders
  still to pack.
- **Database changes** are written so the previous release keeps working, so a bad release can
  roll back without touching the database: add, switch the code, then remove in a later release.
  Migration SQL files are committed and reviewed like code.
- **Races** use one conditional write, never read-then-write. Stock is reserved with one
  `UPDATE ... WHERE available >= quantity`; a dispatch accept is one
  `UPDATE ... WHERE status = 'offered'`. Zero rows changed means refused.
- **Module ownership:** one Prisma schema file per module. A module's code reads and writes only
  its own models. Foreign keys across modules are allowed; queries into another module's tables
  are not.
- **Raw SQL** is always parameterised (Prisma's tagged `$queryRaw`), never built from strings,
  and each raw query has a test against a real PostgreSQL.
- **Ids** are UUIDs. Readable numbers (`ORD-000123`) are a separate column from a sequence.
  Invoice and credit note numbers come from a counter row per series and financial year, in the
  same transaction as the invoice, so they never leave a gap.
- **Final records are never deleted or edited:** orders, bookings, payments, refunds, invoices,
  credit notes, stock movements and the audit log change status, and corrections are new
  records. Other records are archived with `archivedAt`.
- **Errors** are `{ "error": { code, message, requestId, fields? } }`, with the same id in the
  `X-Request-Id` header and on every log line. **Lists** take `?page=` and `?pageSize=`
  (default 25, at most 100) and return `{ items, page, pageSize, total }`.
- The full rules are in [0004](decisions/0004-data-and-api-conventions.md).

## Events and the outbox

```
1. Order or booking   →  2. One database step   →  3. Outbox relay
   through the API        order + outbox row         worker reads new rows
                          saved together                    │
                                                            ▼
6. Providers          ←  5. Handlers            ←  4. Queue
   push, SMS, email,      notify, invoice,          Redis and BullMQ now,
   PDF saved to S3        remind; skip repeats      SNS and SQS later
```

If the queue or a provider is down, events stay in the outbox and are retried. A slow SMS or push
provider never blocks checkout.

Two tables hold it: `outbox_events` (what happened) and `outbox_deliveries` (one row per event and
handler: pending, queued, done or failed). How to add an event:
[apps/api/README.md](../apps/api/README.md#outbox).

Surviving a wipe of the queue Redis:

- The relay checks the outbox for new rows every second, claiming a batch each time and
  checking again at once when the batch was full.
- Two worker copies run the relay at once. Each claims rows with
  `SELECT ... FOR UPDATE SKIP LOCKED`, so no row is picked up twice.
- The BullMQ job id is the outbox row id plus the handler name, joined with a dot
  (`<outbox-id>.<handler>`; BullMQ rejects `:` in ids). BullMQ ignores a second job with the same
  id, so a re-queued row is never queued twice.
- A failed job keeps its id, so the re-queue check retries it rather than adding it again. After
  a set number of rounds the row is marked failed and an alert is raised.
- An outbox row is marked done only after its handler succeeds. When an event has several
  handlers, each handler is tracked on its own.
- A regular check re-queues rows still unfinished after a set time. Handlers skip events they
  have already handled.
- Scheduled jobs and reminders are also saved in PostgreSQL, so they can be rebuilt.
- Queues and cache run on separate Redis instances from launch. The queue Redis never evicts
  data (`noeviction`). If cost rules out a second instance, every cache key gets an expiry and a
  memory alert is set.
- Done when: wiping the local queue Redis loses no invoice, notification or reminder.

Amazon SNS and SQS are added in a later stage, when a second system (for example analytics)
needs the same events. Until then events run through Redis job queues.

## Job dispatch

Only urgent and instant jobs are broadcast. Contract and scheduled work is assigned in advance.
The staff app sends each staff member's live location while on duty, which is how the system
finds who is nearby.

1. Alert available, qualified staff nearby. Ignore old location data.
2. After 2 minutes with no accept, widen the search area.
3. After 5 minutes, alert the admin to assign the job.
4. If the 45-minute target is at risk, tell the customer.
5. If the assigned person cancels, start again from step 1.

If several staff accept at almost the same time, the database saves the first accept and refuses
later ones; the others are told the job is taken. The admin can assign or reassign at any time.
A job with no response, or a cancelled acceptance, always reaches an admin.

The 2, 5 and 45 minute timings are proposals to agree with the client.

## The applications

### Admin dashboard (`apps/dashboard`)

Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Phosphor icons. Runs
as a container on ECS Fargate. Today it runs on mock data:

- Server-component pages get data only by awaiting functions in `src/lib/data`.
- `src/lib/data` reads typed mock literals from `src/mocks`. Pages and components never import
  `src/mocks`.
- Types live in `src/types`. Mock dates are fixed (`TODAY` in `src/lib/data/today.ts`).
- List pages keep their state in the URL (see [CLAUDE.md](../CLAUDE.md)).

When the API exists, each `src/lib/data` function switches from mocks to the generated API
client, keeping its signature, so pages do not change. The dashboard works in rupees, and the
API in paise, so that same function converts between them with the `@clento/shared` money
helpers. A module is done only when no sample data is left in its screens. Visual rules are in
[apps/dashboard/design/tokens.md](../apps/dashboard/design/tokens.md).

### Customer and staff apps (`apps/customer`, `apps/staff`)

React Native with Expo: one codebase per app for Android and iOS. Code and types are shared with
the dashboard through `packages/*`, and the apps call the API through the generated client.

- The customer app calls `/v1/customer`; the staff app calls `/v1/staff`.
- Push messages through Firebase Cloud Messaging and Apple push. Addresses and staff location
  through Google Maps.
- The staff app saves check-ins and photos on the phone and retries them in poor signal
  (phase 4). Full offline mode is out of scope.
- Photos, product images and invoice PDFs go to S3 through signed links, never through the
  database.

## Technology

| Part                    | Technology                                                                      | Why                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Website                 | Next.js (own repository)                                                        | Fast pages and search visibility. Already built                                           |
| Admin dashboard         | Next.js, React, TypeScript, Tailwind CSS                                        | Already built on sample data. Runs as a container                                         |
| Customer and staff apps | React Native with Expo                                                          | One codebase for Android and iOS. Code and types shared with the dashboard                |
| Backend API             | NestJS 12 (ES modules) on Node.js 24, TypeScript, class-validator, pino logs    | One language across the project. One structure for modules, role checks and validation    |
| Database                | PostgreSQL on AWS RDS, Multi-AZ. Prisma 7 with the `pg` adapter (0001)          | Real transactions for orders, stock and payments. Standby and point-in-time restore       |
| Cache and job queues    | Two Redis (ElastiCache) instances, BullMQ                                       | Cache, rate limits, delayed jobs, live updates across API copies                          |
| Events                  | Outbox table now, Amazon SNS and SQS later                                      | No event lost between the database and the workers                                        |
| Files                   | Amazon S3 with versioning                                                       | Keeps files out of the database                                                           |
| Login                   | Phone OTP; password and authenticator app for admins; access and refresh tokens | The role in the token picks the route group                                               |
| Payments                | Razorpay with verified webhooks                                                 | Indian payment gateway                                                                    |
| Push and maps           | Firebase Cloud Messaging, Apple push, Google Maps                               | Reaches Android and iOS; addresses and staff location                                     |
| Hosting                 | AWS Mumbai: ECS Fargate, load balancer, Route 53, CloudFront, WAF               | Containers restart and scale. The edge filters attacks. Data stays in India               |
| Tests                   | Vitest (API), Node's test runner (shared package)                               | Vitest is what NestJS 12 sets up for ES modules; the shared package needs no extra tool   |
| Operations              | Terraform, ECR, Secrets Manager, KMS, CloudWatch, OpenTelemetry, Sentry         | Environments rebuilt from code. Secrets encrypted. Errors and slow requests found quickly |

## Environments and release path

| Environment | Used for                 | Data                                          | Payments           |
| ----------- | ------------------------ | --------------------------------------------- | ------------------ |
| Local       | Each developer's machine | `compose.yaml` (`npm run db:up`), sample data | Razorpay test keys |
| Production  | Real customers           | Real data in Mumbai, copies in Hyderabad      | Razorpay live keys |

How a change reaches production:

1. A developer works on their own branch and opens a pull request to `master`.
2. Automatic checks run on the pull request. One review is needed.
3. A developer who did not build it tests it on their own machine with sample data. There is no
   staging environment.
4. After merge, the change is built into an image, and production is updated from it.
5. A bad release rolls back to the previous image within minutes.

## Infrastructure stages

The infrastructure grows in three stages, so we run only what the current load needs. These
stages are separate from the seven build phases.

| Stage                | What is in place                                                                                                                                                                                                 | If Mumbai is lost                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| A. First release     | Two copies of the API, workers and admin web in two zones; RDS Multi-AZ; Redis replica; S3 versioning; 35-day backups; backup copies in Hyderabad and in a locked separate AWS account; Terraform for everything | Rebuild in Hyderabad from code and backups in 4 to 8 hours, up to 24 hours of data at risk |
| B. Heavier reporting | A separate database copy for reports, a live database replica in Hyderabad and a ready standby of the app                                                                                                        | Back in about 60 minutes with at most 5 minutes of data lost                               |
| C. Expansion         | Amazon SNS and SQS, so several systems can receive the same events                                                                                                                                               | Same as stage B                                                                            |

## Failure handling

| What fails                           | What happens                                                                                                                          | Data lost                                 | Back in                                |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------- |
| One server task                      | The load balancer removes it and a new one starts                                                                                     | None                                      | Seconds                                |
| One availability zone                | The other zone carries on and the database switches to its standby                                                                    | None                                      | About 2 minutes                        |
| SNS and SQS (stage C)                | Orders still work and events wait in the outbox                                                                                       | None                                      | No outage, notifications delayed       |
| Redis                                | The replica takes over and the API reads from PostgreSQL meanwhile. Unfinished jobs re-queued from the outbox, scheduled jobs rebuilt | None beyond a short delay                 | About 2 minutes                        |
| A bad release                        | Roll back to the last working version; database changes stay backward compatible                                                      | None                                      | 10 minutes                             |
| Deleted or corrupted data            | Restore PostgreSQL to an earlier moment and restore old file versions                                                                 | Up to 5 minutes                           | 2 to 4 hours                           |
| The whole Mumbai region              | Stage B and later: promote the Hyderabad copy. Stage A: rebuild from code and backups                                                 | Stage B: up to 5 min. Stage A: up to 24 h | Stage B: 60 min. Stage A: 4 to 8 hours |
| Ransomware or a stolen admin account | Restore from the locked vault in the separate AWS account                                                                             | Up to 24 hours                            | 4 to 8 hours                           |

These times are design targets until drills confirm them.

### Moving to Hyderabad, step by step

1. **Confirm and approve.** Alarms page the on-call person, and a named lead approves the move,
   so two live databases never exist.
2. **Fence Mumbai.** Stop the API and workers there, or block access to its database.
3. **Promote** the Hyderabad PostgreSQL copy after checking how far it had caught up.
4. **Scale up** the API, workers and admin web in Hyderabad and run a smoke test.
5. **Switch Route 53** to the Hyderabad load balancer.
6. **Repair the gaps.** Reconcile Razorpay payments, set up the queues in Hyderabad if they are
   in use, and replay the outbox. Handlers skip events they have already handled.

We test a database restore every month and rehearse the failover every six months. To return to
Mumbai, we build a new copy from Hyderabad at a quiet hour.
