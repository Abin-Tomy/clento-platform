# Clento Admin Dashboard

Admin web dashboard for Clento, a B2B commercial housekeeping platform.
Built with Next.js (App Router), TypeScript, Tailwind CSS v4 and Phosphor icons.
It runs on mock data, served through `src/lib/data`, except Login and roles, which can use the
API (below).

Run from the repo root: `npm install`, then `npm run dev` (http://localhost:3000).
Other commands from the root: `npm run build`, `npm run lint`, `npm run format`.

## Mock mode and API mode

> **Sign-in is switched off for now** (31 Dec 2026, for the client's preview):
> `SIGN_IN_ENABLED` in `src/config/access.ts` is `false`. Everyone goes straight to the dashboard
> with full access, on mock data, and `CLENTO_API_URL` is ignored. Set it to `true` to work in
> API mode, and before the dashboard is used with real data.

- **Mock mode** (default, `CLENTO_API_URL` unset): every screen reads `src/mocks`, there is no
  sign-in, and the sign-in form goes straight to the dashboard.
- **API mode** (`CLENTO_API_URL` in `apps/dashboard/.env.local`, see `.env.example`): sign-in,
  the account in the shell and Settings use the Login and roles API
  ([docs/routes/login-and-roles.md](../../docs/routes/login-and-roles.md)). Other screens still
  read mocks until their module's API exists.

To run API mode locally: `npm run db:up`, `npm run db:seed -w api` (once: the Super admin from
`apps/api/.env`), `npm run dev:api`, then `npm run dev` with `CLENTO_API_URL` set. The first
sign-in sets up an authenticator app. Invite and reset emails are written to the
`npm run dev:api` log by the worker (the fake sender), with their links.

Set `DASHBOARD_PROXY_SECRET` to the same value in `apps/dashboard/.env.local` and `apps/api/.env`, so
the API counts sign-in attempts for each person's address, not the dashboard server's
(`src/lib/data/api/clientAddress.ts`). It is optional locally and required on staging and
production.

How it fits together:

| Piece                                         | What it does                                                                                                                                                                                                                                                           |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/data/api/client.ts`                  | The typed client from `@clento/api-client`, the bearer token from the cookie, `ApiFailure`. Only `src/lib/data` imports API types                                                                                                                                      |
| `src/lib/data/api/session.ts`                 | Cookie names and options: `clento_at` (access token), `clento_rt` (refresh token), `clento_ch` (sign-in challenge), `clento_keep` (Remember me). All httpOnly. Without Remember me `clento_rt` ends when the browser closes, and the proxy asks for sign-in without it |
| `src/proxy.ts`                                | Sends anyone without a session to `/login?next=…`; when the access cookie has expired, refreshes the pair (`src/lib/data/api/refresh.ts`)                                                                                                                              |
| `src/lib/data/actions/auth.ts`, `settings.ts` | Server actions: sign-in steps, sign-out, password reset, invites; Settings changes (answered as the API would in mock mode)                                                                                                                                            |
| `src/app/session-ended`                       | Clears the cookies when the API ends a session while a page renders (pages cannot change cookies), then opens `/login?reason=expired`                                                                                                                                  |
| `account.ts`, `team.ts`, `invites.ts`         | Map API shapes to `src/types` (city ids become UUIDs; `allCities` and `cityIds` become `access`)                                                                                                                                                                       |

- **Refreshes share one call.** The API revokes a session when a retired refresh token is reused,
  and a page load sends several requests at once, so `refresh.ts` lets requests on the same token
  share one refresh and keeps its answer for 30 seconds. That works within one server process;
  running several dashboard servers needs sticky sessions or a shared store there.
- **Menu by permission.** The rail hides items whose area (`area` in `src/config/nav.ts`) the
  admin does not have. Settings shows a notice to admins without `settings`; the API refuses
  them anyway.

Design reference: `apps/dashboard/design/` (`tokens.md` is the visual source of truth).
