# Project status

Where the project stands, what is half done and what comes next, so anyone can pick up where the
last person stopped.

- **Last updated:** 1 Jan 2027, by Ankith
- **Build phase:** 1, Foundation and dashboard (see [BUILD_PLAN.md](BUILD_PLAN.md))
- **Code at time of writing:** `58713cd` (pull request #8 merged: Login and roles, dashboard sign-in),
  plus the CI checks and the API image, not committed yet

## How to keep this file useful

- Update it in the same pull request as the work it describes. A pull request that finishes,
  starts or blocks something changes this file.
- Change the "Last updated" line and add an entry to the [handoff log](#handoff-log) at the end of
  every work session that leaves something half done.
- Say what is true in the code, not what is planned. Plans live in
  [BUILD_PLAN.md](BUILD_PLAN.md); decisions in [decisions/](decisions/README.md).
- Status words: **Done** (merged and tested locally by the third
  developer), **Partial** (some of it exists, see the
  notes), **Not started**, **Blocked** (say on what).

## Summary

The admin dashboard exists as a set of screens on mock data. It is **partially** complete: most
screens and forms work within a browser session, but nothing is saved, the newest work is not
reviewed, and most of what is left needs the backend. The backend has its
starter, Login and roles (built and reviewed) and the outbox; no other business module yet.
There is no mobile app project (the two app folders hold a README each) and no
environment beyond a developer's machine. The shared package (money and IST date helpers, with
tests) and the local PostgreSQL and Redis setup exist.

Order of work agreed for now:

1. **Project setup and environments** (Ankith): API starter, shared code, local PostgreSQL and
   Redis, CI checks, generated API client, outbox. There is no staging (dropped 22 Dec 2026).
2. **Start the backend**: Login and roles (Nehal) first, then the phase 2 modules.
3. **Refine the dashboard**: finish the missing screen work and switch each screen from mock data
   to the API as its module lands.

## Phase 1 modules

| Module                         | Owner  | Status      | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------ | ------ | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard completion           | Abin   | Partial     | Every screen and form is built on mock data; review, product photos, Firefox and Safari are left. See [the list for Abin](#for-abin-what-is-done-and-what-is-left)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Login and roles                | Nehal  | In progress | API side built on `dev-nehal` on the Draft route list's proposals ([docs/routes/login-and-roles.md](routes/login-and-roles.md), plus its "Additions to agree"): every route, the global AuthGuard, first migration, seed command, 77 new end-to-end and unit tests. Integration tests (27) pass against the local PostgreSQL and Redis, and a run of the real API passed every sign-in journey. Dashboard connected on `dev-nehal`, 21 Dec 2026, when `CLENTO_API_URL` is set: sign-in with the authenticator step and set-up, forgot and reset password, accept invite, route protection and token refresh, the shell's account and menu by permission, Settings (team, permissions, add city); a script drove every journey against the real API. Reviewed by Ankith, 22 Dec 2026. Not yet: the route list agreed, Abin's security check. Real SMS waits on DLT (fake sender until then). Email: fake by default, or `EMAIL_SENDER=smtp` (Gmail app password now, SES's SMTP endpoint later) |
| Project setup and environments | Ankith | In progress | Step 1 nearly done; see [Repository and environments](#repository-and-environments)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

### Dashboard completion steps

| Step                                                                        | Status      | Notes                                                                                                                                                                    |
| --------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Layout fixes: Overview chart height, rail on short screens, card heights | Built       | 23 Dec 2026 (Ankith, not committed, not reviewed), on top of `3bedba4` and `5ec4dc0`. Measured in Chrome at 12 window sizes, from 1024 to 2560 wide and 600 to 1300 tall |
| 2. Add staff, New contract and New ticket forms; booking details            | Built       | 23 Dec 2026 (Ankith, not committed, not reviewed), on sample data: the three forms, booking details, and the calendar and map views                                      |
| 3. Scale the sample data to demo size                                       | To confirm  | Enlarged in `6ab9dd4`. Abin decides whether it is demo size. 24 of 32 products still borrow another product's photo                                                      |
| 4. Test every screen in Chrome, Firefox and Safari                          | Partial     | Chrome done again on 23 Dec 2026 (Ankith), after the new screens. Edge at one size on 22 Dec. Firefox and Safari not tried                                               |
| 5. Review, then test locally                                                | Not started | Abin reviews what Ankith built, Nehal tests it                                                                                                                           |

#### For Abin: what is done and what is left

Written 23 Dec 2026. Ankith did part of this module, so please read this before starting on it.
Nothing below is committed or reviewed yet, and all of it runs on sample data: what someone creates
is lost on reload.

**Done**

- [x] Step 1, layout fixes. On short screens the side menu shows every item without scrolling, down
      to 600px tall. The two Overview columns end on the same line. On narrow windows (about 1024px)
      stacked cards keep their height and the page scrolls.
- [x] Step 2, missing pieces. Add staff, New contract and New ticket forms, and booking details
      opened from a card, a row, the calendar or the map.
- [x] Step 4, Chrome only. Every page and control tried, including keyboard and reduced motion.
- [x] Phones, not in the plan: every page works on a phone, upright or sideways, from 320px wide.
      Tried in Chrome's phone mode only, never on a real phone. The desktop layout is unchanged.
- [x] Not in the plan for phase 1: the Bookings calendar and map views, every remaining button, and
      animations across the dashboard. The full invoice list, draft invoices and the year picker were
      built early from phase 6.

**Left**

- [ ] Review the work above. Ankith built it, so Abin reviews and Nehal tests.
- [ ] Step 3, sample data. It now has 139 bookings, 957 orders, 60 customers, 32 products, 20 staff,
      18 tickets and 9 contracts: decide whether that is demo size.
- [ ] Step 3, product photos. 24 of the 32 products borrow another product's photo. Search
      `TODO(images)` in `apps/dashboard/src/mocks/products.ts`.
- [ ] Step 4, test every screen in Firefox and Safari, and on a real iPhone and Android phone.
- [ ] Step 5, fix what the review finds, then test locally.

**Also waiting on Abin, outside this module**

- [ ] Review project setup and environments (Nehal tests it).
- [ ] Security check of Login and roles. The plan also names Abin as its tester; Ankith already ran
      the end-to-end tests on 22 Dec 2026.
- [ ] Settle the open questions in the [Login and roles](routes/login-and-roles.md) routes with Nehal
      and Ankith.
- [ ] Before phase 2: answer the 11 open questions in
      [Catalog and stock](routes/catalog-and-stock.md).

**Leave for later**, because these need the backend or a decision: issuing invoices and their numbers
(decision 6), ticket photo previews, real maps, and saving anything for good.

If you have already started one of the step 2 forms, tell Ankith before merging: there would be two
versions of it.

## Repository and environments

| Item                                             | Status      | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| npm workspaces (`apps/*`, `packages/*`)          | Done        | Root `package.json`. Workspaces: `apps/dashboard`, `apps/api`, `packages/shared`, `packages/api-client`. `apps/customer` and `apps/staff` have no `package.json` yet                                                                                                                                                                                                                                                                                                                   |
| Node 24.23.0 and npm 11 pinned                   | Done        | `.nvmrc`, `engines`, `engine-strict=true` in `.npmrc`                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Prettier                                         | Done        | Root `.prettierrc`; `npm run format` and `npm run format:check`. The whole repository passes; CI enforces it                                                                                                                                                                                                                                                                                                                                                                           |
| ESLint                                           | Partial     | Dashboard (`apps/dashboard/eslint.config.mjs`) and API (`apps/api/eslint.config.js`: type-aware, no floating promises, bans `$queryRawUnsafe` and `$executeRawUnsafe`). Root `npm run lint` runs both. None for `packages/shared` yet                                                                                                                                                                                                                                                  |
| Line endings                                     | Done        | `.gitattributes`: `* text=auto eol=lf`                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Project docs                                     | Done        | README, CONTRIBUTING, `docs/`                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| TypeScript base config shared by workspaces      | Partial     | Root `tsconfig.base.json`; `packages/shared` and `apps/api` extend it. The dashboard does not yet (its own config passes `npm run typecheck`; switching it is a separate, tested change)                                                                                                                                                                                                                                                                                               |
| `packages/shared`                                | Partial     | `@clento/shared`: money (`rupeesToPaise`, `paiseToRupees`, `toPaiseNumber`, `MAX_INT_PAISE`) and IST time helpers (`istDateOf`, `istDayRange`, `shiftIstDate`), 10 tests passing ([README](../packages/shared/README.md)). `apps/api` depends on it; no app imports it yet                                                                                                                                                                                                             |
| `apps/api` (NestJS API and workers)              | Partial     | Starter done ([apps/api/README.md](../apps/api/README.md)): NestJS 12 (ESM), Prisma 7.10.1 with the `pg` adapter, Vitest, ESLint. Login and roles module and the first migration on `dev-nehal` (see Phase 1 modules). `apps/api/Dockerfile` (22 Dec 2026): one image for the API and the worker, and a `migrate` target with the Prisma CLI. `npm audit` flags `effect` (high), used only by the Prisma CLI to read its config, not by the running API; leave until Prisma updates it |
| Local PostgreSQL and Redis                       | Done        | `compose.yaml`: PostgreSQL 17, cache Redis (LRU) and queue Redis (`noeviction`, append-only), on 127.0.0.1. Started on Windows on 16 Dec 2026: all three healthy, and the API's `/health/ready` reports all three up. Each developer copies `apps/api/.env.example` to `apps/api/.env` once                                                                                                                                                                                            |
| Environment files                                | Done        | Root `.env.example` (compose ports and local database password), `apps/api/.env.example` (database and Redis URLs matching compose), `apps/dashboard/.env.example` (`CLENTO_API_URL`: unset for mock mode, set to use the Login and roles API)                                                                                                                                                                                                                                         |
| CI checks on pull requests                       | Partial     | `.github/workflows/ci.yml`, 22 Dec 2026, on pull requests to `master` and on `master`: format, lint, types, tests and OpenAPI; build; migrations, schema drift and integration tests; the API image built and started. Every job's commands pass in Linux containers from a clean copy. Not yet run on GitHub, nor set as required on `master`                                                                                                                                         |
| Root scripts                                     | Done        | `dev` (dashboard), `dev:api` (API and worker), `build` (packages, API, dashboard), `build:packages` (`@clento/shared`, then `@clento/api-client`), `lint`, `typecheck` and `test` (every workspace), `format:check`, `openapi`, `openapi:check`, `db:up`, `db:down`, `db:reset`                                                                                                                                                                                                        |
| Tests                                            | Partial     | `@clento/shared`: Node's test runner, 10 tests. `apps/api`: Vitest, 151 unit and end-to-end tests with fakes for the database and Redis, and 44 integration tests against a real PostgreSQL and Redis (`npm run test:integration -w api`). Dashboard: no automated tests in the repository; checked with throwaway browser scripts                                                                                                                                                     |
| OpenAPI file and generated `packages/api-client` | Partial     | `@nestjs/swagger` 12, decorators written by hand (no compiler plugin). `npm run openapi` writes the committed `apps/api/openapi.json` (health routes and the shared `ErrorBody` schema so far), `npm run openapi:check` fails when it is stale. `packages/api-client` started 21 Dec 2026 (Nehal): types from `openapi-typescript` and a client from `openapi-fetch`, generated into `src/generated` at every build (not committed). Ankith to review the choice                       |     |
| Outbox table and relay worker                    | Built       | 22 Dec 2026, `apps/api/src/outbox` ([how to use it](../apps/api/README.md#outbox)): events saved with their record, relay, recheck, retries, alert when it gives up; 10 integration tests on real PostgreSQL and Redis. BullMQ 6.9. First events: the invite and reset emails. Not reviewed (Abin)                                                                                                                                                                                     |
| Staging on AWS                                   | Dropped     | 22 Dec 2026. Modules are tested locally; see [decision 14](decisions/README.md)                                                                                                                                                                                                                                                                                                                                                                                                        |
| Production on AWS                                | Not started | Phase 3B, with deployment, backups and monitoring. Needs the client's AWS account and a price (decisions 2 and 8)                                                                                                                                                                                                                                                                                                                                                                      |
| Customer and staff apps (Expo)                   | Not started | Folders `apps/customer` and `apps/staff` hold a README each (features by phase, rules, how to create the project or move code in from an old repository). No `package.json`, so npm does not see them yet. Phase 2. Build and submission approach is open (decision 9)                                                                                                                                                                                                                 |

## Dashboard

Next.js 16 app in `apps/dashboard`. Every screen reads from `src/lib/data`, which reads typed
literals in `src/mocks`. The mock "today" is fixed at 2026-12-04 (`src/lib/data/today.ts`).
With `CLENTO_API_URL` set (API mode, [apps/dashboard/README.md](../apps/dashboard/README.md)),
sign-in, the shell's account and Settings use the Login and roles API instead; the rest stays
on mocks.

**How saves behave today** (in API mode, Settings changes are saved by the API; everything else
is as below). Nothing is persisted and nothing leaves the browser.

- **Session memory:** packing an order, stock adjustments, goods received, and new customers,
  bookings, orders, vendors, purchase orders, store stock, discounts, invitations and (in mock mode)
  the team are kept in `SessionProvider` (`src/components/session`). Every figure that
  depends on them (orders list, overview, inventory, products, rail badges) is recomputed so the
  screens agree. A reload restores the mock data.
- **Mock only:** in mock mode, sign-in goes straight to the dashboard. The revenue figures do not
  count orders made in the session.

### Screens

| Route                                                                                       | What works on mock data                                                                                                                                                                                                                                                                                                                                                                                                                         | Saves to                                             | Missing UI                                                    | Needs from the backend (module, phase)                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/login`                                                                                    | API mode: email and password, then the authenticator code (or a recovery code), or its set-up with recovery codes. Mock: straight in                                                                                                                                                                                                                                                                                                            | Session cookies (API)                                | —                                                             | Login and roles, 1 (connected). Also `/forgot-password`, `/reset-password`, `/accept-invite`                                                                                                            |
| `/overview`                                                                                 | Business figures, revenue and orders chart, low stock, staff on duty                                                                                                                                                                                                                                                                                                                                                                            | Reads session                                        | —                                                             | Overview, 6. Hidden at first release                                                                                                                                                                    |
| `/bookings`                                                                                 | Board, list, calendar (the day as a timeline) and map views, filters and search in the URL, booking details (`?b=`) from every view                                                                                                                                                                                                                                                                                                             | Reads session                                        | Real map tiles (drawn map)                                    | Services and bookings, 3A                                                                                                                                                                               |
| `/bookings/new`                                                                             | New booking form                                                                                                                                                                                                                                                                                                                                                                                                                                | Session memory                                       | —                                                             | Services and bookings, 3A                                                                                                                                                                               |
| `/assign-staff`                                                                             | Pick a booking, ranked candidates (people added in the session too), Pick for me and Auto-assign all (role, distance, rating, who is free), assign and notify, open in Google Maps                                                                                                                                                                                                                                                              | Session memory                                       | Real map (placeholder)                                        | Simple job assignment 3A; Job assignment 4; Staff location 4                                                                                                                                            |
| `/contracts`, `/contracts/[id]`, `/contracts/new`                                           | Contract list and summary, a page per contract (terms and status, contractor, sites, staff, key dates), new contract form                                                                                                                                                                                                                                                                                                                       | Session memory                                       | —                                                             | Contracts and daily records, 4. Hidden at first release                                                                                                                                                 |
| `/orders`                                                                                   | List with status tabs (Paid and Unpaid too), a payment type filter (COD, UPI, bank transfer, Razorpay), search, pagination, figures. Only UPI orders can be returned                                                                                                                                                                                                                                                                            | Reads session                                        | —                                                             | Orders and payments, 3A                                                                                                                                                                                 |
| `/orders/[id]`                                                                              | Order detail, pack and dispatch                                                                                                                                                                                                                                                                                                                                                                                                                 | Session memory                                       | —                                                             | Orders and payments, 3A; Delivery updates, 3A                                                                                                                                                           |
| `/orders/new`                                                                               | Create order form. Below the ₹3,000 minimum order a pop-up says how much is missing. Asks for the payment type; also answers a customer's stock request (`?request=`)                                                                                                                                                                                                                                                                           | Session memory                                       | Entering a discount code                                      | Orders and payments, 3A (must check the minimum too)                                                                                                                                                    |
| `/discounts`, `/discounts/new`                                                              | Coupon codes: name, tag, percentage, code, conditions and dates; switch on or off, edit, duplicate                                                                                                                                                                                                                                                                                                                                              | Session memory                                       | Codes are not applied to orders yet                           | No module yet; belongs with Orders and payments, 3A                                                                                                                                                     |
| `/products`                                                                                 | Product list and summary, available stock. Deliveries (`?view=deliveries`): who brings each delivery, with phone, vehicle and products                                                                                                                                                                                                                                                                                                          | Reads session                                        | —                                                             | Catalog and stock, 2. Delivery person: no routes yet                                                                                                                                                    |
| `/products/[id]`, `/products/new`                                                           | Product form with media uploader                                                                                                                                                                                                                                                                                                                                                                                                                | Session memory                                       | Real product photos (24 of 32 borrow another product's photo) | Catalog and stock, 2; S3 uploads                                                                                                                                                                        |
| `/inventory`                                                                                | Stock by location, low stock, adjust stock; Incoming orders: status, transit and tracking of what Clento ordered. Stock requests: what customers and stores asked for, to send or decline                                                                                                                                                                                                                                                       | Session memory                                       | —                                                             | Catalog and stock, 2 (adjustments logged with who and when). Purchase orders and stock requests: no routes yet                                                                                          |
| `/stores`, `/stores/[id]`, `/stores/[id]/add`                                               | Each shop's stock by batch and expiry, the stock requests it sent (send with a delivery person, or decline), stock added by barcode (scanner, camera or typed). A Store manager sees only their store, with restock suggestions and Request stock                                                                                                                                                                                               | Session memory; messages open in WhatsApp or mail    | —                                                             | No module yet: stores, batches and barcodes                                                                                                                                                             |
| `/vendors`, `/vendors/[id]`, `/vendors/new`, `/vendors/receipts/new`, `/vendors/orders/new` | Tabs: vendor details, goods received, purchase orders. A vendor's page has contact, terms, products and prices, purchase history, contracts and old bills (PDF). `/goods-received` and `/purchase-orders` redirect here                                                                                                                                                                                                                         | Session memory; bills stay in the tab                | —                                                             | Catalog and stock, 2 (suppliers, goods received). Purchase orders, contracts and bills: no routes yet                                                                                                   |
| `/customers`, `/customers/[id]`, `/customers/new`                                           | Customer list by type and industry, summary panel. A page per customer: business details by industry, suggested services and products with quantities, property (buildings, floors, rooms), cleaning tasks with photo checks, team with shifts and photos, materials and stock requests, complaints, daily, weekly and monthly reports. Each role sees only its parts (sales, calls, cleaning work). Add customer asks the industry's questions | Session memory; messages open in WhatsApp or mail    | —                                                             | Customers, 2. Sign-up questions, tasks, attendance and materials: proposed in `docs/routes/customers.md`, no routes yet                                                                                 |
| `/staff`, `/staff/[id]`, `/staff/new`                                                       | Two lists: Clento staff and customers' staff (enrolment, invitation, answer). A page per person: details, shifts with section and place, before and after photos (samples), attendance. Add staff form                                                                                                                                                                                                                                          | Session memory; invitations open in WhatsApp or mail | —                                                             | Staff and notifications, 3A; shifts from the customer app, photos from the staff app                                                                                                                    |
| `/live-map`                                                                                 | Everyone on duty on a real street map (OpenFreeMap), with the same people as a list: status tabs, search, call, job, place and minutes left. Drivers and staff on a trip move along real roads; Pause stops it. Needs the Staff permission                                                                                                                                                                                                      | Nothing                                              | —                                                             | Staff location, 4: positions from the staff app, pushed. Today they are samples (`src/mocks/livePositions.ts`), sped up 10 times                                                                        |
| `/complaints`, `/complaints/new`                                                            | Ticket board, reply, internal note, resolve (with undo), assign to me, new ticket form                                                                                                                                                                                                                                                                                                                                                          | Session memory                                       | Photo previews (placeholders)                                 | Complaints and support, 5. Hidden at first release                                                                                                                                                      |
| `/finance`, `/finance/invoices`, `/finance/invoices/new`                                    | Figures, revenue with a year picker, full invoice list, create an invoice as a draft                                                                                                                                                                                                                                                                                                                                                            | Session memory (drafts)                              | Issuing an invoice and its number (decision 6)                | Invoices and payments, 6; Business reports, 6. Hidden at first release                                                                                                                                  |
| `/settings`                                                                                 | Team (invite, change role, resend or cancel invite, reset two-step sign-in, remove; only the Super admin and Main admins give roles), View as this person (mock mode), role permissions, cities (add city)                                                                                                                                                                                                                                      | API (API mode); session memory (mock)                | Rename a city or change its status (route exists)             | Login and roles, 1 (connected). Inventory manager, Sales, Calls, a manager's store and the areas Stores, Discounts and the three customer parts are not in the API: see the proposals in the route list |
| `/dev/components`, `/dev/skeletons`                                                         | Developer galleries of components and loading states                                                                                                                                                                                                                                                                                                                                                                                            | —                                                    | —                                                             | Remove or block before production                                                                                                                                                                       |

Every admin route also has a loading skeleton, and the admin group has `error.tsx` and
`not-found.tsx`. Analytics is not in the menu until phase 7; `src/mocks/analytics.ts` still
supplies the monthly history behind the overview and finance charts.

### Cross-cutting dashboard gaps

- **Sign-in follows the Draft route list.** Email and password, then an authenticator code
  (open question 1's proposal), with the authenticator set-up, accept invite, forgot and reset
  password pages. If the agreement changes the flow, the screens change with it.
- **Session and route protection exist only in API mode.** `src/proxy.ts` sends anyone without a
  session to `/login` and refreshes tokens; in mock mode every route opens as before. Screens
  other than Settings still show mock data to every role, though the rail hides the items a
  role may not open.
- **Hiding screens at launch.** Overview, Finance, Contracts and Complaints must be hidden at the
  first release (phase 3B). No mechanism for this exists yet.
- **Multi-city.** The city switcher exists, but screens are not filtered by city.
- **Error reporting.** `error.tsx` and `global-error.tsx` do not report anywhere (Sentry is
  planned).
- **Maps.** `StaffMap` and `src/mocks/areas.ts` stand in for Google Maps and road distances. Live map
  uses OpenFreeMap with MapLibre: free and no key, but with no uptime promise (decision 15). If its
  streets do not load, the people still show.
- **Brand.** The dashboard uses the client's logo and palette ([docs/brand](brand/README.md)). Open:
  whether the client has a typeface (the kit names none; Ankith is asking).
- **Fixed date.** `TODAY` is fixed for deterministic mock renders; it becomes the request date
  when the API exists.
- **Money units (agreed 15 Dec 2026).** The dashboard works in rupees: its types, mocks, pages
  and `formatINR` all stay in rupees. The database and the API use paise
  ([0001](decisions/0001-database-access-layer.md)). When a `src/lib/data` function switches to
  the API, it converts in both directions with the `@clento/shared` money helpers: paise to rupees
  when reading, and rupees to paise (rounded to a whole paisa, never a plain `* 100`) before
  sending form values. Pages and components never see paise.

Search the code for `TODO(` to find each of these in place. The tags used are `api`, `auth`,
`overlays`, `maps`, `images`, `invoices`, `finance`, `staff`, `contracts`, `complaints`,
`cities`, `multi-city`, `seed` and `data`.

### Data layer to backend

When a backend module lands, the matching `src/lib/data` file switches from mocks to the
generated API client, keeping its function signatures so pages do not change. Files ending in
`Rules.ts` hold pure rules (filtering, counts, validation) that run in the browser too; decide per
file whether the rule moves to the API, stays in the dashboard, or moves to `packages/shared`.

| `src/lib/data` file                            | Backend module                          | Phase |
| ---------------------------------------------- | --------------------------------------- | ----- |
| `account.ts`, `session.ts`                     | Login and roles                         | 1     |
| `team.ts`, `teamRules.ts`                      | Login and roles                         | 1     |
| `products.ts`, `inventory.ts`, `rules.ts`      | Catalog and stock                       | 2     |
| `receipts.ts`, `receiptRules.ts`               | Catalog and stock                       | 2     |
| `customers.ts`, `customerRules.ts`             | Customers                               | 2     |
| `orders.ts`, `orderRules.ts`                   | Orders and payments                     | 3A    |
| `bookings.ts`, `bookingRules.ts`               | Services and bookings                   | 3A    |
| `staff.ts`, `notifications.ts`                 | Staff and notifications                 | 3A    |
| `assign.ts`, `assignRules.ts`                  | Job assignment, Staff location          | 3A, 4 |
| `contracts.ts`                                 | Contracts and daily records             | 4     |
| `complaints.ts`, `complaintRules.ts`           | Complaints and support                  | 5     |
| `finance.ts`, `revenue.ts`, `recordRevenue.ts` | Invoices and payments, Business reports | 6     |
| `overview.ts`, `nav.ts`                        | Overview (reads the other modules)      | 6     |
| `search.ts`, `searchIndex.ts`                  | Reads several modules                   | —     |
| `today.ts`                                     | Replaced by the request date            | —     |

Before a screen depends on a module, its routes are written down and agreed by all three
developers (see [CONTRIBUTING.md](../CONTRIBUTING.md#routes-first)).

## Next steps

### 1. Project setup and environments (Ankith, now)

From [BUILD_PLAN.md](BUILD_PLAN.md), phase 1. Decisions 1, 10 and 11 fix the database layer,
the folder names and the API layout. All three are **Accepted** by Abin, Nehal and Ankith:
[0001](decisions/0001-database-access-layer.md) (Prisma),
[0002](decisions/0002-repository-layout.md) (repository layout) and
[0003](decisions/0003-api-and-workers-layout.md) (API and workers). Build exactly to them; the
short form is in [CONTRIBUTING.md](../CONTRIBUTING.md#code-rules-for-every-workspace).

- [x] Accept 0001, database access layer (Prisma), 15 Dec 2026
- [x] Accept 0002, repository layout and workspace names, 15 Dec 2026
- [x] Accept 0003, API and workers layout, 15 Dec 2026 (job id separator corrected in the
      cross-check: BullMQ rejects `:`)
- [x] Accept [0004](decisions/0004-data-and-api-conventions.md), data and API conventions, 15 Dec
      2026 (`BigInt` for invoices, credit notes, payments and refunds; the invoice number format
      waits on the accountant, decision 6)
- [x] Folders and READMEs for `apps/customer` and `apps/staff`
- [ ] Move existing mobile app code in from the old repositories, if any, following each app's
      README, before those repositories are archived
- [x] Root `tsconfig.base.json`; `packages/shared` and `apps/api` extend it, and `apps/api` has its own ESLint config
- [x] `packages/shared` with money (paise) and time (UTC, shown in IST) helpers, tested
- [x] Format the three dashboard files that failed `npm run format:check`, 22 Dec 2026
- [x] `apps/api` starter: NestJS 12 (ESM), Prisma and its PostgreSQL adapter pinned to exactly
      7.10.1, TypeScript 5.9.3. Both entry points, config checked at start-up, the 0004 error
      shape with `X-Request-Id`, validation with field paths, JSON logs with the request id,
      the bigint serializer, both Redis clients, `/health`, `/health/ready`, the worker heartbeat
      and its health check command, route group prefixes. 31 tests; run and checked by hand
- [x] Run `npm run test:integration -w api` against the local services, 16 Dec 2026 (3 pass)
- [ ] Approve Prisma's install scripts or not ([decision 13](decisions/README.md)). In npm
      11.21 the check is only a warning and the scripts still run (they download the schema
      engine for the machine: Windows, macOS or Linux). A later npm will block unapproved
      scripts, so decide before CI. The command is `npm approve-scripts prisma @prisma/engines`
- [x] `apps/api/Dockerfile` (one image, two commands, plus a `migrate` target), 22 Dec 2026.
      `apps/api/scripts/check-image.sh` starts both from the image; CI runs it
- [x] Local PostgreSQL and Redis (two Redis instances: cache and queues), with a one-command start
      (`npm run db:up`). Started and checked on Windows, 16 Dec 2026
- [x] `.env.example` for the root (compose), the dashboard and `apps/api`; secrets never
      committed
- [ ] Set the four CI jobs as required checks on `master` in the GitHub settings, once they have
      run on a pull request
- [x] CI on every pull request, 22 Dec 2026: install (`npm ci`), Prettier check, lint, type-check, build,
      test, `prisma validate`, the migrations match the schema, and `apps/api/openapi.json`
      matches the code
- [x] Decide how the OpenAPI file is generated, 16 Dec 2026: `@nestjs/swagger` with
      `@ApiProperty` written by hand (no Nest CLI, so no Swagger plugin). Conventions in
      [apps/api/README.md](../apps/api/README.md#writing-code-here)
- [x] OpenAPI file from the API: `npm run openapi` writes `apps/api/openapi.json`;
      `npm run openapi:check` for CI
- [x] Generated `packages/api-client` from `apps/api/openapi.json`, 21 Dec 2026 (Nehal, needed for
      the dashboard sign-in): `openapi-typescript` and `openapi-fetch`. Ankith reviews the choice
- [x] Outbox table and the relay worker, 22 Dec 2026
- [x] Send the invite and reset emails through the outbox, 22 Dec 2026

### 2. Start the backend

- [x] Draft the Login and roles route list, 16 Dec 2026:
      [docs/routes/login-and-roles.md](routes/login-and-roles.md) (sign-in for all three apps,
      tokens, team, role permissions, cities, audit log, error codes, rate limits)
- [ ] Agree it (22 Dec 2026: we go on with the proposals as built; the three of us still discuss
      them, and any change is made in the file and the code then): Abin, Nehal and Ankith settle its 13 open questions, including the admin sign-in
      flow (question 1) and OTP while the cache Redis is down (question 2; proposed: refuse to
      send codes), then mark it Agreed
- [x] Nehal builds Login and roles on the API starter, on the Draft's proposals, 16 Dec 2026
      (`dev-nehal`; adjust before merging if the agreement changes an answer)
- [x] Run its integration tests against the local services, 16 Dec 2026 (27 pass)
- [x] Review (Ankith), 22 Dec 2026: 15 problems found, 14 fixed (see the handoff log)
- [x] Questions 12 (who may manage Owners) and 13 (the client's address behind the dashboard)
      built as proposed, 22 Dec 2026
- [x] Tested end to end, 22 Dec 2026 (Ankith): all three sign-ins, with the fake SMS sender (see the
      handoff log). Real SMS is left for later
- [ ] Security check (Abin)
- [x] Connect the dashboard: sign-in with the authenticator step, route protection, Settings,
      21 Dec 2026 (`dev-nehal`, on the Draft route list; see the handoff log)
- [x] Draft the phase 2 route lists, 22 Dec 2026: [Catalog and stock](routes/catalog-and-stock.md)
      (for Abin, 11 open questions) and [Customers](routes/customers.md) (for Nehal, 9)
- [ ] Agree both before those screens depend on them

### 3. Refine the dashboard

- [ ] Abin works through [what is left of Dashboard completion](#for-abin-what-is-done-and-what-is-left)
- [ ] Build what the screens table still lists as missing, as each backend module lands
- [ ] Switch each `src/lib/data` file to the API as its module is tested

## Blocked or waiting

| What                      | Waiting on                                                                           | Blocks                                                  |
| ------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| Phone OTP login           | SMS provider with DLT registration in the client's name                              | Login and roles, step 1                                 |
| Invite and reset emails   | An email sender; proposed Amazon SES on the client's AWS account, out of its sandbox | Login and roles, step 3 (admin invites, password reset) |
| Production on AWS         | Client's AWS account; AWS price for Mumbai                                           | Phase 3B                                                |
| Payments                  | Client's Razorpay account (test keys first)                                          | Orders and payments, 3A                                 |
| Push notifications, maps  | Client's Firebase and Google Maps accounts                                           | Phases 3A to 5                                          |
| App Store submission      | Apple Developer account (needs a D-U-N-S number)                                     | Phase 3B                                                |
| Dispatch flow and timings | Client's written confirmation                                                        | Phase 5                                                 |

## Handoff log

Newest first. One entry per work session that leaves something half done.

```
YYYY-MM-DD · Name · branch
Did:     what changed
Left:    what is half done, and where
Next:    the next concrete step
Watch:   anything surprising, risky or easy to break
```

**2027-01-01 · Ankith · `dev-ankith`** (Live map)
Did: `/live-map` under People, on sample positions, and a Live map button on a staff member's page.
New dependency `maplibre-gl`, loaded only on that page.
Left: review, Firefox and Safari. Positions come with Staff location (phase 4).
Next: choose the map service for production (decision 15).
Watch: a second version of a Live map and of the store page was seen on a developer's screen and is
not in any pushed branch: find it before both are merged.

**2027-01-01 · Ankith · `dev-ankith`** (Payment types, stock requests, deliveries, sales and calls roles)
Did: eight changes from the client, on sample data. Orders: Paid tab, payment type filter, and only
UPI orders can be returned. Products: Deliveries, with the delivery person's details. Vendors:
contracts on each vendor's page. Add staff: Bed setting. Stock requests come from customers and
stores and are sent or declined; nobody here asks them to restock any more (Send intimation and
Remind customer are gone). New roles Sales and Calls, and three parts of the customer pages
(sales, calls, cleaning work) in Role permissions; the menu, pages, search and notifications follow.
Left: review, Firefox and Safari. Nothing here has a route yet: see the 1 Jan 2027 proposals in
`docs/routes/login-and-roles.md` and `docs/routes/catalog-and-stock.md`.
Next: the three developers agree those proposals.
Watch: the role checks only hide things in the browser; the API must refuse the data too. Bank
transfer and Razorpay orders cannot be returned either, because the client said UPI only: confirm.

**2027-01-01 · Ankith · `dev-ankith`** (Everything about each customer)

- Did: a page per customer, `/customers/[id]`, with eight tabs: business details, suggestions,
  property, cleaning tasks, team, materials, complaints and reports. The details are the questions
  the customer app will ask at sign-up, and they change with the industry. Suggestions turn the
  answers into services with a crew size and products with monthly quantities, and fill in an order
  or a message. Customers can be filtered by industry and by who is low on materials, which also
  shows in the notifications. Dialogs taller than the window now scroll on a computer.
  Team has the customer's shifts (section, site, status, photos) and a before and after gallery,
  and Cleaning tasks has a gallery too; the staff page uses the same parts (`ShiftTable.tsx`,
  `WorkPhotos.tsx`). The before and after pictures are now stock photos instead of drawings, two
  pairs per kind of place (sources in `apps/dashboard/design/tokens.md`).
- Left: nothing committed or reviewed. All sample data, lost on reload: the customer app does not
  exist, so nothing comes from it yet. The 60 sample businesses' answers are made up. Checked in
  Chrome only.
- Next: agree the sign-up questions and the new customer app features (`docs/routes/customers.md`,
  Proposed, 1 Jan 2027), and have Clento correct the suggestion rates.
- Watch: the questions live in one list, `src/lib/data/industryRules.ts`, and the rates in
  `suggestRules.ts` (one floor cleaner for every 6,000 sq ft, and so on). The rates are our starting
  guesses, not the client's figures. Property, suggestions and materials all count from the answers.

**2026-12-31 · Ankith · `dev-ankith`** (The client's 14 changes to the dashboard)

- Did: the silver logo in the menu, and it opens Overview; the menu in groups; Stores with barcode
  scanning and intimations; Discounts; a page per contract; roles given only by the Super admin and
  Main admins, with Inventory manager and Store manager; the ₹3,000 minimum order; Vendors in place
  of Goods received, with purchase history and PDF bills; incoming orders and tracking in Inventory;
  automatic assigning; a page per staff member; customers' staff with invitations. Then the menu
  respaced (Overview alone, four named categories, Finance under Sales & finance) and the sample
  Super admin renamed Clento Admin.
- Left: nothing committed or reviewed. All on sample data, lost on reload. Messages are not sent by
  the dashboard: they open in WhatsApp or mail, written, to send by hand. Discount codes are not
  applied to orders. Sample orders under ₹3,000 stay as they were.
- Next: agree the proposals in `docs/routes/login-and-roles.md` (Proposed, 31 Dec 2026), then add
  stores, purchase orders and discounts to the route lists before anyone builds them.
- Watch: the API does not have the new roles and areas, and still lets other roles with Settings
  change a role: until it follows, the stricter rule is only in the dashboard. A Store manager has
  no Overview; their first page is their store (`homeOf` in `src/config/nav.ts`). The camera needs
  https or localhost. New packages: `@zxing/browser` and `@zxing/library`, loaded only when the
  camera is opened.

**2026-12-31 · Ankith · `dev-ankith`** (Vercel settings for the dashboard)

- Did: `apps/dashboard/vercel.json`, for deploying the dashboard with the Vercel CLI. Its install
  and build commands were run in a clean copy of the repository and pass.
- Left: deployed with the CLI by Ankith since. Only the dashboard: the API and workers do not run there.
- Next: link the project from the repository root, with Root Directory `apps/dashboard`.
- Watch: deploy from the repository root, because the build needs `packages/` and
  `apps/api/openapi.json`. Sign-in is off, so the production address is open to anyone.

**2026-12-31 · Ankith · `dev-ankith`** (Every screen size)

- Did: went through every dashboard page from 320px to 2560px wide. Upright tablets and half-screen
  windows (up to 979px) now get the touch layout, two cards across. On small laptops and tablets on their side, details
  open in a sheet from the right instead of far below the list, and no table hides columns
  sideways. Touch screens of any size get 44px controls. Very wide monitors stop at 2160px.
  Rules: `apps/dashboard/design/tokens.md`, Screen sizes.
- Left: nothing committed or reviewed. Checked in Chrome at set sizes with simulated touch, not on
  real tablets or phones, and not in Safari or Firefox.
- Next: try it on a real iPad and an Android tablet.
- Watch: the phone layout's limit moved from 768px to 980px. It is written twice, in `globals.css`
  and `src/lib/use-phone.ts`; change both.

**2026-12-31 · Ankith · `dev-ankith`** (Sign-in switched off for the client's preview)

- Did: `SIGN_IN_ENABLED` in `apps/dashboard/src/config/access.ts` is `false`, because the client
  needs the dashboard without the login page for now. Every visitor gets the dashboard with full
  access; the sign-in pages redirect to it and Sign out is hidden.
- Left: temporary. Nothing committed or reviewed.
- Next: set it back to `true` when the client is done, and before any real data is shown.
- Watch: while it is off the dashboard ignores `CLENTO_API_URL` and shows sample data only, so
  API mode cannot be tested. Anyone with the link can open the dashboard.

**2026-12-29 · Ankith · `dev-ankith`** (Phones and a full check)

- Did: went through every dashboard page and form on phone sizes by touch and fixed what was off:
  the page moved 6px sideways behind every sheet, Record receipt did not go to its first error,
  status chips jumped between lines in lists, cramped product variant and stock fields, the
  bookings map opened with its chosen area cut off, tabs under 44px, text under 11px. Then ran the
  whole system in API mode against a fresh database: sign-in, two-step set-up, recovery codes,
  invite, roles, permissions, cities, token refresh, password reset, sign-out and lockout all work.
- Left: nothing committed or reviewed. Checked in Chrome's phone emulation only: not yet on a real
  phone, in Safari or in Firefox. These browser checks are not automated tests in the repository.
- Next: try sign-in, one form and Assign staff on a real iPhone and a real Android phone.
- Watch: a new list column with a status chip takes `phone: 'foot'` or `'end'`, not `'plain'`.
  `npm audit` reports 4 high findings, all from mysql2 inside the Prisma CLI, which we do not use
  (PostgreSQL only); the offered fix is a breaking Prisma upgrade.

**2026-12-29 · Ankith · `dev-ankith`** (Dark theme)

- Did: a dark theme for every dashboard screen, with a toggle in the top bar (in the phone menu,
  under Settings). The new theme opens out of the toggle as a circle. Light is the
  default for everyone, whatever their computer is set to; dark is kept per browser.
- Left: nothing committed or reviewed. Checked in Chrome only, in mock mode: not yet in Firefox,
  Safari, on a real phone or in API mode.
- Next: review it with the brand kit change below, which it builds on.
- Watch: `bg-white` and `text-white` on ink no longer follow the theme. Use the role tokens
  (tokens.md, Light and dark theme), also when merging a branch started before this.

**2026-12-29 · Ankith · `dev-ankith`** (Client's brand kit)

- Did: added the client's logo files, palette and rules in [docs/brand](brand/README.md). The
  dashboard now has the real logo (login, menu, phone menu, browser tab, phone home screen) and
  the kit's blues, silver and navy in place of lavender and violet, illustrations included.
- Left: nothing committed or reviewed. The kit covers neither status colours nor a typeface. Agreed:
  our status colours stay, and the wordmark is white on dark surfaces.
- Next: Ankith asks the client whether they have a typeface. Plus Jakarta Sans stays until then.
- Watch: colour tokens were renamed (lavender is sky, violet is slate, pale is frost, cream is
  silver-soft, graphite-2 is navy; tokens.md, Colour). A branch still using an old name builds
  without an error and shows no colour. The pictures in `design/screens` keep the old colours.

**2026-12-23 · Ankith · `dev-ankith`** (Dashboard on phones)

- Did: every dashboard page works on phones (`apps/dashboard/design/tokens.md`, Phones): a menu
  drawer, tables as cards, side panels and dialogs as bottom sheets, Save in a bar at the bottom.
  Checked in Chrome's phone mode at 320, 360, 390 and 430px wide and sideways, by touch: menu,
  sheets, search, filters, forms, assigning staff, adjusting stock, receiving goods, tickets.
- Fixed: on a slow device, opening or closing a booking on the board could cut its animation short
  and log an error (`BookingDetail.tsx`). This was there on desktop too.
- Left: nothing committed or reviewed. Not tried on a real phone, or in Safari or Firefox.
- Next: open it on an iPhone and an Android phone, in Safari first: the drawer, the bottom sheets
  with the keyboard open, and the bar at the bottom.
- Watch: a new table column needs a `phone` place, and a new side panel goes in `SidePanel`. Fix a
  phone with a `phone:` class, not by changing the desktop one.

**2026-12-23 · Ankith · `dev-ankith`** (Dashboard buttons and motion)

- Did: every control on the dashboard now does something, on sample data. New: Add staff, New
  contract and New ticket forms; booking details; Bookings calendar and map; the full invoice list,
  draft invoices and the year picker (pulled forward from phase 6, sample data only). Assignments,
  tickets, products, staff, contracts and draft invoices join the session, so the other screens
  follow them. A session record has its own page (`SessionOrder.tsx`, `SessionProduct.tsx`).
- Did: one motion system (`apps/dashboard/design/tokens.md`, Motion; `globals.css`;
  `components/ui/Presence.tsx` for things that leave). Tested in Chrome, on the built app: every
  control clicked on every page, every form with errors and a save, keyboard, Back, reduced motion
  and three window sizes. API mode: the build and the sign-in guard only.
- Fixed: an old error toast stayed on screen after a successful save.
- Fixed (layout, step 1): the rail hid menu items below about 770px tall; stacked cards were cut off
  at 1024px wide (the Complaints conversation had no height at all); the Overview columns ended up to
  336px apart. The low stock card now lists the products on tall screens.
- Left: Nothing committed or reviewed. Issuing invoices, complaint photos and the planned Settings
  tabs still wait for the backend. Firefox and Safari not tried.
- Next: Abin reviews this instead of building the same forms, then the dashboard is tested in
  Firefox and Safari.
- Watch: everything made in a session is lost on reload. A page for a record that may be from the
  session must not call `notFound()` on the server: the 404 reloads the page and loses the session.
  Mount a dialog that exists only while open inside `ModalPresence`, or it cannot fade out.

**2026-12-22 · Ankith · `dev-ankith`** (Phase 1 test)

- Did: Tested phase 1 with the real API, worker, PostgreSQL and Redis on temporary databases. 37
  checks over the API: customer and staff phone sign-in (fake SMS), refresh, sign-out, lockout,
  recovery codes, roles, cities, audit log, nothing secret in the logs. 63 checks in Chrome:
  sign-in, authenticator set-up, invites, roles, permissions, removing people, password reset,
  Remember me, closing the tab, the Back button and an API outage. Also the unit and integration
  tests, both builds, the Docker image and every dashboard screen on sample data.
- Fixed: a toast covered the Save button of the bar at the bottom of Settings and the product form,
  and stayed while the mouse was over it. Toasts now sit above that bar (`Toast.tsx`,
  `ActionBar.tsx`).
- Fixed: `openapi`, `openapi:check` and `db:seed` rebuilt `dist` and crashed a running
  `npm run dev:api`. They now compile to `apps/api/build`. `npm run build` still replaces `dist`.
  `next dev` no longer prints server action arguments, which showed passwords (`next.config.ts`).
- Moved: the full invoice list, the create invoice form and the year picker, to phase 6.
- Left: Nothing committed. Buttons that do nothing yet: Add staff, New contract, New ticket; booking
  cards and rows do not open. 24 sample products borrow another product's photo. Firefox and Safari not tried.
- Decided: Abin builds those forms and the booking details in phase 1; they do not move to later phases.
- Next: Abin finishes the dashboard, reviews project setup and does the security check. Then phase
  1 closes.

**2026-12-22 · Ankith · `dev-ankith`** (Owners, client address, outbox)

- Did: Only the Super admin and Owners manage Owners and role permissions (`OWNER_ONLY`); Settings
  disables those controls for everyone else. The dashboard sends the API the person's address with
  `DASHBOARD_PROXY_SECRET`, so sign-in limits count each person. The outbox
  (`apps/api/src/outbox`, migration `20261222120000_outbox`).
  Fixed the "Encountered a script tag" console error after sign-in
  (`apps/dashboard/src/components/session/InlineScript.tsx`). The sign-in, invite, forgot and reset
  password forms use `method="post"`, so submitting one before the page is ready no longer puts the
  password or email in the address.
  The invite and reset emails now go through the outbox (`auth.worker.module.ts`): retried, and a
  repeated email carries the same link.
- Checked: 151 unit and end-to-end tests, 44 integration tests, both login fixes in Chrome, and
  the API and worker started from the Docker image.
- Left: Nothing committed.
- Decided: No staging environment at all, and the client does no testing: the three of us test
  each module locally and the whole journey before a release ([decision 14](decisions/README.md)).
- Also: Drafted the phase 2 route lists, [Catalog and stock](routes/catalog-and-stock.md) and
  [Customers](routes/customers.md), from the dashboard's screens and the accepted decisions. No
  code. Each open question has a proposal.
- Next: Abin reviews the outbox and the emails on it. All three settle the open questions in the two
  drafts. Phase 2 starts only when Ankith says so, after phase 1 is closed.
- Watch: Invite and reset emails need the worker running (`npm run dev:api` starts both; `dev:main`
  alone sends none), and their links are in the worker's log. Run `npm install` and
  `npm run db:migrate -w api`. For API mode, add the same
  `DASHBOARD_PROXY_SECRET` to `apps/api/.env` and `apps/dashboard/.env.local` (see both
  `.env.example` files); without it everything works, but the API sees one address. Behind
  CloudFront and a load balancer, set `TRUSTED_PROXY_HOPS=2` in both apps, or limits per address
  count the wrong address. `npm install` crashed with `reading 'location'` in a terminal whose
  path began with a lower-case `c:`; from `C:` it works.

**2026-12-22 · Ankith · `dev-ankith`** (Login and roles review)

- Did: Reviewed pull request #8 and fixed 14 of the 15 problems found. Dashboard: accepting an
  invite showed "expired" instead of the authenticator set-up; a crafted `?next=` could open
  another site after sign-in; a short API outage signed people out; saving permissions undid
  another admin's change; `npm run dev` failed on a fresh clone (it now builds the packages
  first). API: guesses sent at once passed the password and authenticator limits; changing a
  password had no limit; older reset links and open challenges survived a reset; a removed
  permission could stay cached for 5 minutes; invite tokens could reach the logs; changes to one
  member or invite at the same moment could undo each other; `null` names gave a 500; staging and
  production start only with a real `DASHBOARD_URL`.
- Checked: 135 unit and end-to-end tests, 32 integration tests, and the invite, permissions,
  outage and `?next=` fixes in Chrome against the real API.
- Left: Nothing committed. The shared address limit (question 13) and who may manage Owners
  (question 12) wait for the team.
- Next: Settle those two, then Abin's security check. Then the outbox.
- Watch: `POST /v1/admin/me/password` can now answer `SIGN_IN_LOCKED` (429).

**2026-12-22 · Ankith · `dev-ankith`**

- Did: CI (`.github/workflows/ci.yml`, four jobs, no secrets), `apps/api/Dockerfile` with the root
  `.dockerignore`, `apps/api/scripts/check-image.sh`, and `npm run db:check -w api` (fails when a
  Prisma schema change has no migration). Formatted the three dashboard files that failed Prettier.
- Did: the dashboard's `typecheck` runs `next typegen` first. On a fresh clone it failed
  (`Cannot find name 'PageProps'`) until `next dev` or `next build` had run once.
- Decided: go on with the Login and roles proposals as built, subject to change. No staging for now.
- Left: Nothing committed. The workflow has not run on GitHub yet.
- Next: Open the pull request, then make the four jobs required on `master`. Then the review of
  Login and roles, and the outbox.
- Watch: The image leaves out optional npm packages (that is what drops the Prisma CLI) and copies
  `@node-rs/argon2`'s compiled part back. A new package with a compiled optional part needs the
  same line in the Dockerfile. When the Node version changes, change `.nvmrc` and the Dockerfile
  together. New workspaces need their `package.json` copied in the Dockerfile.

**2026-12-21 · Nehal · `dev-nehal`** (Super admin hand-over)

- Did: `npm run db:seed -w api -- --replace-super-admin` (`seed-auth.ts`): archives the current
  Super admin, ends their sessions and creates a new one from `SEED_SUPER_ADMIN_*` in one
  transaction, audited as `seed.super_admin_replaced` and `seed.super_admin_created` (with
  `replaces`). Refuses the same email, an email an active admin or a pending invite has, and
  combining it with `--reset-*`. Creating the Super admin now also refuses an email with a
  pending invite. Two new tests in `test/auth/seed.spec.ts` (126 pass); tried against a scratch
  PostgreSQL. README and route list question 11 updated.
- Did: `/login` does not remember the email: the field starts empty every time.
- Did: without Remember me, closing the browser signs out: `clento_rt` has no expiry (the browser
  drops it on close) and the proxy sends anyone without it to `/login`, even with a leftover
  access cookie. With Remember me, `clento_rt` and the new `clento_keep` marker last the session
  (7 days), and the proxy keeps that choice when it refreshes.
- Did: closing the dashboard tab signs out unless Remember me was ticked
  (`src/components/session/TabSession.tsx`, `tabMarker.ts`): a tab that did not come through a
  sign-in page asks the other open dashboard tabs (BroadcastChannel); if none answers and the
  session is not remembered, it signs out (session revoked at the API) and opens `/login`. The
  page stays hidden until that is decided. A link opened in a new tab keeps working while another
  dashboard tab is open. In `next dev` only, re-running the dev server asks for sign-in again
  (`clento_dev_run` cookie checked by the proxy); production restarts and deploys sign nobody out.
  Checked in headless Chrome against a scratch API and database (7 checks).
- Did: the browser's Back button from the first dashboard page of a sign-in asks "You'll be
  signed out" (`src/components/session/BackGuard.tsx`): Stay signed in goes forward again,
  Continue signs out. Back between dashboard pages, links and in-app buttons are unchanged.
  Sign-out now replaces the page in history (`redirect('/login', RedirectType.replace)`), so Back
  does not return to it. Checked in headless Chrome against a mock-mode build.
- Next: agree question 11 with the route list.

**2026-12-21 · Nehal · `dev-nehal`**

- Did: Connected the dashboard to Login and roles. `packages/api-client` (`@clento/api-client`):
  types generated by `openapi-typescript` from `apps/api/openapi.json` into `src/generated` at
  every build (gitignored), and an `openapi-fetch` client; `build:packages` builds it. In the
  dashboard, `CLENTO_API_URL` switches between mock mode (unset: as before, no sign-in) and API
  mode. API mode: tokens in httpOnly cookies on the Next server (`src/lib/data/api`);
  `src/proxy.ts` sends anyone without a session to `/login?next=` and refreshes expired access
  tokens; server actions in `src/lib/data/actions` for every sign-in step and Settings change;
  `account.ts` and `team.ts` read `/v1/admin/me`, team, permissions and cities. New pages:
  authenticator step and set-up (QR code via `qrcode`, ten recovery codes), `/forgot-password`,
  `/reset-password`, `/accept-invite`, and `/session-ended` (clears cookies when the API ends a
  session mid-render). Settings: invite, change role, resend and cancel invites, reset two-step
  sign-in, remove (no Undo now: removal ends sessions), save permissions, add city. The rail
  hides items by permission (`area` in `src/config/nav.ts`); Settings shows a notice without
  `settings`.
- Tested: typecheck, lint and both builds (mock: pages static as before; API mode: admin pages
  dynamic). A script drove the built dashboard against the real API on a scratch database
  (dropped afterwards): sign-in, set-up, code and recovery-code sign-in, `?next` (and `//`
  refused), refresh in the proxy (four parallel requests on one refresh token), every Settings
  action and its API refusals, invite acceptance, a revoked session mid-render, password reset,
  sign-out revoking the session. All passed. Not yet looked at in a browser.
- Left: Nothing committed. Renaming a city or changing its status has a route but no UI yet.
  Members with several cities show the first (the screen offers one or all, question 9).
- Also: `EMAIL_SENDER=smtp` sends real invite and reset emails through any SMTP server
  (`SmtpEmailSender` with `nodemailer`, settings `SMTP_*` and `EMAIL_FROM` in
  `apps/api/.env.example`), so invites can go out through Gmail with an app password. Fake stays
  the default. The route list's SES plan still fits: SES has an SMTP endpoint. Six new tests.
- Also: Sign-in failures (wrong password or code, too many attempts with the wait from
  `Retry-After`, account disabled, server not reachable) open a centred popup
  (`SignInAlert.tsx`, on the shared `Modal`); form mistakes stay under the field.
- Next: Look over the new screens in a browser; Ankith reviews the api-client generator choice.
- Watch: Set `CLENTO_API_URL` at build time and run time (Next decides static pages at build).
  Refreshes for one token share one call within one server process (`refresh.ts`), because the
  API revokes a session on refresh-token reuse; several dashboard servers will need sticky
  sessions or a shared store. Passwords now need 12 characters on the sign-in form too.

**2026-12-16 · Nehal · `dev-nehal`**

- Did: Built Login and roles in `apps/api/src/modules/auth` on the Draft route list's proposals.
  Phone OTP for the customer and staff apps; admin email and password then an authenticator code,
  with set-up, ten recovery codes, invites and password reset; sessions with 15-minute access
  tokens and rotating refresh tokens (a reused one revokes the session); the global `AuthGuard` in
  `src/common/auth` (deny by default, `@RequirePermission`, `@AnyAdmin`, `@OwnerOrSuperAdmin`,
  `@CurrentUser`); team, role permissions, cities and the audit log routes; `AuthService` and
  `AuditService` for other modules. Rate limits in the cache Redis; OTP refused while it is down.
  helmet, `Cache-Control: no-store` on `/v1`, tokens kept out of logged URLs. First migration
  (`prisma/migrations/20261216120000_auth_init`): the auth tables, Hyderabad live, the default
  permissions, a trigger that makes the audit log final. `npm run db:seed -w api` creates the
  Super admin. `openapi.json` regenerated (37 new routes). Tests: 118 pass (77 new end-to-end and
  unit tests with in-memory fakes in `test/fakes`); integration tests written in
  `test/integration/auth.spec.ts`.
- Left: Nothing committed. The route list is still a Draft; the build's extra choices are listed
  in its "Additions to agree".
- Also: Docker installed; `db:up`, the migration and the seed ran. Integration tests: 27 pass. The
  first run caught two gaps in the in-memory fake (it threw where Prisma rejects; a test mixed two
  clocks), both fixed. `prisma migrate dev` reports the schema and migration in sync, after writing
  the admin email index's predicate the way PostgreSQL stores it. A run of the real API passed
  every journey (customer OTP, refresh reuse, Super admin set-up, Settings reads).
- Next: Open the agreement pull request for the route list. Then split the code into small pull requests
  (schema and seed; crypto, config and guard; phone sign-in; admin sign-in; settings routes).
- Watch: Prisma's `partialIndexes` preview feature is on (`schema.prisma`) for the admin email and
  pending invite rules. `config.ts` now requires `JWT_SECRET`, `TOKEN_HASH_KEY` and
  `TOTP_ENCRYPTION_KEY` (32+ characters, all different) for the API and the worker: copy the new
  lines from `apps/api/.env.example` into your `apps/api/.env`. Staging and production refuse the
  `local-only-` placeholders, and production refuses the fake SMS and email senders. Every route
  is now closed unless marked: a new controller needs `@Public()` or an admin rule. Integration
  tests use a separate `clento_test` database that `test/integration/global-setup.ts` creates and
  migrates. Invite and reset emails are sent from the request for now; move them to the outbox
  when it exists.

**2026-12-16 · Ankith · `dev-ankith`**

- Did: Started the local services for the first time (`npm run db:up`, Windows): PostgreSQL and
  both Redis instances healthy. `npm run test:integration -w api` passes (3 tests), and the API
  started against them answers `/health/ready` with all three up. The integration test no longer
  adds a second, misleading error (`reading '$disconnect'`) when settings are missing.
- Also: Set up `@nestjs/swagger` (12.1.3) and the OpenAPI export. `src/openapi.ts` builds the
  real `AppModule` with placeholder settings (nothing connects) and writes `apps/api/openapi.json`
  (`npm run openapi`; `--check` for CI). The shared error shape is the `ErrorBody` schema, a 500
  with it is on every route, and `@ApiErrorResponse` documents a route's other errors. Operation
  ids are `<controller><Method>` (`adminBookingsList`). The health routes are the worked example;
  conventions in the API README. Kept `tsc` rather than the Nest CLI (its Swagger plugin
  brings TypeScript 6 and a generated metadata file for Vitest); instead a test fails on any DTO
  property without `@ApiProperty`. 10 new tests (41 in all).
- Also: Drafted the Login and roles route list for Nehal,
  [docs/routes/login-and-roles.md](routes/login-and-roles.md), and started
  [docs/routes/](routes/README.md) for every module's route list (Draft, then Agreed). It has 11
  open questions, each with a proposal; the main ones are admin sign-in (email, password and an
  authenticator code, no SMS), OTP while the cache Redis is down (refuse to send), session
  lengths, and permissions applying at once. CONTRIBUTING, CLAUDE.md, ARCHITECTURE and the API
  README now point at `docs/routes`.
- Left: Nothing half done. None of today's work is committed. `packages/api-client` not started.
  The route list is a Draft.
- Next: Abin, Nehal and Ankith review the route list and settle its open questions in its pull
  request, then mark it Agreed. Then Nehal starts Login and roles from it.
- Watch: Admin invites and password resets need an email sender (route list question 7;
  proposed SES, whose sandbox must be lifted early). The route list moves the dashboard to UUID
  city ids with `code` for `'hyderabad'`, and to `allCities` and `cityIds` in place of `access`
  (its Dashboard mapping section). The integration tests fail with "DATABASE_URL is required" until `apps/api/.env` exists:
  copy it from `apps/api/.env.example` once per machine. `dev-nehal` is still at `ecc3a9a`, from
  before the API starter; bring it up to date from `master` before starting. Real SMS is blocked
  on DLT registration, so build OTP sending behind an interface with a fake sender for local use
  and tests. A DTO property without `@ApiProperty` would drop out of `openapi.json` (there is no
  compiler plugin); `test/openapi-properties.spec.ts` reads `src/` and fails on one, for every
  class in `dto/` or `*.dto.ts`, with `@ApiSchema`, or with a validation decorator. `npm install <pkg> -w api` crashes inside npm 11.21
  ("Cannot read properties of null (reading 'location')") without changing anything; use
  `--workspace=apps/api` instead.

**2026-12-15 (night) · Ankith · `dev-ankith`**

- Did: Login is full screen (no card; the panel's wave edge stretches with the screen height).
  Dashboard polish pass, checked at 1536x744 (1920 wide at 125% scaling) and 1920x930: the rail's
  active tab slides between items, pages fade in, buttons and overview figure cards have press
  and hover motion (design/tokens.md, Motion). Fixes: the closed rail scrolls the active tab
  into view (Finance was washed out by the edge fade on short screens); fields and list controls
  inside cards have a hairline; form section headings have 14px to the first label; Inventory and
  Contracts search placeholders no longer truncate; Complaints tabs fit, and scrolling tab rows
  fade at the edge; the low stock illustration is no longer clipped by the card corner; the
  disabled "Assign and notify" button is readable; white avatars have a hairline.
- Left: Nothing committed.
- Also: The Overview fits one screen from about 730px tall (hero and stat tiles tighten up to
  840px tall, components/overview/frame.ts); the hero illustration stays inside its card.
  Collapsing and expanding the rail eases the page to its new width (360ms, with the rail).
- Also: Rail toggle: the page now really eases to its new width (the margin transition had
  been overridden by the ScrollArea's own `transition`, so it jumped); 400ms ease-in-out for
  rail and page. Rail spacing: rows and group labels flex with the screen height (Rail.tsx);
  open rail swaps labels for separators up to 860px tall; closed icons 22px.
- Also: Rail has no expand or collapse button now: hover peeks the closed rail over the page, the
  logo (or the [ key) pins or collapses it (Rail.tsx usePeek, RailLogoToggle). Pill tabs (Tabs.tsx)
  and the Settings menu slide an ink pill to the selected tab; the Settings menu keeps one width.
- Also: The (admin) loading.tsx no longer shows a generic "Loading" card: it picks the page's own
  skeleton from the URL (components/skeletons/RouteLoading.tsx). Keep its route table in step when
  a route or its skeleton is added. Rail separators sit under the sliding tab.
- Next: Check the motion on a real browser at 100% and 125% scaling.
- Watch: `.rail-tab` relies on z-index -1 painting in the rail's stacking context. Do not make
  `.rail-item` (or its `li`/`ul`) a stacking context (no isolate, z-index, opacity or
  transform on them), or the tab will cover the icons.

**2026-12-15 (late evening) · Ankith · `dev-ankith`**

- Did: Built the `apps/api` starter (project setup step 1). NestJS 12, which is published only
  as ES modules, so the API is ESM like `@clento/shared` (this settles the module-format check
  in 0002 rule 4). Prisma 7.10.1 with `@prisma/adapter-pg`; Vitest 4; ESLint 9. Both entry
  points; config checked at start-up; the 0004 error shape and `X-Request-Id` on every
  response, including unknown routes, malformed JSON and oversized bodies; validation errors with
  field paths; JSON logs with the request id and secret headers removed; the bigint serializer;
  the cache and queue Redis clients (the worker never gets the cache one); `/health`,
  `/health/ready`; the worker heartbeat and `dist/worker-health.js`. Root `build`, `lint`,
  `typecheck` and `test` now include the API, and `npm run dev:api` starts it. All pass; I also
  ran both processes by hand.
- Left: Nothing committed. Integration tests not run (Docker Desktop off). No Dockerfile yet.
- Next: Run `npm run db:up` and `npm run test:integration -w api`. Then step 2: CI and the
  OpenAPI file and generated client. Nehal can start Login and roles on the starter once its
  routes are agreed.
- Also: Brought every doc up to date with the starter (README, CONTRIBUTING, CLAUDE.md,
  ARCHITECTURE, PROJECT_CONTEXT, 0002 notes, decisions, a README for `packages/shared`), and
  opened decision 13 (npm install scripts and the audit advisory). Checked the repository for
  macOS: the lockfile lists the macOS native packages, scripts are cross-platform, files are LF,
  and `npm ci` accepts the lockfile. README now has "Setting up a machine" for macOS and Windows.
- Watch: Tests go through `apps/api/scripts/vitest.mjs`, because Vitest breaks on Windows when
  the terminal reports a lower-case drive (`c:\`). npm 11.21 warns that Prisma's install scripts
  are not approved, but still runs them (see the checklist and decision 13). `npm audit` flags `effect` through the Prisma CLI only. The Nest CLI is
  not installed (it brings TypeScript 6); `tsc` builds the app.

**2026-12-15 (evening) · Ankith · `dev-ankith`**

- Did: The team accepted 0004, choosing `BigInt` for invoice and payment amounts (extended to
  credit notes, refunds and invoice lines, which can be as large). Its rules are now in
  CLAUDE.md, CONTRIBUTING.md and ARCHITECTURE.md, and 0001's clarifications record the money
  change. Added `apps/customer` and `apps/staff` with a README each; no `package.json` yet, so
  npm, lint, typecheck and tests are unchanged and pass.
- Left: Nothing committed. Invoice number format deferred (decision 6).
- Next: The `apps/api` starter (NestJS, Prisma 7.10.1 pinned, request id and error filter per
  0004, `/health`, the two entry points). Move any existing mobile code in from the old
  repositories before archiving them.
- Watch: Archive the old mobile repositories rather than deleting them: copying files here does
  not bring their git history.

**2026-12-15 (afternoon) · Ankith · `dev-ankith`**

- Did: Cross-checked every doc. Corrected 0003: BullMQ rejects `:` in job ids, so the id is now
  `<outbox-id>.<handler>`, and failed jobs are retried, not re-added. Clarified 0001's money
  split (per document `Int`, across documents `BigInt`). Drafted 0004 (data and API
  conventions) as Proposed. Started project setup step 1: `tsconfig.base.json`,
  `@clento/shared` with tests, `compose.yaml`, root `.env.example`, root scripts, a dashboard
  `typecheck` script. Build, lint, typecheck and tests pass.
- Left: `compose.yaml` not yet started (Docker Desktop was not running). Nothing committed.
- Next: The team accepts 0004. Then the `apps/api` starter (NestJS, Prisma 7.10.1 pinned,
  request id and error filter per 0004, `/health`, the two entry points).
- Watch: Do not `npm install prisma` without a version: npm's `latest` tag is an 8.0 release
  candidate. TypeScript's `latest` is 7.x; stay on 5.9.3, which the dashboard, NestJS and Prisma
  tooling use.

**2026-12-15 (morning) · Ankith · `dev-ankith`**

- Did: Wrote the project docs (README, CONTRIBUTING, `docs/`), including this status file.
  Drafted decisions 0001 (Prisma), 0002 (repository layout) and 0003 (API and workers layout) as
  Proposed. All three accepted 0001, 0002 and 0003 (0003 with the outbox job id rule added), and
  their rules were copied into CONTRIBUTING.md, CLAUDE.md and ARCHITECTURE.md. Agreed that the
  dashboard stays in rupees and converts in `src/lib/data`.
- Left: Docs not yet merged to `master`.
- Also agreed: the outbox relay checks for new rows every second (added to 0003).
- Next: Project setup step 1: `tsconfig.base.json`, `packages/shared`, the `apps/api` starter
  and local PostgreSQL and Redis, built to 0001 to 0003.
- Watch: `apps/dashboard/design/screens/Downloads - Shortcut.lnk` is a stray Windows shortcut
  committed to the repo; remove it in its own small pull request.
