# Clento Platform

Clento is a B2B commercial housekeeping platform for businesses in Hyderabad: hotels,
restaurants, offices, schools, colleges, hospitals and commercial buildings. Customers buy
cleaning products and book housekeeping services. The client's office team runs operations from
an admin dashboard. Housekeeping staff receive and complete jobs through a staff app.

This repository is a monorepo (npm workspaces). It holds the admin dashboard, the backend, the
shared code and both mobile apps. The public website is separate and lives in its own
repository.

## What is in this repo

| Path                                           | What                                                         | Status                               |
| ---------------------------------------------- | ------------------------------------------------------------ | ------------------------------------ |
| [`apps/dashboard`](apps/dashboard/README.md)   | Admin dashboard (web), Next.js 16                            | Screens built on mock data (phase 1) |
| [`apps/api`](apps/api/README.md)               | Backend: NestJS API and background workers                   | Starter done. No business module yet |
| [`apps/customer`](apps/customer/README.md)     | Customer app, React Native with Expo, Android and iOS        | README only. Phase 2, app starters   |
| [`apps/staff`](apps/staff/README.md)           | Staff (partner) app, React Native with Expo, Android and iOS | README only. Phase 2, app starters   |
| [`packages/shared`](packages/shared/README.md) | Money and IST date helpers shared by every app               | Started: money and IST date helpers  |
| `packages/api-client`                          | Typed API client generated from the API's OpenAPI file       | Not started. Phase 1, project setup  |
| `infra/terraform`                              | Terraform for staging, production and the recovery copy      | Not started. Phase 1, project setup  |

Paths for parts that are not started are agreed in
[decision 0002](docs/decisions/0002-repository-layout.md) and created during project setup.

Each mobile app is one Expo codebase that builds for both Android and iOS, so the two apps give
four store builds: customer app and staff app, each on the Play Store and the App Store.

## Getting started

Requirements: Node 24.23.0 (see `.nvmrc`) and npm 11. `engine-strict` is on, so `npm install`
fails on other versions. For the API, which needs the local database and Redis: Docker Desktop,
running.

```sh
npm install
npm run dev        # dashboard at http://localhost:3000
```

The dashboard runs on mock data. It needs no backend, database or secrets. See
[apps/dashboard/README.md](apps/dashboard/README.md).

| Command                  | What it does                                                          |
| ------------------------ | --------------------------------------------------------------------- |
| `npm run dev`            | Start the dashboard in development mode                               |
| `npm run dev:api`        | Start the API (port 3001) and the worker, rebuilt on save             |
| `npm run build`          | Build the shared packages, then the API, then the dashboard           |
| `npm run build:packages` | Build only the shared packages (`packages/*` to `dist`)               |
| `npm run lint`           | ESLint on every workspace that has it (dashboard, API)                |
| `npm run typecheck`      | TypeScript check of every workspace                                   |
| `npm run test`           | Tests of every workspace that has them                                |
| `npm run format`         | Prettier on the whole repository (rewrites files)                     |
| `npm run format:check`   | Prettier check without changing files (what CI runs)                  |
| `npm run db:up`          | Start local PostgreSQL and the cache and queue Redis (`compose.yaml`) |
| `npm run db:down`        | Stop them; data is kept                                               |
| `npm run db:reset`       | Stop them and **delete local data**, then start empty                 |

Run every command from the repository root. The API needs `apps/api/.env` (copy
`apps/api/.env.example`) and `npm run db:up`; see [apps/api/README.md](apps/api/README.md). The
mobile apps add `dev:customer` and `dev:staff` when they are created
([decision 0002](docs/decisions/0002-repository-layout.md)).

Local services listen only on `127.0.0.1`: PostgreSQL on 5432 and Redis on 6379 (cache) and 6380
(queues). If a port is taken, copy `.env.example` to `.env` and change it.

## Documentation

| Document                                                           | Read it for                                                                            |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| [docs/STATUS.md](docs/STATUS.md)                                   | **Start here.** Where the project stands, what is half done, what is next, handoff log |
| [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md)                 | What we build and for whom, client requirements, team, terms                           |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)                       | System design, repo layout, backend modules, data rules, AWS, failures                 |
| [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md)                           | The seven phases, every module, its steps and who builds, reviews, tests               |
| [docs/decisions/README.md](docs/decisions/README.md)               | Open decisions and the record of decisions made                                        |
| [CONTRIBUTING.md](CONTRIBUTING.md)                                 | Branches, pull requests, reviews, definition of done, code rules                       |
| [CLAUDE.md](CLAUDE.md)                                             | Rules for AI coding agents working in this repo                                        |
| [apps/dashboard/design/tokens.md](apps/dashboard/design/tokens.md) | Dashboard colours, shapes, type and icons                                              |

These documents follow the Clento Project Guide and Architecture, v3 draft (7 Dec 2026). If a
later version of the guide changes something, update the matching document in the same pull
request that acts on the change.

## Team

Three developers: Abin, Nehal and Ankith. Who builds, reviews and tests each module is in
[docs/BUILD_PLAN.md](docs/BUILD_PLAN.md).
