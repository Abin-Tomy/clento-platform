# Login and roles: routes

- Status: **Draft**, for agreement by Abin, Nehal and Ankith (see [How a route list moves](README.md#how-a-route-list-moves))
- Drafted: 2026-12-16, by Ankith, for Nehal
- Builds: Nehal. Reviews: Ankith. Tests: Abin ([BUILD_PLAN.md](../BUILD_PLAN.md), phase 1)
- Module: `apps/api/src/modules/auth` (the folder name is part of this draft)

The module owns users, sessions, roles, role permissions, cities and the audit log
([ARCHITECTURE.md](../ARCHITECTURE.md#modules)). It serves sign-in for all three apps, the
dashboard's Settings screen (team, role permissions, cities) and the account shown in the
dashboard shell.

**Settle the [open questions](#open-questions) first.** Each has a proposed answer, and the
routes below are written as if the proposals are accepted.

**Built on the proposals, 16 Dec 2026 (Nehal, `dev-nehal`).** Every route below exists in
`apps/api/src/modules/auth` and `apps/api/openapi.json`, with end-to-end tests in
`apps/api/test/auth`. If the agreement changes an answer, the code changes before it is merged.
The build adds the points in [Additions to agree](#additions-to-agree); settle them with the open
questions.

**22 Dec 2026:** we go on with the proposals as built, while the three of us discuss them. They can
still change; a change is made here first, then in the code. The status stays Draft until then.

## Contents

- [Who signs in, and how](#who-signs-in-and-how)
- [Tokens and sessions](#tokens-and-sessions)
- [Roles and permissions](#roles-and-permissions)
- [Routes](#routes): [customer app](#customer-app-v1customer), [staff app](#staff-app-v1staff),
  [admin sign-in](#admin-sign-in-v1adminauth), [admin account](#admin-account-v1adminme),
  [team](#team-v1adminteam), [role permissions](#role-permissions-v1adminroles),
  [cities](#cities-v1admincities), [audit log](#audit-log-v1adminaudit-log)
- [Error codes](#error-codes)
- [Rate limits](#rate-limits)
- [What other modules get](#what-other-modules-get)
- [Dashboard mapping](#dashboard-mapping)
- [Open questions](#open-questions)
- [Additions to agree](#additions-to-agree)
- [Notes for building it](#notes-for-building-it)

## Who signs in, and how

| Who                 | App          | Route group    | Signs in with                                      | Account created by                                                 |
| ------------------- | ------------ | -------------- | -------------------------------------------------- | ------------------------------------------------------------------ |
| Customer (business) | Customer app | `/v1/customer` | Phone OTP                                          | Themselves, at their first OTP sign-in ("customers register", MVP) |
| Staff member        | Staff app    | `/v1/staff`    | Phone OTP                                          | The office team (Staff module, phase 3A); a seed command before it |
| Office team (admin) | Dashboard    | `/v1/admin`    | Email and password, then an authenticator app code | An Owner's invite; the one Super admin by a seed command           |

- **Phone numbers** are Indian mobile numbers, sent and returned as E.164 (`+919876543210`). The
  API accepts `9876543210`, `09876543210` and `+91 98765 43210` and stores the E.164 form.
- **One phone number can hold one customer account and one staff account.** They are separate
  users with separate sessions; signing in to one app never opens the other.
- **A staff OTP is sent only to the number of an active staff user.** For any other number the
  route answers exactly as if it had sent one (no SMS is sent), so the route cannot be used to
  find out who is staff.

## Tokens and sessions

- **Access token:** a signed JWT, valid **15 minutes**, sent as `Authorization: Bearer <token>`.
  Claims: `sub` (user id), `role`, `group` (`admin`, `customer` or `staff`), `sid` (session id),
  `iat`, `exp`. Nothing else: company, city access and permissions are looked up per request
  (see [Roles and permissions](#roles-and-permissions)).
- **Refresh token:** an opaque random string, returned once in the sign-in response and stored
  only as a hash. Each refresh returns a new pair and retires the old refresh token. **Using a
  retired refresh token revokes the whole session**: it means the token was copied.
- **Session lifetime** (open question 3): customer and staff apps 90 days from the last refresh;
  admins 12 hours, or 7 days with "Remember me".
- **Every request** checks that the session is not revoked and the user is active and not
  archived. Disabling or archiving a user, a password reset and a 2FA reset revoke their
  sessions, so their next request fails with `UNAUTHENTICATED` and the refresh fails too.
- **Where tokens are kept:**
  - Customer and staff apps: the refresh token in the phone's secure storage
    (`expo-secure-store`), the access token in memory.
  - Dashboard: the Next.js server keeps both tokens in its own `httpOnly`, `Secure`,
    `SameSite=Lax` cookies and calls the API with the bearer token from `src/lib/data`. The
    browser never sees a token, and the API sets no cookies, so it needs no CSRF protection.
- **When an access token expires,** the API answers `401 UNAUTHENTICATED`. The app refreshes
  once and repeats the request; if the refresh fails, it signs the person out. Apps refresh only
  on the code `UNAUTHENTICATED`, never on the sign-in routes' own 401 codes.

Every sign-in route returns the same token body:

```json
{
  "accessToken": "eyJhbGciOi…",
  "accessTokenExpiresAt": "2026-12-16T05:15:00.000Z",
  "refreshToken": "rt_3q2…",
  "refreshTokenExpiresAt": "2027-03-16T05:00:00.000Z"
}
```

## Roles and permissions

| Role          | Group    | Notes                                                                                             |
| ------------- | -------- | ------------------------------------------------------------------------------------------------- |
| `customer`    | customer | Limited to their own company (Customers module, phase 2)                                          |
| `staff`       | staff    | Limited to their own jobs. Delivery work is a field on the staff record, not a role (question 6)  |
| `super-admin` | admin    | Exactly one. Every permission, every city. Cannot be invited, changed or archived through the API |
| `owner`       | admin    | At least one at all times. Always keeps `settings`                                                |
| `operations`  | admin    | Permissions from the matrix                                                                       |
| `store`       | admin    | Permissions from the matrix                                                                       |
| `finance`     | admin    | Permissions from the matrix                                                                       |

- **Permission areas** (fixed list, matching the Settings matrix): `orders`, `products`,
  `inventory`, `bookings`, `customers`, `staff`, `contracts`, `complaints`, `finance`,
  `settings`. Each admin role has each area on or off.
- **Every admin route declares one area**; a request from a role without it gets
  `403 FORBIDDEN`. Routes in this file need `settings`, except sign-in, `/v1/admin/me` and
  reading the cities list, which every admin may use.
- **City access:** each admin has access to all cities or to a list of cities. Records that
  carry a `cityId` are limited to those cities, and other modules apply it through this module's
  service. Customer and staff access follows their company or staff record, not this setting.
- **Changes apply at once** (question 4): permissions and city access are read per request,
  cached and cleared when they change, so they are not in the token.

## Routes

Columns: **Auth** is who may call it (`none` means no token). **Area** is the permission an
admin needs. Each section notes which screen or app uses the routes.

### Customer app (`/v1/customer`)

| Method | Path                           | Auth     | Purpose                                                        |
| ------ | ------------------------------ | -------- | -------------------------------------------------------------- |
| POST   | `/v1/customer/auth/otp`        | none     | Send a sign-in code by SMS                                     |
| POST   | `/v1/customer/auth/otp/verify` | none     | Check the code; sign in, creating the account on first sign-in |
| POST   | `/v1/customer/auth/refresh`    | none     | New token pair from a refresh token                            |
| POST   | `/v1/customer/auth/logout`     | customer | End this session                                               |
| GET    | `/v1/customer/me`              | customer | The signed-in customer                                         |
| PATCH  | `/v1/customer/me`              | customer | Change their name or email                                     |
| GET    | `/v1/customer/cities`          | customer | Live cities, for choosing an address's city                    |

**POST `/v1/customer/auth/otp`** `{ "phone": "+919876543210" }` → `202`
`{ "resendAfterSeconds": 60, "expiresInSeconds": 300 }`. Errors: `OTP_RATE_LIMITED` (429, with
`Retry-After`), `OTP_UNAVAILABLE` (503).

**POST `/v1/customer/auth/otp/verify`** `{ "phone": "+919876543210", "code": "482913" }` → `200`
token body plus `"isNewUser": true | false`. A new user goes to the company set-up screens
(Customers module, phase 2). Errors: `OTP_INVALID` (401), `OTP_EXPIRED` (401),
`OTP_RATE_LIMITED` (429), `ACCOUNT_DISABLED` (403).

**POST `/v1/customer/auth/refresh`** `{ "refreshToken": "rt_…" }` → `200` token body. Errors:
`REFRESH_INVALID` (401). The same shape applies to `/v1/staff/auth/refresh` and
`/v1/admin/auth/refresh`; a refresh token works only in the group that issued it.

**POST `/v1/customer/auth/logout`** → `204`. Revokes the current session. Same for staff and
admin.

**GET `/v1/customer/me`** → `200`
`{ "id", "phone", "name": string | null, "email": string | null, "createdAt" }`. The company
comes from the Customers module's own routes.

**PATCH `/v1/customer/me`** `{ "name"?: string, "email"?: string | null }` → `200`, as GET.

**GET `/v1/customer/cities`** → `200` `{ "items": [City] }` with live cities only (a short
fixed list, so not paged). `City` is defined under [Cities](#cities-v1admincities).

### Staff app (`/v1/staff`)

| Method | Path                        | Auth  | Purpose                                   |
| ------ | --------------------------- | ----- | ----------------------------------------- |
| POST   | `/v1/staff/auth/otp`        | none  | Send a sign-in code, to active staff only |
| POST   | `/v1/staff/auth/otp/verify` | none  | Check the code; sign in                   |
| POST   | `/v1/staff/auth/refresh`    | none  | New token pair from a refresh token       |
| POST   | `/v1/staff/auth/logout`     | staff | End this session                          |
| GET    | `/v1/staff/me`              | staff | The signed-in staff user                  |

Request and response bodies match the customer routes, with these differences:

- `otp/verify` never creates an account and has no `isNewUser`. A number that is not an active
  staff user gets `OTP_INVALID`, the same as a wrong code.
- `GET /v1/staff/me` → `{ "id", "phone", "name", "cityId" }`. Availability, attendance and the
  delivery flag come from the Staff module (phase 3A).

### Admin sign-in (`/v1/admin/auth`)

Used by `/login` in the dashboard (`LoginForm.tsx`, `TODO(auth)`) and the invite and
password-reset pages, which the dashboard does not have yet.

| Method | Path                                    | Auth  | Purpose                                                          |
| ------ | --------------------------------------- | ----- | ---------------------------------------------------------------- |
| POST   | `/v1/admin/auth/login`                  | none  | Check email and password; start the second step                  |
| POST   | `/v1/admin/auth/totp`                   | none  | Finish sign-in with an authenticator or recovery code            |
| POST   | `/v1/admin/auth/totp/setup`             | none  | Get a new authenticator secret (first sign-in, or after a reset) |
| POST   | `/v1/admin/auth/totp/setup/confirm`     | none  | Confirm the authenticator; sign in; get recovery codes           |
| GET    | `/v1/admin/auth/invites/{token}`        | none  | Show an invite: email, role, who sent it                         |
| POST   | `/v1/admin/auth/invites/{token}/accept` | none  | Set name and password; continue to authenticator set-up          |
| POST   | `/v1/admin/auth/password-reset`         | none  | Email a reset link                                               |
| POST   | `/v1/admin/auth/password-reset/confirm` | none  | Set a new password from the link                                 |
| POST   | `/v1/admin/auth/refresh`                | none  | New token pair from a refresh token                              |
| POST   | `/v1/admin/auth/logout`                 | admin | End this session                                                 |

**Sign-in is two steps.** The first step returns a short-lived `challengeToken` (5 minutes, one
use) that only the second step accepts:

1. **POST `/v1/admin/auth/login`** `{ "email", "password", "remember": boolean }` → `200`
   `{ "challengeToken", "next": "totp" | "totp-setup" }`. `totp-setup` when the person has no
   authenticator yet (just invited, or their 2FA was reset). Errors: `INVALID_CREDENTIALS`
   (401, the same for an unknown email and a wrong password), `SIGN_IN_LOCKED` (429, with
   `Retry-After`), `ACCOUNT_DISABLED` (403).
2. **POST `/v1/admin/auth/totp`** `{ "challengeToken", "code" }` or
   `{ "challengeToken", "recoveryCode" }` → `200` token body. A recovery code works once.
   Errors: `TOTP_INVALID` (401), `CHALLENGE_INVALID` (401, expired or used),
   `SIGN_IN_LOCKED` (429).

**Authenticator set-up**, when `next` is `totp-setup`:

- **POST `/v1/admin/auth/totp/setup`** `{ "challengeToken" }` → `200`
  `{ "secret": "JBSWY3DP…", "otpauthUrl": "otpauth://totp/Clento:priya%40clento.in?secret=…&issuer=Clento" }`.
  The dashboard shows the URL as a QR code and the secret for typing in.
- **POST `/v1/admin/auth/totp/setup/confirm`** `{ "challengeToken", "code" }` → `200` token body
  plus `"recoveryCodes": ["7KQ2-M9XD", …]` (10 codes, shown once). Errors: `TOTP_INVALID`,
  `CHALLENGE_INVALID`.

**Invites.** An Owner invites someone by email from Settings ([Team](#team-v1adminteam)). The
email holds a link to the dashboard with a one-time token, valid 7 days. The worker sends it just
after the answer (the outbox), and tries again if the email provider is down.

- **GET `/v1/admin/auth/invites/{token}`** → `200`
  `{ "email", "role", "invitedBy": { "name" }, "expiresAt" }`. Errors: `INVITE_INVALID` (404,
  for unknown, expired, used or cancelled; the same answer for all four).
- **POST `/v1/admin/auth/invites/{token}/accept`** `{ "name", "password" }` → `200`
  `{ "challengeToken", "next": "totp-setup" }`; the person then sets up the authenticator as
  above. Errors: `INVITE_INVALID`, `PASSWORD_TOO_WEAK` (400).

**Password reset.** A reset never skips the authenticator: the next sign-in still asks for it.

- **POST `/v1/admin/auth/password-reset`** `{ "email" }` → `202`, whether or not the email
  belongs to anyone. The worker emails a link valid 30 minutes from the request. Errors: `RESET_RATE_LIMITED` (429).
- **POST `/v1/admin/auth/password-reset/confirm`** `{ "token", "password" }` → `204`. Revokes
  every session of that person. Errors: `RESET_INVALID` (404), `PASSWORD_TOO_WEAK` (400).

**Passwords:** at least 12 characters, at most 128, not one of the commonly used passwords
(question 8). The dashboard's own check (8 characters, `LoginForm.tsx`) is raised to match.

### Admin account (`/v1/admin/me`)

Used by the dashboard shell: rail profile, topbar avatar, city switcher, which menu items show
(`src/lib/data/account.ts`, `AccountProvider`, `TODO(auth)`).

| Method | Path                    | Auth  | Area | Purpose                                        |
| ------ | ----------------------- | ----- | ---- | ---------------------------------------------- |
| GET    | `/v1/admin/me`          | admin | —    | Who is signed in, their permissions and cities |
| POST   | `/v1/admin/me/password` | admin | —    | Change their own password                      |

**GET `/v1/admin/me`** → `200`

```json
{
  "id": "7d1f…",
  "name": "Priya K.",
  "email": "priya@clento.in",
  "role": "operations",
  "permissions": [
    "orders",
    "products",
    "inventory",
    "bookings",
    "customers",
    "staff",
    "contracts",
    "complaints"
  ],
  "allCities": false,
  "cityIds": ["0b6e…"]
}
```

`permissions` is what this person may use now (every area for the Super admin). The dashboard
hides menu items and screens outside it; the API refuses them anyway.

**POST `/v1/admin/me/password`** `{ "currentPassword", "newPassword" }` → `204`. Revokes their
other sessions. Errors: `INVALID_CREDENTIALS` (401), `PASSWORD_TOO_WEAK` (400),
`SIGN_IN_LOCKED` (429; wrong current passwords count towards the account's sign-in limit).

### Team (`/v1/admin/team`)

The Team and roles tab of Settings (`/settings`, `SettingsBoard.tsx`; rules in
`src/lib/data/teamRules.ts`). Area: `settings` for every route. Only the Super admin and Owners may
invite someone as Owner, make someone Owner, or change, resend, cancel, remove or reset an Owner;
anyone else gets `OWNER_ONLY` (403).

| Method | Path                                   | Purpose                                                        |
| ------ | -------------------------------------- | -------------------------------------------------------------- |
| GET    | `/v1/admin/team`                       | Team members and pending invites, paged                        |
| POST   | `/v1/admin/team/invites`               | Invite someone by email with a role and city access            |
| POST   | `/v1/admin/team/invites/{id}/resend`   | Send the invite email again, with a new link                   |
| POST   | `/v1/admin/team/invites/{id}/cancel`   | Cancel a pending invite                                        |
| PATCH  | `/v1/admin/team/{id}`                  | Change a member's role or city access                          |
| POST   | `/v1/admin/team/{id}/archive`          | Remove a member: archive the account and end their sessions    |
| POST   | `/v1/admin/team/{id}/reset-two-factor` | Make them set up the authenticator again at their next sign-in |

**GET `/v1/admin/team`** `?page&pageSize&status=active|invited` → `200`
`{ items: [TeamMember], page, pageSize, total }`, Super admin first, then by name. Archived
members are not listed.

```json
{
  "id": "7d1f…",
  "name": "Priya K.",
  "email": "priya@clento.in",
  "role": "operations",
  "allCities": false,
  "cityIds": ["0b6e…"],
  "status": "active",
  "lastSignInAt": "2026-12-15T09:12:00.000Z",
  "invitedAt": "2026-12-01T06:00:00.000Z"
}
```

`status` is `active` or `invited`. For an invite, `id` is the invite's id, `name` is `null` and
`lastSignInAt` is `null`.

**POST `/v1/admin/team/invites`** `{ "email", "role", "allCities", "cityIds" }` → `201`
`TeamMember` with `status: "invited"`. `role` is one of `owner`, `operations`, `store`,
`finance`. Errors: `EMAIL_TAKEN` (409, a member or a pending invite already has it),
`CITY_NOT_FOUND` (400).

**PATCH `/v1/admin/team/{id}`** `{ "role"?, "allCities"?, "cityIds"? }` → `200` `TeamMember`.
Works on members and pending invites. Revokes nothing: the change applies to the member's next
request. Errors: `NOT_FOUND` (404), `SUPER_ADMIN_LOCKED` (409, the Super admin cannot be
changed), `LAST_OWNER` (409, moving the only Owner to another role), `CITY_NOT_FOUND` (400).

**POST `/v1/admin/team/{id}/archive`** → `204`. Sets `archivedAt` and revokes every session.
Errors: `NOT_FOUND`, `SUPER_ADMIN_LOCKED`, `LAST_OWNER`, `CANNOT_ARCHIVE_SELF` (409).

**POST `/v1/admin/team/{id}/reset-two-factor`** → `204`. Clears the authenticator and recovery
codes and revokes every session. Errors: `NOT_FOUND`, `SUPER_ADMIN_LOCKED` (only the seed
command resets the Super admin).

`resend` and `cancel` → `204`. Errors: `NOT_FOUND` (also for an invite that was already
accepted or cancelled).

### Role permissions (`/v1/admin/roles`)

The permissions matrix in Settings. Area: `settings`.

| Method | Path                          | Purpose                                    |
| ------ | ----------------------------- | ------------------------------------------ |
| GET    | `/v1/admin/roles/permissions` | The matrix: each role, each area on or off |
| PUT    | `/v1/admin/roles/permissions` | Save the whole matrix                      |

Body of both (PUT sends it, both return it):

```json
{
  "roles": {
    "owner": { "orders": false, "products": true, "…": true, "settings": true },
    "operations": { "orders": true, "products": true, "…": true, "settings": false },
    "store": { "…": true },
    "finance": { "…": true }
  }
}
```

PUT is only for the Super admin and Owners (`FORBIDDEN` for anyone else). Every role and every area
must be present. The Super admin is not in the matrix. Errors:
`PERMISSION_LOCKED` (409, `owner.settings` must stay `true`). Saving writes one audit entry
with the cells that changed.

### Cities (`/v1/admin/cities`)

The Cities card and tab in Settings (`CitiesCard.tsx`, `TODO(cities)`) and the topbar city
switcher. Cities are in the database from the first migration, with Hyderabad live
([ARCHITECTURE.md](../ARCHITECTURE.md#data-rules)).

| Method | Path                    | Auth  | Area       | Purpose                     |
| ------ | ----------------------- | ----- | ---------- | --------------------------- |
| GET    | `/v1/admin/cities`      | admin | —          | Every city, live or planned |
| POST   | `/v1/admin/cities`      | admin | `settings` | Add a city                  |
| PATCH  | `/v1/admin/cities/{id}` | admin | `settings` | Rename it or change status  |

`City`: `{ "id", "code": "hyderabad", "name": "Hyderabad", "status": "live" | "planned" }`.
`code` is a short unique lower-case name (letters and hyphens) for seeds and logs; screens use
`id`. Not paged: there are a handful.

**POST** `{ "code", "name", "status" }` → `201` `City`. Errors: `CITY_CODE_TAKEN` (409).
**PATCH** `{ "name"?, "status"? }` → `200` `City`. Errors: `NOT_FOUND`, `LAST_LIVE_CITY` (409,
the last live city cannot become planned). Cities are never archived: records point at them.

### Audit log (`/v1/admin/audit-log`)

Admin actions across every module are written here (ARCHITECTURE, Security). Entries are final
records: never changed or deleted. No screen shows them yet (question 10).

| Method | Path                  | Auth                   | Purpose               |
| ------ | --------------------- | ---------------------- | --------------------- |
| GET    | `/v1/admin/audit-log` | Super admin and Owners | Entries, newest first |

`?page&pageSize&actorId&action&entityType&entityId&from&to` (`from` and `to` are IST calendar
days) → `200` paged list of
`{ "id", "at", "actor": { "id", "name", "role" }, "action": "team.role_changed", "entityType": "user", "entityId", "changes": { "role": ["store", "operations"] }, "requestId" }`.

## Error codes

Codes this module adds to the shared error shape. The apps switch on `code`.

| Code                  | Status | When                                                               |
| --------------------- | ------ | ------------------------------------------------------------------ |
| `UNAUTHENTICATED`     | 401    | No token, an expired or invalid one, or a revoked session. Refresh |
| `FORBIDDEN`           | 403    | Signed in, but the role or permission does not allow it            |
| `ACCOUNT_DISABLED`    | 403    | The account is disabled or archived                                |
| `OTP_INVALID`         | 401    | Wrong code, or a staff number that is not an active staff user     |
| `OTP_EXPIRED`         | 401    | The code is older than 5 minutes or already used                   |
| `OTP_RATE_LIMITED`    | 429    | Too many codes or attempts; `Retry-After` says when to try again   |
| `OTP_UNAVAILABLE`     | 503    | Codes cannot be sent now (SMS provider or rate-limit store down)   |
| `INVALID_CREDENTIALS` | 401    | Wrong email or password                                            |
| `SIGN_IN_LOCKED`      | 429    | Too many failed attempts on this account; `Retry-After`            |
| `TOTP_INVALID`        | 401    | Wrong authenticator or recovery code                               |
| `CHALLENGE_INVALID`   | 401    | The first-step token is expired or used: start again               |
| `REFRESH_INVALID`     | 401    | Unknown, expired, retired or revoked refresh token: sign in again  |
| `INVITE_INVALID`      | 404    | Unknown, expired, used or cancelled invite                         |
| `RESET_INVALID`       | 404    | Unknown, expired or used reset link                                |
| `RESET_RATE_LIMITED`  | 429    | Too many reset emails                                              |
| `PASSWORD_TOO_WEAK`   | 400    | Too short, too long or too common (with `fields`)                  |
| `EMAIL_TAKEN`         | 409    | A member or pending invite already uses the email                  |
| `SUPER_ADMIN_LOCKED`  | 409    | The Super admin cannot be changed, archived or reset here          |
| `OWNER_ONLY`          | 403    | Only the Super admin and Owners may do this to an Owner            |
| `LAST_OWNER`          | 409    | The team must keep at least one Owner                              |
| `CANNOT_ARCHIVE_SELF` | 409    | Nobody removes themselves                                          |
| `PERMISSION_LOCKED`   | 409    | `owner.settings` must stay on                                      |
| `CITY_NOT_FOUND`      | 400    | A `cityIds` entry is not a city                                    |
| `CITY_CODE_TAKEN`     | 409    | Another city has the code                                          |
| `LAST_LIVE_CITY`      | 409    | At least one city must stay live                                   |

## Rate limits

Kept in the cache Redis ([0003](../decisions/0003-api-and-workers-layout.md) rule 6). Numbers are
proposals to tune once there is real use.

| What                        | Limit                                                 |
| --------------------------- | ----------------------------------------------------- |
| OTP sends, per phone        | 1 per 60 seconds, 5 per hour, 10 per day              |
| OTP sends, per IP address   | 30 per hour                                           |
| OTP checks                  | 5 wrong codes and the code is void; send a new one    |
| Admin password, per account | 5 failures in 15 minutes locks sign-in for 15 minutes |
| Admin password, per IP      | 50 failures per hour                                  |
| Authenticator codes         | 5 wrong codes per challenge, then start again         |
| Password reset emails       | 3 per email per hour                                  |

**When the cache Redis is down** (question 2): OTP sends are refused with `OTP_UNAVAILABLE`,
because sending without a limit would let anyone run up SMS costs. Admin password sign-in still
works without the per-account limit, because the authenticator code is still required; each such
sign-in is logged as a warning.

## What other modules get

Other modules never read this module's tables ([0001](../decisions/0001-database-access-layer.md));
they use its service and guards:

- **Guards and decorators** in `src/common/auth`:
  - a guard per route group that checks the token, the session and the user's status;
  - `@RequirePermission('orders')` for admin routes;
  - `@Public()` for the sign-in routes;
  - `@CurrentUser()` for the caller's id, role and city access.
- **`AuthService` functions**, for example:
  - `createStaffUser(phone, name, cityId)` and `disableUser(id)`, for the Staff module (phase 3A);
  - `cityScope(user)`, the city ids a query must be limited to;
  - `getUserSummary(id)`, a name and role for showing who did something.
- **`AuditService.record(actor, action, entity, changes, tx)`**, which every module calls for
  admin actions. It takes the caller's transaction, so the entry and the change are saved
  together or not at all.
- **Customer company:** the Customers module (phase 2) owns companies and which users belong to
  them, and gives the customer guard the caller's `companyId`.

## Dashboard mapping

What changes in the dashboard when `src/lib/data` switches to these routes (Abin):

| Dashboard today (`src/types/team.ts`)        | API                                                                               |
| -------------------------------------------- | --------------------------------------------------------------------------------- |
| `TeamMember.access: 'all' \| cityId`         | `allCities: boolean` and `cityIds: string[]`                                      |
| `TeamMember.invited?: true`                  | `status: 'invited'`; `name` is `null` until accepted                              |
| `City.id` such as `'hyderabad'`              | `City.id` is a UUID; `'hyderabad'` is `City.code`                                 |
| `RolePermissions` object                     | Same shape, under `roles`                                                         |
| `currentAdmin` mock, `getAccount()`          | `GET /v1/admin/me`; initials stay worked out in the dashboard                     |
| Sign-in form: email, password, Remember me   | Same fields, then a second screen for the authenticator code (and set-up)         |
| "Permissions saved. New sign-ins use…" toast | Changes apply at once: the text needs changing (question 4)                       |
| Rules in `teamRules.ts`                      | Also enforced by the API: `SUPER_ADMIN_LOCKED`, `LAST_OWNER`, `PERMISSION_LOCKED` |

New dashboard pages: the authenticator step and set-up after sign-in, accept invite, forgot
password and set new password. The dashboard's proxy sends anyone without a session to `/login`.

**Connected, 21 Dec 2026 (Nehal, `dev-nehal`),** when the dashboard has `CLENTO_API_URL` set
(apps/dashboard/README.md, Mock mode and API mode): every admin route in this file except
`POST /v1/admin/me/password`, `PATCH /v1/admin/cities/{id}` and the audit log, which have no
screen yet. Pages: `/login` (both steps and the set-up), `/forgot-password`, `/reset-password`,
`/accept-invite`.

## Open questions

Settle these when agreeing this file. Each has a proposal, and the routes above assume it.

1. **How admins sign in.** The guide says admins log in by phone OTP and also need a password
   and an authenticator app. **Proposal:** email and password, then an authenticator code; no
   SMS. It matches the sign-in screen and email invites, keeps dashboard sign-in working before
   the SMS DLT registration is done, and still needs two factors. The other choice adds a phone
   OTP step in front (three steps, and SMS costs on every admin sign-in).
2. **OTP sign-in while the cache Redis is down.** **Proposal:** refuse to send codes
   (`OTP_UNAVAILABLE`); let admin password sign-in go on without the per-account limit, since the
   authenticator is still required. See [Rate limits](#rate-limits).
3. **Session lengths.** **Proposal:** access tokens 15 minutes; app sessions 90 days from the
   last refresh; admin sessions 12 hours, or 7 days with Remember me.
4. **When a permission change applies.** **Proposal:** at once, on the next request, because
   permissions are read per request rather than kept in the token. The Settings toast changes to
   say so.
5. **Customer registration.** **Proposal:** any phone number can create a customer account at
   its first sign-in, as the first release says "customers register". Whether the office must
   approve a new company before it can order is a Customers module question (phase 2).
6. **Delivery staff.** **Proposal:** delivery staff are `staff` users. Which jobs or deliveries
   they see is a field on the Staff module's record, not a separate sign-in role.
7. **Email for invites and password resets.** These need an email sender. **Proposal:** Amazon
   SES on the client's AWS account (decision 8), with a fake sender that logs the link locally.
   SES starts in a sandbox that only sends to verified addresses, so ask AWS to lift it early.
8. **Password rules.** **Proposal:** 12 to 128 characters, checked against a list of common
   passwords; no forced changes or character rules.
9. **City access per admin.** The screen offers all cities or one city. **Proposal:** the API
   takes a list of cities, so a person can later cover two cities without a change; the screen
   keeps offering one or all for now.
10. **Audit log screen.** **Proposal:** build the read route in phase 1 (it costs little and
    helps in support), and leave the screen for later; Settings, Security is where it would go.
11. **The Super admin.** **Proposal:** exactly one, created by a seed command with an email and
    password from the environment, and set up with the authenticator at first sign-in. Moving
    the role to someone else is a seed command too, not a route, for now. Built:
    `--replace-super-admin` archives the current Super admin, ends their sessions and creates the
    new one from `SEED_SUPER_ADMIN_*`, audited, in one transaction (apps/api/README.md).
12. **Who may manage Owners.** Found in the review, 22 Dec 2026. As first built, any role given
    `settings` can invite an Owner, make itself Owner, remove an Owner and change every
    permission. By default only Owners have it. **Proposal:** only the Super admin and Owners may
    invite, change or remove an Owner, or change role permissions. Built, 22 Dec 2026
    (`OWNER_ONLY`).
13. **The client's address behind the dashboard.** Found in the review, 22 Dec 2026. The dashboard
    server makes every admin sign-in call, so the API saw one address for the whole office and
    50 wrong passwords from anyone blocked every admin for up to an hour. Sessions stored that
    address too. **Proposal:** the dashboard sends the person's address in a header together with a
    secret both apps share (`DASHBOARD_PROXY_SECRET`), and the API trusts it only with that
    secret. Built, 22 Dec 2026. Staging and production do not start without the secret.

## Additions to agree

Found while building; each is in the code and has a test. Agree, change or drop each one.

1. **Authenticator codes cannot be used twice.** A code is refused for a 30-second step at or
   before the last one accepted for that person (`admin_credentials.last_totp_step`), so a code
   seen once cannot sign anyone in again.
2. **The admin challenge is kept in PostgreSQL** (`admin_challenges`), not in the cache Redis, so
   admin sign-in keeps working while Redis is down (question 2).
3. **Authenticator attempts are limited across challenges, in PostgreSQL:** 5 per challenge, and
   10 in 15 minutes per person (then `SIGN_IN_LOCKED`). Without this, someone with the password
   could start new challenges for unlimited guesses at the code; the password limit is reset by
   each right password.
4. **A valid token sent to another group's routes gets `403 FORBIDDEN`**, not `401`, so an app
   never tries to refresh for a route that is not its own.
5. **Staff OTP for an unknown number keeps a decoy code** nobody knows. Verifying it then fails
   exactly like a staff number with a wrong code (`OTP_INVALID`, then `OTP_EXPIRED`), so the
   verify route cannot tell who is staff either.
6. **Every verify attempt counts towards the five**, right or wrong, so parallel guesses cannot
   pass five. The sixth gets `OTP_RATE_LIMITED` and voids the code.
7. **Admin sessions are not extended by refreshing:** 12 hours (or 7 days) from sign-in. App
   sessions slide: 90 days from the last refresh.
8. **Password reset while the cache Redis is down** answers `202` and sends nothing, so the route
   cannot flood an inbox without its limit.
9. **Archived admins free their email:** the unique rule covers admins who are not archived, so an
   archived person can be invited again.
10. **`AuthService.createStaffUser`** answers `PHONE_TAKEN` (409) when a staff user already has the
    phone. For the Staff module (phase 3A).
11. **The audit log is final in the database too:** a trigger refuses `UPDATE` and `DELETE` on
    `audit_log`, whatever the application does.
12. **Libraries:** `jose` for tokens and `@node-rs/argon2` for passwords (prebuilt binaries, no
    install script, so it adds nothing to decision 13). TOTP is about 40 lines on `node:crypto`,
    checked against the RFC 6238 test values, instead of a library.

## Proposed, 31 Dec 2026: store and inventory managers

The client asked for more roles, and for only the main admin and Super admin to give them. The
dashboard shows this on sample data; **none of it is in the API yet**. Agree it before building.

1. **A new role, `inventory`** (Inventory manager): warehouse stock, vendors and every store's stock.
2. **Two new permission areas, `stores` and `discounts`**, each on or off per role like the others.
3. **A Store manager has a store.** `store` members carry `storeId`, required when inviting someone
   or giving them the role. Every store route is limited to that store for them.
4. **Only the Super admin and Owners give roles:** inviting, changing a role and removing someone
   would need one of those two, as saving the permissions matrix already does. Today the `settings`
   area is enough, except for Owners (question 12).
5. **"Owner" is shown as "Main admin"** in the dashboard. The API's role stays `owner`.
6. **A Store manager has no Overview.** The dashboard opens their store after sign-in, so the
   Overview's routes should refuse the `store` role.

## Proposed, 1 Jan 2027: sales and calls

The client wants someone who only does sales, or only makes calls, to see just that side of the
customer pages. The dashboard shows this on sample data; **none of it is in the API yet**.

1. **Two new roles:** `sales` and `calls`.
2. **Three new permission areas**, each only useful with `customers`:

   | Area             | Opens on the customer pages                                                     |
   | ---------------- | ------------------------------------------------------------------------------- |
   | `customer-sales` | Spend, orders, dues, suggestions, contracts, stock requests, adding and editing |
   | `customer-calls` | Phone number, the Call button, complaints                                       |
   | `customer-work`  | Property, cleaning tasks, team, materials, reports                              |

3. **Defaults.** Sales: orders, discounts, bookings, customers, `customer-sales`. Calls: customers,
   `customer-calls`, complaints. Main admin and Operations have all three parts; Finance has sales
   and calls.
4. **The API leaves fields out, it does not only hide pages.** A customer sent to `sales` has no
   phone number, and one sent to `calls` has no money. The same goes for the customer's phone on
   an order, which needs `customer-calls` too.
5. **Neither role has an Overview.** Both start on Customers.

## Notes for building it

Not part of the agreement; the builder decides. Recorded so the review knows what to expect.

- **Controllers** follow [0003](../decisions/0003-api-and-workers-layout.md)'s layout
  (`admin.controller.ts`, `customer.controller.ts`, `staff.controller.ts`; split the admin one by
  area if it grows). Name each class after group and module, such as `AdminAuthController` and
  `AdminTeamController`: operation ids come from class names, and a test fails on duplicates.
- **Tables** (one Prisma file, `prisma/schema/auth.prisma`, all following 0004):
  - `users`, with role, phone, email, name, status and `archivedAt`;
  - admin sign-in data: password hash, encrypted authenticator secret, recovery code hashes;
  - `admin_city_access`, `role_permissions`, `cities`;
  - `sessions`, with the refresh token hash, expiry, `revokedAt` and the previous token hash for
    reuse checks;
  - `invites` and `password_resets`, with token hashes and expiry;
  - `audit_log`, never updated.

  Unique: (role, phone), and email among admins. The first migration creates Hyderabad as
  live.

- **Codes and tokens** (OTP, invite, reset, refresh, recovery) are stored only as hashes. OTP
  challenges live in the cache Redis with a 5-minute expiry; if Redis evicts one, the person asks
  for a new code.
- **Libraries** (to choose): a JWT library, `argon2` for password hashes, a TOTP library
  (RFC 6238, 30-second steps, one step of clock drift allowed).
- **New settings**, added to `config.ts` and `.env.example`:
  - the JWT signing secret;
  - the key that encrypts authenticator secrets;
  - token lifetimes;
  - the SMS and email sender choices (`fake` locally);
  - the dashboard URL, for links in emails.
- **SMS:** behind a `SmsSender` interface. Locally, the fake sender writes the code to the log
  (only when `APP_ENV=local`). The real one waits on the SMS DLT registration.
- **Tests:** each rule here gets an end-to-end test through `test/`:
  - the last Owner, the Super admin lock and the locked Settings cell;
  - refresh token reuse revoking the session;
  - staff OTP not revealing unknown numbers;
  - rate limits, and Redis down refusing OTP.

  Each raw SQL query, if any, gets an integration test.
