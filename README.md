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
| `infra/terraform`                              | Terraform for production and the recovery copy               | Not started. Phase 3B, production    |

Paths for parts that are not started are agreed in
[decision 0002](docs/decisions/0002-repository-layout.md) and created during project setup.

Each mobile app is one Expo codebase that builds for both Android and iOS, so the two apps give
four store builds: customer app and staff app, each on the Play Store and the App Store.

## Getting started

Requirements: Node 24.23.0 (see `.nvmrc`) and npm 11. `engine-strict` is on, so `npm install`
fails on other versions. For the API, which needs the local database and Redis: Docker Desktop,
running. The repository works the same on macOS and Windows; see
[Setting up a machine](#setting-up-a-machine) for a new laptop.

```sh
npm install
npm run dev        # dashboard at http://localhost:3000
```

The dashboard runs on mock data. It needs no backend, database or secrets. See
[apps/dashboard/README.md](apps/dashboard/README.md).

| Command                  | What it does                                                          |
| ------------------------ | --------------------------------------------------------------------- |
| `npm run dev`            | Build the shared packages, then start the dashboard                   |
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

## Setting up a machine

The same steps on macOS (Apple silicon or Intel) and Windows. Nothing in the repository is tied
to one system: scripts run through npm and Node, files use LF line endings (`.gitattributes`),
and `package-lock.json` already lists the native packages for both.

1. **Node 24.23.0 and npm 11.** Use a version manager that reads `.nvmrc`:
   - macOS: install [Homebrew](https://brew.sh), then `brew install fnm` (or nvm), then
     `fnm install` and `fnm use` in the repository folder.
   - Windows: fnm or nvm-windows, then the same.
   - Check with `node -v` (v24.23.0) and `npm -v` (11.x).
2. **Docker Desktop**, for PostgreSQL and Redis. On a Mac with Apple silicon, take the Apple
   silicon download; the images in `compose.yaml` run natively on it.
3. **Get the code:** `git clone`, then `npm ci` from the repository root. Use `npm ci`, not
   `npm install`, on a new machine: it installs exactly what the lockfile says.
4. **Local settings:** `cp apps/api/.env.example apps/api/.env`. The root `.env.example` is only
   for changing compose ports.
5. **Start and check:** `npm run db:up`, then `npm run typecheck`, `npm run test`,
   `npm run test:integration -w api`, and `npm run dev` or `npm run dev:api`.

Notes:

- **Never copy `node_modules` between machines.** It holds compiled packages for one system
  (for example Prisma's engine and Next.js's compiler). Copy or clone the source and run
  `npm ci` on each machine. The same goes for `dist`, `.next` and `apps/api/src/generated`.
- **Port 5432 already in use** (common on a Mac with Postgres.app or Homebrew PostgreSQL): stop
  that server, or set `POSTGRES_PORT` in a root `.env` and the same port in `DATABASE_URL` in
  `apps/api/.env`. The same applies to Redis on 6379 and 6380.
- **iOS builds** (phase 2 onwards) need Xcode from the Mac App Store, or a cloud build service
  ([decision 9](docs/decisions/README.md)).
- **Windows:** use Git Bash or PowerShell. The API tests handle the lower-case drive letter
  (`c:`) that some terminals report.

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
| [docs/brand/README.md](docs/brand/README.md)                       | The client's logo files and palette, and how to use them                               |

These documents follow the Clento Project Guide and Architecture, v3 draft (7 Dec 2026). If a
later version of the guide changes something, update the matching document in the same pull
request that acts on the change.

## Team

Three developers: Abin, Nehal and Ankith. Who builds, reviews and tests each module is in
[docs/BUILD_PLAN.md](docs/BUILD_PLAN.md).
