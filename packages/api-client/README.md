# @clento/api-client

The typed client for the Clento API, generated from the committed
[apps/api/openapi.json](../../apps/api/openapi.json)
([0002](../../docs/decisions/0002-repository-layout.md), rule 3).

- `src/generated/schema.ts` is written by [openapi-typescript](https://openapi-ts.dev) from the
  OpenAPI file at every build. It is not committed and never edited by hand.
- `src/index.ts` exports `createApiClient({ baseUrl })`, an
  [openapi-fetch](https://openapi-ts.dev/openapi-fetch/) client typed by those paths, and the
  schema types (`ApiSchemas['TeamMember']`, `ApiErrorBody`).
- Only the layer that calls the API imports it (`src/lib/data` in the dashboard). Pages and
  components use the app's own view types.

## When a route changes

1. Change the API, then run `npm run openapi` at the root (writes `apps/api/openapi.json`).
2. Run `npm run build -w @clento/api-client` (or `npm run build:packages`), so the dashboard sees
   the new types. `npm run typecheck` at the root does this first.

## Scripts (`npm run <script> -w @clento/api-client`)

| Script      | What it does                                          |
| ----------- | ----------------------------------------------------- |
| `generate`  | Write `src/generated/schema.ts` from the OpenAPI file |
| `build`     | Generate, then compile `src` to `dist`                |
| `dev`       | Generate, then rebuild on save                        |
| `typecheck` | Generate, then type-check without writing files       |
