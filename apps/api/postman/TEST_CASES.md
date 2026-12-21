# Login and roles: manual test cases (Postman)

For testing the Login and roles API by hand on a local machine, with the Postman collection in this
folder (`clento-login-and-roles.postman_collection.json`). The rules come from
[docs/routes/login-and-roles.md](../../../docs/routes/login-and-roles.md). The same rules also have
automated tests (`npm run test -w api`, `npm run test:integration -w api`); these manual cases
check them through the running API, as an app would.

## Before you start

1. Docker Desktop running, then from the repository root: `npm run db:up`.
2. Once per machine: `npm run db:migrate -w api` and `npm run db:seed -w api`.
3. **Terminal 1:** `npm run dev:api`. Wait for `API listening on port 3001` and leave it alone:
   sign-in codes, invite links and reset links are printed here (fake SMS and email senders).
4. **Terminal 2:** for the helper commands below. Never type in terminal 1.
5. Postman desktop: import the collection. Variables are on the collection's **Variables** tab
   (use **Current value**, then Ctrl+S). Each request's checks show under **Test Results**.
6. For staff cases: `npm run db:seed -w api -- --staff 9000012345`.

**Fast-forwarding time.** Many limits last minutes, hours or days. The local helper makes them
expire now instead of waiting (it refuses to run unless `APP_ENV=local`):

```sh
npm run time-travel -w api -- status  <email | phone>   # what is live and when it ends
npm run time-travel -w api -- otp     <phone>           # the pending sign-in code expires
npm run time-travel -w api -- challenge <email>         # open admin challenges expire
npm run time-travel -w api -- session <email | phone>   # sessions reach their end
npm run time-travel -w api -- invite  <email>           # the pending invite expires
npm run time-travel -w api -- reset   <email>           # unused reset links expire
npm run time-travel -w api -- unlock  [email | phone]   # clears rate limits and lockouts
```

Access tokens are signed and cannot be expired early. To test them quickly, set
`ACCESS_TOKEN_TTL_SECONDS=60` in `apps/api/.env`, restart terminal 1, and put it back to `900`
afterwards.

## Time limits at a glance

| What                       | Limit                                                                        | Error when passed                     | Test it by                                                          |
| -------------------------- | ---------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------- |
| Sign-in code (OTP)         | 5 minutes, one use, 5 attempts                                               | `OTP_EXPIRED`, `OTP_RATE_LIMITED`     | Wait 5 min, or `time-travel otp <phone>`                            |
| Asking for a new code      | 1 a minute, 5 an hour, 10 a day per phone; 30 an hour per IP                 | `OTP_RATE_LIMITED` + `Retry-After`    | Send twice; `time-travel unlock <phone>` to reset                   |
| Access token               | 15 minutes                                                                   | `UNAUTHENTICATED` (401)               | Wait 15 min, or `ACCESS_TOKEN_TTL_SECONDS=60`                       |
| Customer and staff session | 90 days from the **last refresh** (moves on refresh)                         | `REFRESH_INVALID`                     | `refreshTokenExpiresAt` in responses; `time-travel session <phone>` |
| Admin session              | 12 hours from sign-in, 7 days with Remember me; **refresh never extends it** | `REFRESH_INVALID`                     | `refreshTokenExpiresAt` in responses; `time-travel session <email>` |
| Admin challenge (`ch_…`)   | 5 minutes, one use, 5 attempts                                               | `CHALLENGE_INVALID`                   | Wait 5 min, or `time-travel challenge <email>`                      |
| Authenticator code         | Changes every 30 s; accepted from 30 s before to 30 s after; each code once  | `TOTP_INVALID`                        | Reuse a code; send a code older than 60 s                           |
| Authenticator guesses      | 10 in 15 minutes per person                                                  | `SIGN_IN_LOCKED` (429)                | Wrong codes over two challenges; `time-travel unlock <email>`       |
| Wrong admin passwords      | 5 in 15 minutes per email (50 an hour per IP)                                | `SIGN_IN_LOCKED` + `Retry-After`      | Folder 5 lockout request; wait 15 min or `unlock`                   |
| Invite link                | 7 days, one use                                                              | `INVITE_INVALID` (404)                | `time-travel invite <email>`                                        |
| Password reset link        | 30 minutes, one use; 3 emails an hour per address                            | `RESET_INVALID`, `RESET_RATE_LIMITED` | Wait 30 min, or `time-travel reset <email>`                         |
| Permission or role change  | Applies on the person's **next request**, no new sign-in                     | —                                     | Change a role, call `/v1/admin/me` again                            |

## Test cases

Status column: tick when it passes; note the `requestId` from the response when it fails.

### 1. Customer app sign-in (folder 1)

| ID   | Case                              | Request and input                                                        | Expected                                                                       | Status |
| ---- | --------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ------ |
| C-01 | Send a sign-in code               | `POST /v1/customer/auth/otp` `{ "phone": "9876543210" }`                 | 202 `{ resendAfterSeconds: 60, expiresInSeconds: 300 }`; code in terminal 1    |        |
| C-02 | Phone written other ways          | `+91 98765 43210`, `09876543210`, `919876543210`                         | 202, same number (`+919876543210` in `/me`)                                    |        |
| C-03 | Not an Indian mobile number       | `{ "phone": "12345" }`                                                   | 400 `VALIDATION_FAILED`, field `phone`                                         |        |
| C-04 | First sign-in creates the account | `POST /v1/customer/auth/otp/verify` `{ phone, code }` (new number)       | 200 with tokens, `isNewUser: true`; access token 15 min, session 90 days       |        |
| C-05 | Second sign-in                    | Same, a minute later, same number                                        | 200, `isNewUser: false`                                                        |        |
| C-06 | Wrong code                        | verify with a wrong code                                                 | 401 `OTP_INVALID`                                                              |        |
| C-07 | Five attempts used                | 5 wrong codes, then the right one                                        | 6th: 429 `OTP_RATE_LIMITED`; afterwards even the right code: 401 `OTP_EXPIRED` |        |
| C-08 | A code works once                 | verify the same right code twice                                         | 1st 200; 2nd 401 `OTP_EXPIRED`                                                 |        |
| C-09 | Who am I                          | `GET /v1/customer/me`, Bearer access token                               | 200 `{ id, phone, name, email, createdAt }`                                    |        |
| C-10 | Change name and email             | `PATCH /v1/customer/me` `{ "name": "Ravi Kumar", "email": "Ravi@X.in" }` | 200; email stored lower-case                                                   |        |
| C-11 | Live cities                       | `GET /v1/customer/cities`                                                | 200, Hyderabad only (planned cities hidden)                                    |        |
| C-12 | Log out                           | `POST /v1/customer/auth/logout`                                          | 204; then `/me` 401 and refresh 401                                            |        |

### 2. Staff app sign-in (folder 2)

| ID   | Case                                 | Request and input                                     | Expected                                                          | Status |
| ---- | ------------------------------------ | ----------------------------------------------------- | ----------------------------------------------------------------- | ------ |
| S-01 | Active staff number                  | `POST /v1/staff/auth/otp` `{ "phone": "9000012345" }` | 202; code in terminal 1                                           |        |
| S-02 | Unknown number gives the same answer | Same with a number that is not staff                  | 202, identical body; **no** code in terminal 1                    |        |
| S-03 | Unknown number cannot sign in        | verify with any code                                  | 401 `OTP_INVALID` (same as a wrong code for a staff number)       |        |
| S-04 | Staff sign-in                        | verify with the code from S-01                        | 200 tokens, no `isNewUser`                                        |        |
| S-05 | Who am I                             | `GET /v1/staff/me`                                    | 200 `{ id, phone, name, cityId }`                                 |        |
| S-06 | Customer and staff on one phone      | Sign in to both apps with the same number             | Two separate accounts; staff token on `/v1/customer/me` gives 403 |        |

### 3. Admin sign-in (folder 3)

| ID   | Case                                    | Request and input                                                                         | Expected                                                      | Status |
| ---- | --------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------ |
| A-01 | Password step, first sign-in            | `POST /v1/admin/auth/login` `{ email, password, remember: false }`                        | 200 `{ challengeToken: "ch_…", next: "totp-setup" }`          |        |
| A-02 | Get the authenticator secret            | `POST /v1/admin/auth/totp/setup` `{ challengeToken }`                                     | 200 `{ secret, otpauthUrl }`                                  |        |
| A-03 | Confirm with a wrong code               | `POST /v1/admin/auth/totp/setup/confirm` `{ challengeToken, code: "000000" }`             | 401 `TOTP_INVALID`; the token still works for the right code  |        |
| A-04 | Confirm with the right code             | Same with the current code                                                                | 200 tokens + 10 `recoveryCodes`; session 12 hours             |        |
| A-05 | Password step afterwards                | login again                                                                               | 200, `next: "totp"`                                           |        |
| A-06 | Sign in with the authenticator          | `POST /v1/admin/auth/totp` `{ challengeToken, code }`                                     | 200 tokens                                                    |        |
| A-07 | Sign in with a recovery code            | `/totp` `{ challengeToken, recoveryCode: "7KQ2-M9XD" }` (lower case or no dash also work) | 200; the same recovery code again: 401 `TOTP_INVALID`         |        |
| A-08 | Setup token on the normal route         | `/totp` with a `totp-setup` challenge                                                     | 401 `CHALLENGE_INVALID`                                       |        |
| A-09 | Code and recovery code both, or neither | `/totp` `{ challengeToken }` only                                                         | 400 `VALIDATION_FAILED`                                       |        |
| A-10 | Who am I                                | `GET /v1/admin/me`                                                                        | 200, `role: "super-admin"`, 10 permissions, `allCities: true` |        |
| A-11 | Remember me                             | login with `remember: true`, then `/totp`                                                 | `refreshTokenExpiresAt` 7 days ahead                          |        |
| A-12 | Change own password                     | `POST /v1/admin/me/password` `{ currentPassword, newPassword }`                           | 204; other sessions end, this one keeps working               |        |
| A-13 | Wrong current password                  | Same with a wrong `currentPassword`                                                       | 401 `INVALID_CREDENTIALS`                                     |        |
| A-14 | Weak new password                       | `newPassword: "short"` or `"q1w2e3r4t5y6"`                                                | 400 `PASSWORD_TOO_WEAK` with a field message                  |        |

### 4. Tokens and sessions

| ID   | Case                                  | Request and input                                  | Expected                                                  | Status |
| ---- | ------------------------------------- | -------------------------------------------------- | --------------------------------------------------------- | ------ |
| T-01 | Refresh gives a new pair              | `POST /v1/<group>/auth/refresh` `{ refreshToken }` | 200, new access and refresh tokens                        |        |
| T-02 | Reused refresh token ends the session | Refresh with the **previous** refresh token        | 401 `REFRESH_INVALID`; the newest tokens stop working too |        |
| T-03 | Refresh token in another app's group  | Customer refresh token to `/v1/staff/auth/refresh` | 401 `REFRESH_INVALID`                                     |        |
| T-04 | App session slides                    | Customer refresh                                   | `refreshTokenExpiresAt` moves to 90 days from now         |        |
| T-05 | Admin session does not slide          | Admin refresh                                      | `refreshTokenExpiresAt` unchanged                         |        |
| T-06 | Archived or disabled user             | Archive an admin (Settings), then use their token  | 401 at once; their refresh 401                            |        |

### 5. Settings (folder 4)

| ID    | Case                          | Request and input                                                                      | Expected                                                       | Status |
| ----- | ----------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------ |
| ST-01 | Team list                     | `GET /v1/admin/team?page=1&pageSize=25`                                                | 200; Super admin first, then members by name, then invites     |        |
| ST-02 | Invite                        | `POST /v1/admin/team/invites` `{ email, role: "store", allCities: true, cityIds: [] }` | 201 `status: "invited"`; link in terminal 1                    |        |
| ST-03 | Same email again              | Repeat ST-02                                                                           | 409 `EMAIL_TAKEN`                                              |        |
| ST-04 | Role `super-admin`            | ST-02 with `role: "super-admin"`                                                       | 400 `VALIDATION_FAILED`, field `role`                          |        |
| ST-05 | Unknown city / no city        | `allCities: false, cityIds: ["<random uuid>"]` / `[]`                                  | 400 `CITY_NOT_FOUND` / 400 `VALIDATION_FAILED`                 |        |
| ST-06 | Open and accept an invite     | `GET /v1/admin/auth/invites/{token}`, then `POST …/accept` `{ name, password }`        | 200 info; 200 `next: "totp-setup"`                             |        |
| ST-07 | Resend and cancel             | `POST /v1/admin/team/invites/{id}/resend`, then `/cancel`                              | 204, 204; the old link stops working; cancel again 404         |        |
| ST-08 | Change a role                 | `PATCH /v1/admin/team/{id}` `{ "role": "owner" }`                                      | 200; that person's next request uses the new role              |        |
| ST-09 | Super admin is locked         | PATCH, archive or reset-two-factor on the Super admin                                  | 409 `SUPER_ADMIN_LOCKED`                                       |        |
| ST-10 | Last Owner                    | Demote or archive the only Owner                                                       | 409 `LAST_OWNER`                                               |        |
| ST-11 | Archive yourself              | `POST /v1/admin/team/{your id}/archive`                                                | 409 `CANNOT_ARCHIVE_SELF`                                      |        |
| ST-12 | Reset someone's authenticator | `POST /v1/admin/team/{id}/reset-two-factor`                                            | 204; their sessions end; their next login `next: "totp-setup"` |        |
| ST-13 | Permissions matrix            | `GET /v1/admin/roles/permissions`                                                      | 200, 4 roles x 10 areas                                        |        |
| ST-14 | Owners keep Settings          | `PUT` with `owner.settings: false`                                                     | 409 `PERMISSION_LOCKED`                                        |        |
| ST-15 | Incomplete matrix             | `PUT { "roles": { "owner": {…} } }` only                                               | 400 `VALIDATION_FAILED`                                        |        |
| ST-16 | Cities                        | `GET`, then `POST /v1/admin/cities` `{ code: "bengaluru", name, status: "planned" }`   | 200; 201; same code again 409 `CITY_CODE_TAKEN`                |        |
| ST-17 | Last live city                | `PATCH /v1/admin/cities/{hyderabad id}` `{ "status": "planned" }`                      | 409 `LAST_LIVE_CITY`                                           |        |
| ST-18 | Audit log                     | `GET /v1/admin/audit-log`                                                              | 200, newest first; each change above has an entry              |        |

### 6. Security (folder 5)

| ID     | Case                               | Request and input                                                                       | Expected                                                                                       | Status |
| ------ | ---------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------ |
| SEC-01 | No token                           | `GET /v1/admin/me`                                                                      | 401 `UNAUTHENTICATED`, header `WWW-Authenticate: Bearer`                                       |        |
| SEC-02 | Garbage or altered token           | `Authorization: Bearer not.a.token`; or edit one letter                                 | 401                                                                                            |        |
| SEC-03 | Customer token on admin routes     | `GET /v1/admin/me` with a customer token                                                | 403 `FORBIDDEN`                                                                                |        |
| SEC-04 | Admin without the area             | A `store` admin calls `GET /v1/admin/team`                                              | 403 `FORBIDDEN`                                                                                |        |
| SEC-05 | Unknown email vs wrong password    | login with each                                                                         | Both 401 `INVALID_CREDENTIALS`, same message                                                   |        |
| SEC-06 | Password lockout                   | 6 wrong logins for one email                                                            | 6th: 429 `SIGN_IN_LOCKED`, `Retry-After` about 900                                             |        |
| SEC-07 | Authenticator code reused          | Sign in, then again within 30 s with the same code                                      | 401 `TOTP_INVALID`                                                                             |        |
| SEC-08 | Reset request for an unknown email | `POST /v1/admin/auth/password-reset` `{ email: "nobody@…" }`                            | 202, and no email in terminal 1                                                                |        |
| SEC-09 | Headers                            | Any `/v1` answer                                                                        | `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, no `Access-Control-Allow-Origin` |        |
| SEC-10 | Errors never leak                  | Any error                                                                               | Only `{ error: { code, message, requestId } }`; no stack, SQL or token                         |        |
| SEC-11 | Redis down refuses codes           | `docker compose stop redis-cache`, send a code, then `docker compose start redis-cache` | 503 `OTP_UNAVAILABLE`; admin sign-in still works                                               |        |

### 7. Expiry and time limits (folder 6)

| ID   | Case                            | How                                                                | Expected                                                    | Status |
| ---- | ------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------- | ------ |
| E-01 | Code lifetime                   | Send a code                                                        | `expiresInSeconds: 300`, `resendAfterSeconds: 60`           |        |
| E-02 | Resend too soon                 | Send again at once                                                 | 429 `OTP_RATE_LIMITED`, `Retry-After` 1 to 60               |        |
| E-03 | Resend after a minute           | Wait 61 s (the request waits for you), send                        | 202                                                         |        |
| E-04 | Code after 5 minutes            | Wait 5 min or `time-travel otp <phone>`, verify                    | 401 `OTP_EXPIRED`                                           |        |
| E-05 | Access token after 15 minutes   | Wait 15 min (or TTL 60), `GET /me`                                 | 401 `UNAUTHENTICATED`; refresh still 200                    |        |
| E-06 | Session at its end              | `time-travel session <phone or email>`, refresh                    | 401 `REFRESH_INVALID`                                       |        |
| E-07 | Admin challenge after 5 minutes | login, then wait 5 min or `time-travel challenge <email>`, `/totp` | 401 `CHALLENGE_INVALID`                                     |        |
| E-08 | Old authenticator code          | Note a code, wait 61 s or more, send it with a fresh challenge     | 401 `TOTP_INVALID`                                          |        |
| E-09 | Invite after 7 days             | `time-travel invite <email>`, open the link                        | 404 `INVITE_INVALID`                                        |        |
| E-10 | Reset link after 30 minutes     | `time-travel reset <email>`, confirm                               | 404 `RESET_INVALID`                                         |        |
| E-11 | Reset emails limit              | 4 reset requests within an hour                                    | 4th: 429 `RESET_RATE_LIMITED`                               |        |
| E-12 | Lockout ends                    | After SEC-06, wait 15 min or `time-travel unlock <email>`, login   | 401 again, not 429                                          |        |
| E-13 | Too many authenticator guesses  | 5 wrong codes on two challenges (10 in all), then the right code   | 429 `SIGN_IN_LOCKED`; ends after 15 min or `unlock <email>` |        |

## After testing

- `npm run time-travel -w api -- unlock` clears every rate limit you hit.
- If the Super admin's authenticator is lost: `npm run db:seed -w api -- --reset-two-factor`.
- Report a failure with its case ID, the request, the response and its `requestId`; the same id is
  on every API log line of that request in terminal 1.
