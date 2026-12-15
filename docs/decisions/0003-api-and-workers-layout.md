# 0003. API and workers layout

- Status: Accepted
- Date: 2026-12-15
- Proposed by: Ankith. Accepted by: Abin, Nehal and Ankith, 2026-12-15
- Corrected: 2026-12-15, in the cross-check (see [Corrections](#corrections))

## Context

The guide says the backend is one NestJS application split into modules, one per business area.
The API and the background workers each run as at least two copies in two availability zones.

- **API:** 2+ tasks. Serves the three route groups and checks the role on every call.
- **Workers:** the outbox relay, notifications, invoices, dispatch and reminders.

The guide does not say how the API and the workers share code, or how they are built and
deployed.

## Options

1. **One NestJS app, two entry points.** `main.ts` starts the HTTP API; `worker.ts` starts the
   same modules without HTTP and runs the queue processors and schedulers. One image, two ECS
   services.
2. **Two NestJS apps** (`apps/api`, `apps/worker`) that share modules through a package. Each
   module's logic would have to live in `packages/`, which splits every module across two places
   and adds a build step.
3. **One process doing both.** Simplest to start, but a slow PDF or SMS job slows API responses,
   the two cannot scale separately, and it goes against the guide's separate workers service.

## Decision

Option 1.

```
apps/api/
├── src/
│   ├── main.ts                HTTP entry: NestFactory.create(AppModule)
│   ├── worker.ts              Worker entry: NestFactory.createApplicationContext(WorkerModule)
│   ├── app.module.ts          Imports every module's API side
│   ├── worker.module.ts       Imports every module's worker side, the outbox relay, schedulers
│   ├── common/                Config, error shape with request id, auth guards, role checks,
│   │                          city and ownership scoping, logging
│   ├── prisma/                PrismaService (see 0001)
│   ├── outbox/                Writing outbox rows in a transaction, the relay, re-queue check
│   └── modules/
│       └── <module>/          e.g. bookings
│           ├── <module>.module.ts         API side: controllers and services
│           ├── <module>.worker.module.ts  Worker side: queue processors (only if it has jobs)
│           ├── <module>.service.ts        Public functions other modules may call
│           ├── admin.controller.ts        /v1/admin/...     (only the groups it serves)
│           ├── customer.controller.ts     /v1/customer/...
│           ├── staff.controller.ts        /v1/staff/...
│           └── dto/                       Validated request and response shapes
├── prisma/
│   ├── schema/                One schema file per module
│   └── migrations/
├── test/
└── Dockerfile                 One image; the ECS task picks the entry point
```

Rules:

1. **Each module has one folder.** Its API side and its worker side are separate Nest modules,
   so the HTTP process never runs a queue processor and the worker never opens a route.
2. **Other modules call a module only through its `<module>.service.ts`.** Never through its
   tables or its internals (see 0001).
3. **Controllers are split by route group.** Each controller has a guard for its group's role,
   and every query is scoped to the caller's company or staff record.
4. **The outbox relay runs safely as two copies.**
   - **It checks the outbox for new rows every second.** Each check claims a batch of unsent
     rows; if the batch was full it checks again at once, until the outbox is empty. One second
     is fast enough for notifications, invoices and dispatch alerts, and simpler than
     PostgreSQL `LISTEN/NOTIFY`, which is added later only if a measured delay needs it. The
     interval is a setting, not a constant in the code.
   - Each copy claims rows with `SELECT ... FOR UPDATE SKIP LOCKED` in a short transaction,
     queues them on BullMQ, and marks them sent.
   - A row is done only after its handler succeeds, and each handler is tracked on its own.
   - A regular check re-queues rows left unfinished. Handlers skip events they have already
     handled.
   - **The BullMQ job id is the outbox row id plus the handler name, joined with a dot** (for
     example `<outbox-id>.send-invoice`). Never use `:`: BullMQ rejects custom ids containing it,
     and ids that are plain integers. BullMQ ignores a second job with an id it already holds, so
     a row the check re-queues while its first job is still waiting is not queued twice. This
     stops the duplicate before it happens; handlers still skip events they have already handled,
     in case one gets through after a job has finished and been removed.
   - **A failed job keeps its id, so adding it again does nothing.** When a job has failed all its
     attempts, the re-queue check retries that same job (BullMQ's retry) instead of adding a new
     one. After a set number of rounds the handler's row is marked failed and an alert is raised,
     so a stuck event always reaches a person.
5. **Scheduled jobs and reminders are stored in PostgreSQL.** The worker rebuilds the BullMQ
   repeatable jobs from them when it starts, so a Redis wipe loses nothing.
6. **Two Redis connections, two instances.**
   - The cache client is used only by the API: cache, login rate limits, live updates.
   - The queue client is used by both: the API adds jobs, the worker processes them. The queue
     instance is set to `noeviction`.
7. **One image, two commands.** The same image runs as two ECS services: `node dist/main.js` for
   the API (behind the load balancer, with a `/health` route) and `node dist/worker.js` for the
   workers (no load balancer; an ECS health check command instead). Both use the same
   environment settings and secrets.

## Corrections

- **2026-12-15, cross-check.** The accepted job id `<outbox-id>:<handler>` would have failed:
  BullMQ 6 throws `Custom Id cannot contain :` (checked in its source, `classes/job.js`). The
  separator is now a dot. The same check showed that a failed job keeps its id and blocks a
  re-add, so the failed-job rule above was added. Neither change alters the intent of the
  decision.

## Consequences

- A module that gains background work adds a `<module>.worker.module.ts` and registers it in
  `worker.module.ts`. No new app or package is needed.
- Locally, `npm run dev -w api` starts both entry points, or each separately while debugging one.
- The API and the workers always deploy together from the same commit. Their versions never
  drift, and both must keep working with the previous database schema (see 0001).
- If one kind of job later needs very different scaling (for example PDF rendering), it can move
  to a third ECS service running the same image with a narrower worker module. The layout does
  not change.
