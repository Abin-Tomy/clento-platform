# 0002. Repository layout and workspace names

- Status: Accepted
- Date: 2026-12-15
- Proposed by: Ankith. Accepted by: Abin, Nehal and Ankith, 2026-12-15

## Context

One repository holds the dashboard, the API, the shared code and both mobile apps. The root
`package.json` already declares the npm workspaces `apps/*` and `packages/*`. Only
`apps/dashboard` exists (package name `dashboard`; the root scripts call it with
`-w dashboard`). The guide fixes what goes in the repository but not the folder or package
names. They must be fixed before the API starter, because imports, scripts, CI paths and the
Docker build all depend on them.

## Options

1. **Short folder names by role:** `apps/api`, `apps/customer`, `apps/staff`.
2. **Suffixed names:** `apps/customer-app`, `apps/staff-app`, `apps/backend`. Longer, and the
   suffix says nothing the `apps/` folder does not already say.
3. **Split mobile into its own folder:** `mobile/customer`, `mobile/staff`. This needs another
   workspace glob, and it breaks the one rule "an app lives in `apps/`".

For package names: unscoped (`shared`), or scoped (`@clento/shared`).

## Decision

Option 1, with scoped names for every package that something else imports.

```
clento-platform/
├── apps/
│   ├── dashboard/       package "dashboard" (unchanged)
│   ├── api/             package "api": NestJS API and workers (see 0003)
│   ├── customer/        package "customer": Expo app, Android and iOS
│   └── staff/           package "staff": Expo app, Android and iOS
├── packages/
│   ├── shared/          package "@clento/shared"
│   └── api-client/      package "@clento/api-client" (generated, see below)
├── infra/
│   └── terraform/
│       ├── bootstrap/   state bucket and lock, applied once per AWS account
│       ├── modules/     network, database, redis, storage, service, edge, monitoring
│       └── envs/
│           ├── staging/
│           ├── production/
│           └── recovery/    Hyderabad copy, infrastructure stage B
├── tsconfig.base.json   shared compiler settings every workspace extends
└── docs/
```

Rules:

1. **Apps keep short names.** Nothing imports an app, so the names only appear in scripts
   (`npm run dev -w api`).
2. **Imported packages are scoped `@clento/*`,** and every `package.json` has
   `"private": true`. The scope cannot clash with public npm packages: an unscoped name like
   `shared` already exists on the public registry, and a broken workspace link could install that
   one instead. `private` stops anything being published by accident.
3. **Who owns the types:**
   - Types for what the API sends and receives come only from `@clento/api-client`, which is
     generated from the API's OpenAPI file. Never hand-edited.
   - `@clento/shared` holds what OpenAPI cannot carry: money helpers (paise in, rupees shown),
     time helpers (stored in UTC, shown in IST), and constants.
   - It holds no React, React Native, DOM or Node-only code.
   - **Apps keep their own view types.** The dashboard's `src/types` (and later each mobile
     app's) are shaped for the screens: rupees, display-ready figures. `@clento/api-client` types
     are used only in the layer that calls the API (`src/lib/data` in the dashboard). That layer
     converts paise to rupees and maps the API shape to the view type, so pages and components
     never import API types or see paise. Where a view type is exactly an API value, such as a
     status union, it may be taken from the generated client so the two cannot drift.
4. **Packages build to `dist`** with `tsc`, emitting JavaScript and type declarations. Every
   consumer (Next.js, NestJS, Expo's Metro) reads that without special settings. Each package
   looks like this:

   ```
   packages/shared/
   ├── package.json
   ├── tsconfig.json      extends ../../tsconfig.base.json; outDir dist, declarations on
   └── src/
       ├── index.ts       re-exports everything
       ├── money.ts       paiseToRupees, rupeesToPaise (rounds to a whole paisa)
       └── time.ts        UTC to IST display helpers
   ```

   ```json
   {
     "name": "@clento/shared",
     "private": true,
     "type": "module",
     "exports": {
       ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" }
     },
     "scripts": {
       "build": "tsc -p tsconfig.json",
       "dev": "tsc -p tsconfig.json --watch",
       "typecheck": "tsc --noEmit"
     }
   }
   ```

   - **Using it:** an app adds `"@clento/shared": "*"` to its dependencies (npm links the local
     folder) and imports it by name.
   - **Build order:** the root `build` names the packages first, then the apps, rather than
     relying on npm's workspace order (which would run `apps/*` before `packages/*`).
   - **Daily work:** when changing a package, run `npm run dev -w @clento/shared` in a second
     terminal so `dist` stays current. No extra build tool.
   - **`@clento/api-client`** works the same way, with one step before `tsc`: generate the code
     from the API's OpenAPI file. That file is committed at `apps/api/openapi.json`, and CI checks
     it matches the code, so every route change shows in the pull request diff.
   - **Module format, check at the API starter:** the packages are ESM (`"type": "module"`).
     NestJS has traditionally run as CommonJS; Node 24 can load ESM from CommonJS, but confirm it
     with the chosen NestJS version. If it causes trouble, the packages also emit CommonJS.
     **Checked 2026-12-15:** NestJS 12 is published only as ESM, so `apps/api` is ESM too and
     imports `@clento/shared` directly. The packages stay ESM-only.

5. **Root scripts.** One entry per app (`dev:api`, `dev:customer`, `dev:staff`), plus `db:up` to
   start the local PostgreSQL and Redis. `lint`, `build` and a new `typecheck` run across all
   workspaces. What `npm run dev` starts:

   | When                                             | `npm run dev` starts               |
   | ------------------------------------------------ | ---------------------------------- |
   | Until the dashboard calls the API                | The dashboard only, as today       |
   | From phase 2, when the first screen uses the API | Dashboard, API and worker together |
   - The mobile apps always start on their own (`dev:customer`, `dev:staff`), because Expo
     runs its own interactive terminal (QR code, reload keys).
   - The local database and Redis always start on their own (`db:up`) and stay running in the
     background.
   - Starting several processes from one command uses a small dev-only runner such as
     `concurrently`, added in phase 2 when `dev` first needs it.
     **Note 2026-12-15:** `apps/api` already uses `concurrently` in its own `dev` script, to run
     `tsc --watch`, the API and the worker together (as 0003 expects of `npm run dev -w api`).
     The root `dev` is unchanged.

6. **One root `tsconfig.base.json`** with the strict settings. Each workspace extends it and adds
   only what its framework needs. ESLint stays per workspace until the configs repeat enough to
   be worth a shared package.

## Consequences

- `apps/dashboard` keeps its package name and scripts. Nothing in it moves.
- Nothing in the dashboard changes now. When a module's API lands, only that module's
  `src/lib/data` files change: they call `@clento/api-client` instead of the mocks, convert and
  map to the existing view types, and the module's mock file is deleted. Pages, components and
  `src/types` keep working unchanged.
- Bundle identifiers for the two apps (for example `<client-domain>.customer`) depend on the
  client's domain and Apple and Google accounts. They are set in the app starters (phase 2).
- Terraform has three environment roots that share the same modules, so staging, production and
  the recovery copy really are built the same way. The recovery root is created only in stage B.
