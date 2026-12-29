# Clento Platform

B2B commercial housekeeping platform (Hyderabad client). npm workspaces monorepo: admin dashboard, backend, shared code and two mobile apps (customer and staff, each built for Android and iOS). The public website is in its own repository.

## Docs

- docs/STATUS.md: where the project stands, per module, step and dashboard screen, plus a handoff log. Read it first; update it when work finishes, starts or is left half done.
- docs/PROJECT_CONTEXT.md: what we build, client requirements, team, terms.
- docs/ARCHITECTURE.md: system design, repo layout, backend modules, data rules, infrastructure.
- docs/BUILD_PLAN.md: phases, modules, steps, and who builds, reviews and tests each.
- docs/brand/README.md: the client's logo files, palette and how to use them, for every app.
- docs/routes/: each backend module's route list (Draft, then Agreed by all three developers before screens depend on it). All three so far are Drafts: login-and-roles.md (built), catalog-and-stock.md and customers.md (phase 2, not built).
- docs/decisions/README.md: open decisions and decisions made. CONTRIBUTING.md: branches, pull requests, code rules.
- Read PROJECT_CONTEXT.md and ARCHITECTURE.md before working outside apps/dashboard.

## Stack

- apps/dashboard: Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Phosphor icons (duotone), Plus Jakarta Sans via next/font
- apps/api: starter built, plus the Login and roles module (src/modules/auth, first migration, seed command; built on the Draft route list and reviewed, not yet agreed) (apps/api/README.md). NestJS 12 (TypeScript), one app with two entry points: main.ts (HTTP API) and worker.ts (queues, outbox relay, schedulers), one image, two ECS services (docs/decisions/0003-api-and-workers-layout.md). PostgreSQL with Prisma 7.10.1 and the pg adapter (docs/decisions/0001-database-access-layer.md), two Redis instances (cache, queues) with BullMQ, outbox table for events (src/outbox; how to add an event: apps/api/README.md, Outbox).
- apps/api conventions: ES modules, because NestJS 12 is published only as ESM ("type": "module"; relative imports end in .js). Built with tsc (no Nest CLI), tested with Vitest (always through the npm scripts, which use apps/api/scripts/vitest.mjs), linted with ESLint. Throw ApiError for errors the caller should see; read settings only through src/common/config/config.ts and add new ones to apps/api/.env.example; put controllers under RouteGroup (src/common/http/route-groups.ts). Raw SQL tests go in apps/api/test/integration and run with npm run test:integration -w api (needs db:up). OpenAPI with @nestjs/swagger and no compiler plugin: every DTO property gets @ApiProperty, responses are DTO classes declared with @ApiOkResponse, errors with @ApiErrorResponse (src/common/openapi/error-schema.ts); after changing routes or DTOs run npm run openapi and commit apps/api/openapi.json (apps/api/README.md, OpenAPI).
- apps/customer, apps/staff: folders with a README only, no project yet (no package.json, so they are not npm workspaces). Planned: React Native with Expo, one codebase per app for Android and iOS, created at phase 2 App starters. Each README lists that app's rules and the steps to create it or move code in from an old repository.
- apps/api access control (Login and roles): every route is closed by default by the global AuthGuard (src/common/auth). Mark sign-in and health routes @Public(); customer and staff routes need a token of their group; every admin route needs @RequirePermission(area), @AnyAdmin() or @OwnerOrSuperAdmin() (a test fails otherwise). Read the caller with @CurrentUser(); limit admin queries with AuthService.cityScope(caller); write admin actions with AuditService.record(entry, tx) inside the same Prisma transaction. Never read the auth tables from another module.
- packages/shared: started (money and IST date helpers, with tests). packages/api-client: started (openapi-typescript types generated into src/generated at build, not committed, plus an openapi-fetch client; run npm run build:packages after npm run openapi). infra/terraform: not started. Folder and package names are fixed in docs/decisions/0002-repository-layout.md.
- CI: .github/workflows/ci.yml (format, lint, types, tests, OpenAPI; build; migrations, drift and integration tests; API image). apps/api/Dockerfile: one image for API and worker, plus a migrate target; build from the repo root. A new workspace needs its package.json copied there; keep its Node version equal to .nvmrc. There is no staging environment (dropped 22 Dec 2026): test locally.
- Node 24.23.0, npm 11 (engine-strict)

## Commands (run from the repo root)

- `npm install`, `npm run dev`, `npm run dev:api` (API and worker; needs apps/api/.env and db:up), `npm run build` (shared packages, then API, then dashboard), `npm run build:packages`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run format`, `npm run format:check`, `npm run openapi` (writes apps/api/openapi.json), `npm run openapi:check`
- Local services: `npm run db:up`, `npm run db:down`, `npm run db:reset` (deletes local data; only when the developer asks). Needs Docker Desktop running.

## Rules

- Git: Claude never commits, pushes or creates branches (no git commit, git push, git branch, git checkout -b, git switch -c or worktrees), under any circumstances, and does not offer to. Leave every change uncommitted for the developer. Read-only git (status, diff, log, show) is fine; stash, reset, rebase, merge and tag only when explicitly asked.
- apps/dashboard/design/tokens.md is the visual source of truth for colours, shapes, type and icons.
- Brand (docs/brand/README.md): the logo is only used through src/components/brand/Logo.tsx, never redrawn or typed as text. Sky blue is the accent and never carries white text; black is for text and controls, Ink navy (navy) for large dark surfaces. design/screens show the old colours: follow them for layout only.
- Tokens live in apps/dashboard/src/app/globals.css (@theme). Don't hard-code values that exist as tokens.
- Light and dark theme (apps/dashboard/design/tokens.md, Light and dark theme): use role tokens (page, card, surface, popup, ink with on-ink, link, focus). Never bg-white for a surface or text-white on ink; text on sky is text-black. Check every new screen in both themes.
- Pages get data only through src/lib/data, which reads mock data from src/mocks. Never import src/mocks from a page or component.
- Mock mode and API mode: with CLENTO_API_URL unset the dashboard runs on mocks with no sign-in; set, Login and roles (sign-in, the shell's account, Settings) uses the API (apps/dashboard/README.md). Tokens live only in httpOnly cookies on the Next server (src/lib/data/api); src/proxy.ts protects routes and refreshes tokens; changes go through server actions in src/lib/data/actions, which answer as the API would in mock mode. Keep both modes working when a module switches.
- Data layer: src/lib/data exports async functions (e.g. getOverviewData(), getRevenueSeries(range)) that server-component pages await; types live in apps/dashboard/src/types; mocks are plain typed literals with fixed dates (today is TODAY in src/lib/data/today.ts), so no Date.now(), new Date() or Math.random() at render.
- List pages (bookings first): state lives in the URL. The server page awaits searchParams, validates them with src/lib/list (parseEnum, parsePage, parseQuery) and calls a src/lib/data function; src/components/list (FilterTabs, ListToolbar, ListSearch, ListSelect, Pagination, useListParams) write the URL. Defaults stay out of the URL and any filter change drops ?page=. Tab clicks push a history entry; arrow-key tab moves and search typing replace it.
- Money: the dashboard works in rupees (types, mocks, pages, formatINR). The database and API use paise. Only src/lib/data converts, with the @clento/shared money helpers: paise to rupees on read, rupees to paise (rounded to a whole paisa) before sending. Pages and components never see paise.
- Inventory figures (Products, Inventory, low stock) are available stock: on hand minus units reserved by orders still to pack (see src/mocks/products.ts).
- No gradient may use rgba() or transparent. Gradients use opaque colours only.
- Cards in a PageFrame with scroll="inside" (src/components/ui/Card.tsx):
  - Card fill (the default) sizes to its content, up to the height left in the page. At that cap its body (CardBody or DataTable fill) scrolls inside the card, the table header stays sticky and pagination stays pinned at the bottom. Side-by-side cards in one grid row stay equal in height.
  - Card fill="stretch" always takes the full height. Only the Bookings list, Orders and Products use it.
  - Pick fill for lists and panels that can be short (few rows, side panels) so no empty card space shows. Pick stretch only for a page's single main list that nearly always fills the page, where a card that changes height between pages or filters would jump.
- Phones (apps/dashboard/design/tokens.md, Phones): every dashboard page must work from 320px wide. Use the phone: variant (isPhone() in handlers) and leave desktop classes alone. Give every DataTable column a phone place, put side panels in SidePanel, and set phoneActions="bar" on form headers.
- Icons: @phosphor-icons/react, weight duotone by default; bold for caret, plus, check, x, dots; fill for star. In server components import from @phosphor-icons/react/ssr.
- This Next.js version differs from older ones: read apps/dashboard/AGENTS.md and node_modules/next/dist/docs before writing Next code.

## Backend and shared code rules

Accepted decisions in docs/decisions/ are rules. Read 0001, 0002, 0003 and 0004 in full before writing backend, shared or infrastructure code. In short:

- Money: paise as integers. BigInt for every amount on an invoice or credit note (lines, tax, totals), every payment and refund, contract values and totals across many documents (reports, ledgers); Int for every other amount on one document (a price; cart, order, quotation and booking lines, tax and totals). Never mix bigint and number in arithmetic; convert one side explicitly. JSON carries a whole number of paise; one serializer in apps/api/src/common converts bigint, including SUM() and COUNT() from raw SQL. Never floats.
- Times stored in UTC as Timestamptz(3), shown in IST. Calendar days (service date, invoice date, "today") are @db.Date holding the IST date, from the @clento/shared helpers, never UTC midnight. Every address, warehouse, staff, order and booking record has a city_id. Every query is scoped to the caller's company or staff record. Every error has the shared shape with a request id.
- Ids (0004): UUID primary keys (String @id @default(uuid()) @db.Uuid), never sequential ids in URLs. Readable numbers (ORD-000123) are a separate unique column from a sequence. Invoice and credit note numbers come from a counter row per series and financial year, UPDATE ... RETURNING in the invoice's transaction, never a sequence. The number format waits on the accountant (decision 6).
- Tables (0004): every table has id, createdAt, updatedAt. Prisma models PascalCase, fields camelCase; @@map/@map to snake_case tables and columns.
- Never delete or edit final records (0004): orders, bookings, payments, refunds, invoices, credit notes, stock movements, audit log. They change status; corrections are new records. Archive other records with archivedAt.
- Errors (0004): {"error":{"code","message","requestId","fields"?}}. code is stable UPPER_SNAKE_CASE, message is safe to show, fields only for validation. requestId equals the X-Request-Id header (accepted from the caller or generated) and is on every log line. No stack traces or SQL in responses. Built once in apps/api/src/common.
- Lists (0004): ?page= (from 1) and ?pageSize= (default 25, max 100); response {items, page, pageSize, total}. JSON times are UTC ISO 8601 strings; calendar days are YYYY-MM-DD IST dates.
- Prisma for schema, migrations and everyday queries. Raw SQL only through tagged $queryRaw (never string-built), for reports, row locks and location; each raw query gets a test against a real PostgreSQL.
- Races: one conditional write, never read-then-write (UPDATE ... WHERE available >= quantity; UPDATE ... WHERE status = 'offered'). Zero rows changed means refused.
- One Prisma schema file per module; a module touches only its own models; other modules call it only through its <module>.service.ts. Cross-module foreign keys are fine, cross-module queries are not.
- Migrations are committed SQL, backward compatible: add, switch the code, remove only in a later release.
- apps/api layout: src/main.ts, src/worker.ts, app.module.ts, worker.module.ts, common/, prisma/, outbox/, modules/<module>/ with <module>.module.ts (API side), <module>.worker.module.ts (worker side, only if needed), <module>.service.ts, admin/customer/staff controllers (only the groups it serves) and dto/. No queue processor on the API side, no route on the worker side.
- Outbox: write the event in the same transaction as the record. The relay checks the outbox every second (a setting; it rechecks at once when a batch was full) and claims rows with FOR UPDATE SKIP LOCKED; the BullMQ job id is <outbox-id>.<handler> (never ":", BullMQ rejects it; never a plain integer); a job that failed all attempts is retried with BullMQ's retry, not re-added (a failed job keeps its id, so a re-add is ignored), and after a set number of rounds the row is marked failed and an alert raised; a row is done only when its handler succeeds; handlers skip events already handled. Scheduled jobs and reminders are saved in PostgreSQL and rebuilt into BullMQ at worker start. The queue Redis is noeviction.
- Packages: @clento/shared and @clento/api-client, "private": true, depended on by name, built to dist with tsc. @clento/shared holds no React, React Native, DOM or Node-only code. @clento/api-client is generated from the committed apps/api/openapi.json; never edit it by hand.
- Types: API shapes come only from @clento/api-client. Apps keep their own view types; only the layer that calls the API (src/lib/data in the dashboard) imports API types, converts and maps.
- Routes first: a module's routes are written in docs/routes/<module>.md and agreed by all three developers before any screen depends on them. Build to the agreed file; change the file (and get it agreed) before changing a route. A Draft is not agreed.
- Secrets never in the repository; commit only .env.example with placeholders.
