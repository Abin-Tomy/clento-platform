# Login and roles: manual testing in Postman

Every Login and roles rule, tested by hand inside Postman. You build one Postman collection
step by step; two scripts at collection level do the repetitive work:

- **Authenticator codes are worked out for you** before every request (the same 6 digits
  Google Authenticator shows), as `{{saCode}}` for the Super admin and `{{venuCode}}` for Venu.
- **Tokens are saved for you** after every response, and **the result is checked for you**: a
  request named `C04 Verify wrong code -> 401 OTP_INVALID` passes only if the answer is a 401
  with that error code. Results appear in the response's **Test Results** tab.

The only values you type by hand are the ones that arrive by SMS or email in real life. Locally
the API has no SMS or email provider yet, so those appear in the window running `npm run dev:api`
(look at it; you never type there).

The checklist version with case IDs is [TEST_CASES.md](TEST_CASES.md).

---

## Part A. Before Postman (once)

The API must be running, with the database prepared. If you followed the earlier setup it is:
`npm run dev:api` running in a VS Code terminal and showing `API listening on port 3001`.

For the staff tests, one staff member must exist. If you have not created one yet, run once in a
second terminal: `npm run db:seed -w api -- --staff 9000012345`

## Part B. Build the collection (once)

**B1. Create it.** Postman → **Collections** → **+** → **Blank collection**. Name it
`Clento manual tests`.

**B2. Variables.** Click the collection → **Variables** tab. Add these rows, **Current value**
column, then **Ctrl+S**:

| Variable        | Current value                     |
| --------------- | --------------------------------- |
| `baseUrl`       | `http://127.0.0.1:3001`           |
| `phone`         | `9876500001`                      |
| `staffPhone`    | `9000012345`                      |
| `otpCode`       | (empty: you paste SMS codes here) |
| `adminEmail`    | `admin@clento.local`              |
| `adminPassword` | `local-only-password-change-me`   |
| `venuInvite`    | (empty: from an email)            |
| `resetToken`    | (empty: from an email)            |

Everything else (`customerAccess`, `saAccess`, `challenge`, `saCode`, …) is created by the
scripts; you do not add it.

**B3. Pre-request script.** Collection → **Scripts** tab → **Pre-request** → paste:

```js
// Works out the authenticator codes before every request, as the phone app does (RFC 6238).
function totp(secret) {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of secret.toUpperCase().replace(/[^A-Z2-7]/g, ''))
    bits += abc.indexOf(c).toString(2).padStart(5, '0');
  let key = '';
  for (let i = 0; i + 8 <= bits.length; i += 8)
    key += parseInt(bits.substr(i, 8), 2).toString(16).padStart(2, '0');
  const counter = Math.floor(Date.now() / 30000)
    .toString(16)
    .padStart(16, '0');
  const h = CryptoJS.HmacSHA1(
    CryptoJS.enc.Hex.parse(counter),
    CryptoJS.enc.Hex.parse(key),
  ).toString();
  const o = parseInt(h.slice(-1), 16);
  return String((parseInt(h.substr(o * 2, 8), 16) & 0x7fffffff) % 1000000).padStart(6, '0');
}
for (const who of ['sa', 'venu']) {
  const secret = pm.collectionVariables.get(who + 'Secret');
  if (secret) pm.collectionVariables.set(who + 'Code', totp(secret));
}
```

**B4. Post-response script.** Same tab → **Post-response** → paste:

```js
// Runs after every request: checks the result named in the request, and saves tokens.
const name = pm.info.requestName;
let body = null;
try {
  body = pm.response.json();
} catch (e) {}

// 1. A name like "C04 Verify wrong code -> 401 OTP_INVALID" is checked automatically.
const want = name.match(/->\s*(\d{3})(?:\s+([A-Z_]+))?/);
if (want) {
  pm.test('status ' + want[1], () => pm.response.to.have.status(Number(want[1])));
  if (want[2])
    pm.test('error ' + want[2], () =>
      pm.expect(body && body.error && body.error.code).to.eql(want[2]),
    );
}

// 2. Save what later requests need. Requests about Venu have "Venu" in their name.
const save = (k, x) => pm.collectionVariables.set(k, x);
if (body && !body.error) {
  const who = name.includes('Venu') ? 'venu' : 'sa';
  const group = pm.request.url.getPath().split('/')[2]; // customer, staff or admin
  if (body.challengeToken) save('challenge', body.challengeToken);
  if (body.secret) save(who + 'Secret', body.secret);
  if (body.accessToken) {
    const p = group === 'admin' ? who : group;
    if (group === 'customer') save('oldRefresh', pm.collectionVariables.get('customerRefresh'));
    save(p + 'Access', body.accessToken);
    save(p + 'Refresh', body.refreshToken);
    save(p + 'Ends', body.refreshTokenExpiresAt);
    const mins = (Date.parse(body.accessTokenExpiresAt) - Date.now()) / 60000;
    pm.test('access token lasts 15 minutes', () => pm.expect(mins).to.be.within(14.5, 15.1));
    console.log(
      name,
      '| session ends in',
      ((Date.parse(body.refreshTokenExpiresAt) - Date.now()) / 3600000).toFixed(2),
      'hours',
    );
  }
  if (body.recoveryCodes) {
    save(who + 'Recovery', body.recoveryCodes[0]);
    console.log('Recovery codes (keep them):', body.recoveryCodes.join('  '));
  }
}
```

**Ctrl+S** to save the collection.

**B5. How to add each request below.** Right-click the collection → **Add request**, then:

- **Name:** exactly as written (the `-> 401 CODE` part is what gets checked).
- **Method and URL:** as written. `{{baseUrl}}` turns into `http://127.0.0.1:3001`.
- **Body:** if given → **Body** tab → **raw** → **JSON** → paste.
- **Auth:** if given (for example `Bearer {{saAccess}}`) → **Authorization** tab → Type
  **Bearer Token** → Token `{{saAccess}}`. If not given → Type **No Auth**.
- **Script:** if given → the request's own **Scripts** tab, Pre-request or Post-response as
  stated.
- **Ctrl+S**, then **Send**. Open **Test Results** under the response: everything should be green.

Make folders (right-click the collection → **Add folder**) named like the parts below, to keep it
tidy. To repeat a request with a change, right-click it → **Duplicate**.

**Changing a variable** later (for example a new `otpCode`): collection → **Variables** →
Current value → **Ctrl+S**.

**If something is limited by accident** (too many codes, a lockout): wait the number of seconds
in the response's `Retry-After` header (Headers tab), or ask me for the reset command.

---

## Part C. Customer app (folder `1 Customer`)

**C01 Send code -> 202**

- `POST {{baseUrl}}/v1/customer/auth/otp`
- Body: `{ "phone": "{{phone}}" }`
- Then: the API window shows `Sign-in code for +91******0001: 482913`. Put those 6 digits in the
  `otpCode` variable.

**C02 Bad phone -> 400 VALIDATION_FAILED**

- `POST {{baseUrl}}/v1/customer/auth/otp`
- Body: `{ "phone": "12345" }`

**C03 Send again too soon -> 429 OTP_RATE_LIMITED** (send within a minute of C01)

- `POST {{baseUrl}}/v1/customer/auth/otp`
- Body: `{ "phone": "{{phone}}" }`
- Look at Headers: `Retry-After` (at most 60).

**C04 Verify wrong code -> 401 OTP_INVALID**

- `POST {{baseUrl}}/v1/customer/auth/otp/verify`
- Body: `{ "phone": "{{phone}}", "code": "000000" }`

**C05 Verify right code -> 200**

- `POST {{baseUrl}}/v1/customer/auth/otp/verify`
- Body: `{ "phone": "{{phone}}", "code": "{{otpCode}}" }`
- Script (Post-response):
  ```js
  const b = pm.response.json();
  pm.test('account created on first sign-in', () => pm.expect(b.isNewUser).to.eql(true));
  pm.test('session lasts 90 days', () =>
    pm
      .expect((Date.parse(b.refreshTokenExpiresAt) - Date.now()) / 36e5)
      .to.be.within(2159.9, 2160.1),
  );
  ```

**C06 Same code again -> 401 OTP_EXPIRED** (a code works once)

- Same URL and body as C05.

**C07 Who am I -> 200**

- `GET {{baseUrl}}/v1/customer/me`
- Auth: `Bearer {{customerAccess}}`

**C08 Change name and email -> 200**

- `PATCH {{baseUrl}}/v1/customer/me`
- Auth: `Bearer {{customerAccess}}`
- Body: `{ "name": "Ravi Kumar", "email": "Ravi@HotelGrand.in" }`
- Check the answer: `email` is `ravi@hotelgrand.in` (lower case).

**C09 Live cities -> 200**

- `GET {{baseUrl}}/v1/customer/cities`
- Auth: `Bearer {{customerAccess}}`
- Check: only Hyderabad.

**C10 Refresh -> 200**

- `POST {{baseUrl}}/v1/customer/auth/refresh`
- Body: `{ "refreshToken": "{{customerRefresh}}" }`
- The old refresh token is kept as `oldRefresh` for C12.

**C11 Refresh on the staff routes -> 401 REFRESH_INVALID**

- `POST {{baseUrl}}/v1/staff/auth/refresh`
- Body: `{ "refreshToken": "{{customerRefresh}}" }`

**C12 Reuse old refresh token -> 401 REFRESH_INVALID** (a stolen copy)

- `POST {{baseUrl}}/v1/customer/auth/refresh`
- Body: `{ "refreshToken": "{{oldRefresh}}" }`

**C13 Who am I after reuse -> 401 UNAUTHENTICATED** (the whole session ended)

- `GET {{baseUrl}}/v1/customer/me`
- Auth: `Bearer {{customerAccess}}`

**C14 Log out -> 204**

- First sign in again: set `phone` to `9876500002`, Send **C01**, put the code in `otpCode`,
  Send **C05** (its "account created" check passes again: it is a new number).
- `POST {{baseUrl}}/v1/customer/auth/logout`
- Auth: `Bearer {{customerAccess}}`

**C15 Who am I after logout -> 401 UNAUTHENTICATED**

- Duplicate C07 and rename it.

**C16 Right code after 5 wrong -> 429 OTP_RATE_LIMITED**

- Set `phone` to `9876500003`, Send **C01**, put the code in `otpCode`.
- Send **C04** five times (each 401).
- `POST {{baseUrl}}/v1/customer/auth/otp/verify` Body `{ "phone": "{{phone}}", "code": "{{otpCode}}" }`
- Then Send **C06**: the code is void now (401 `OTP_EXPIRED`).

Finally sign in once more for later parts: set `phone` to `9876500004`, Send **C01**, set
`otpCode`, Send **C05**.

## Part D. Staff app (folder `2 Staff`)

**S01 Send code -> 202**

- `POST {{baseUrl}}/v1/staff/auth/otp`
- Body: `{ "phone": "{{staffPhone}}" }`
- Put the code from the API window in `otpCode`.

**S02 Unknown number -> 202** (same answer, but no code appears in the API window)

- `POST {{baseUrl}}/v1/staff/auth/otp`
- Body: `{ "phone": "9000099999" }`

**S03 Unknown number verify -> 401 OTP_INVALID**

- `POST {{baseUrl}}/v1/staff/auth/otp/verify`
- Body: `{ "phone": "9000099999", "code": "123456" }`

**S04 Verify -> 200**

- `POST {{baseUrl}}/v1/staff/auth/otp/verify`
- Body: `{ "phone": "{{staffPhone}}", "code": "{{otpCode}}" }`
- Check: no `isNewUser` in the answer (staff accounts are never created here).

**S05 Who am I -> 200**

- `GET {{baseUrl}}/v1/staff/me`
- Auth: `Bearer {{staffAccess}}`

**S06 Staff token on the customer app -> 403 FORBIDDEN**

- `GET {{baseUrl}}/v1/customer/me`
- Auth: `Bearer {{staffAccess}}`

## Part E. Super admin sign-in (folder `3 Super admin`)

**A01 Login -> 200**

- `POST {{baseUrl}}/v1/admin/auth/login`
- Body: `{ "email": "{{adminEmail}}", "password": "{{adminPassword}}", "remember": false }`
- Script (Post-response): `console.log("next:", pm.response.json().next);`
- The first time `next` is `totp-setup`: do A02 to A04 straight away (the challenge lasts 5
  minutes). If it says `totp`, the authenticator is already set up: go to A05.

**A02 Setup -> 200**

- `POST {{baseUrl}}/v1/admin/auth/totp/setup`
- Body: `{ "challengeToken": "{{challenge}}" }`
- The secret is saved as `saSecret`, and from now on `{{saCode}}` is always the current code.

**A03 Confirm wrong code -> 401 TOTP_INVALID**

- `POST {{baseUrl}}/v1/admin/auth/totp/setup/confirm`
- Body: `{ "challengeToken": "{{challenge}}", "code": "000000" }`

**A04 Confirm -> 200**

- `POST {{baseUrl}}/v1/admin/auth/totp/setup/confirm`
- Body: `{ "challengeToken": "{{challenge}}", "code": "{{saCode}}" }`
- Script (Post-response):
  ```js
  const b = pm.response.json();
  pm.test('10 recovery codes', () => pm.expect(b.recoveryCodes.length).to.eql(10));
  pm.test('admin session lasts 12 hours', () =>
    pm.expect((Date.parse(b.refreshTokenExpiresAt) - Date.now()) / 36e5).to.be.within(11.95, 12.01),
  );
  ```
- The recovery codes are in the Postman **Console** (bottom bar). Keep them.
- Optional: add the secret to Google Authenticator too. Collection → Variables → copy
  `saSecret` → in the app **+** → **Enter a setup key** → name `Clento`, **Time based**.

**A05 Sign in with code -> 200** (every sign-in from now on: Send A01, then A05)

- `POST {{baseUrl}}/v1/admin/auth/totp`
- Body: `{ "challengeToken": "{{challenge}}", "code": "{{saCode}}" }`

**A06 Reuse code -> 401 TOTP_INVALID**

- Within 30 seconds of A05: Send **A01**, then this.
- `POST {{baseUrl}}/v1/admin/auth/totp`
- Body: `{ "challengeToken": "{{challenge}}", "code": "{{saCode}}" }`
- (Wait for the next 30-second code and Send A05: 200.)

**A07 Recovery code -> 200**

- Send **A01** first.
- `POST {{baseUrl}}/v1/admin/auth/totp`
- Body: `{ "challengeToken": "{{challenge}}", "recoveryCode": "{{saRecovery}}" }`

**A08 Recovery code again -> 401 TOTP_INVALID**

- Send **A01**, then a duplicate of A07 with this name.

**A09 No code at all -> 400 VALIDATION_FAILED**

- `POST {{baseUrl}}/v1/admin/auth/totp`
- Body: `{ "challengeToken": "{{challenge}}" }`

**A10 Who am I -> 200**

- Sign in first (A01, A05).
- `GET {{baseUrl}}/v1/admin/me`
- Auth: `Bearer {{saAccess}}`
- Script (Post-response):
  ```js
  const b = pm.response.json();
  pm.collectionVariables.set('saId', b.id);
  pm.test('super admin with every area', () => {
    pm.expect(b.role).to.eql('super-admin');
    pm.expect(b.permissions.length).to.eql(10);
  });
  ```

**A11 Refresh -> 200** (an admin session never gets longer)

- `POST {{baseUrl}}/v1/admin/auth/refresh`
- Body: `{ "refreshToken": "{{saRefresh}}" }`
- Script (Pre-request): `pm.collectionVariables.set("prevEnds", pm.collectionVariables.get("saEnds"));`
- Script (Post-response):
  ```js
  pm.test('session end did not move', () =>
    pm
      .expect(pm.response.json().refreshTokenExpiresAt)
      .to.eql(pm.collectionVariables.get('prevEnds')),
  );
  ```

**A12 Login remember me -> 200**

- Duplicate A01, Body: `{ "email": "{{adminEmail}}", "password": "{{adminPassword}}", "remember": true }`

**A13 Sign in remember me -> 200**

- Duplicate A05 (send it right after A12).
- Script (Post-response):
  ```js
  pm.test('session lasts 7 days', () =>
    pm
      .expect((Date.parse(pm.response.json().refreshTokenExpiresAt) - Date.now()) / 36e5)
      .to.be.within(167.95, 168.01),
  );
  ```

## Part F. Team, permissions, cities, audit log (folder `4 Settings`)

All requests here use Auth `Bearer {{saAccess}}` unless they say otherwise. If one gives
`UNAUTHENTICATED`, the 15 minutes are up: Send A01 and A05 again.

**T01 Team list -> 200**

- `GET {{baseUrl}}/v1/admin/team?page=1&pageSize=25`

**T02 Invite Venu -> 201**

- `POST {{baseUrl}}/v1/admin/team/invites`
- Body: `{ "email": "venu@clento.local", "role": "store", "allCities": true, "cityIds": [] }`
- Then: the API window shows the invite email with a link `…/accept-invite?token=inv_…`. Put
  everything after `token=` in the `venuInvite` variable.

**T03 Invite Venu again -> 409 EMAIL_TAKEN**

- Duplicate T02 and rename it.

**T04 Invite as Super admin -> 400 VALIDATION_FAILED**

- `POST {{baseUrl}}/v1/admin/team/invites`
- Body: `{ "email": "x1@clento.local", "role": "super-admin", "allCities": true, "cityIds": [] }`

**T05 Invite to unknown city -> 400 CITY_NOT_FOUND**

- `POST {{baseUrl}}/v1/admin/team/invites`
- Body: `{ "email": "x2@clento.local", "role": "store", "allCities": false, "cityIds": ["0b6e1d4a-9f1e-4a51-9b3e-1d2c3b4a5f60"] }`

**T06 Open Venu invite -> 200** (no Auth: this is Venu opening the link)

- `GET {{baseUrl}}/v1/admin/auth/invites/{{venuInvite}}`
- Script (Post-response):
  ```js
  pm.test('invite lasts 7 days', () =>
    pm
      .expect((Date.parse(pm.response.json().expiresAt) - Date.now()) / 36e5)
      .to.be.within(167.5, 168.01),
  );
  ```

**T07 Accept Venu weak password -> 400 PASSWORD_TOO_WEAK** (no Auth)

- `POST {{baseUrl}}/v1/admin/auth/invites/{{venuInvite}}/accept`
- Body: `{ "name": "Venu N.", "password": "short" }`

**T08 Accept Venu -> 200** (no Auth; then do T09 and T10 within 5 minutes)

- `POST {{baseUrl}}/v1/admin/auth/invites/{{venuInvite}}/accept`
- Body: `{ "name": "Venu N.", "password": "venu long password 01" }`

**T09 Setup Venu -> 200** (no Auth)

- `POST {{baseUrl}}/v1/admin/auth/totp/setup`
- Body: `{ "challengeToken": "{{challenge}}" }`

**T10 Confirm Venu -> 200** (no Auth)

- `POST {{baseUrl}}/v1/admin/auth/totp/setup/confirm`
- Body: `{ "challengeToken": "{{challenge}}", "code": "{{venuCode}}" }`

**T11 Who am I Venu -> 200**

- `GET {{baseUrl}}/v1/admin/me`
- Auth: `Bearer {{venuAccess}}`
- Script (Post-response):
  ```js
  const b = pm.response.json();
  pm.collectionVariables.set('venuId', b.id);
  pm.test('store areas only', () =>
    pm.expect(b.permissions).to.eql(['orders', 'products', 'inventory', 'complaints']),
  );
  ```

**T12 Team list as Venu -> 403 FORBIDDEN**

- `GET {{baseUrl}}/v1/admin/team`
- Auth: `Bearer {{venuAccess}}`

**T13 Audit log as Venu -> 403 FORBIDDEN**

- `GET {{baseUrl}}/v1/admin/audit-log`
- Auth: `Bearer {{venuAccess}}`

**T14 Cities as Venu -> 200** (every admin may read cities)

- `GET {{baseUrl}}/v1/admin/cities`
- Auth: `Bearer {{venuAccess}}`

**P01 Get permissions -> 200**

- `GET {{baseUrl}}/v1/admin/roles/permissions`
- Script (Post-response): `pm.collectionVariables.set("matrix", pm.response.text());`

**P02 Give Store the Settings area -> 200**

- `PUT {{baseUrl}}/v1/admin/roles/permissions`
- Body: `{{putBody}}` (exactly that text; the script builds it)
- Script (Pre-request):
  ```js
  const m = JSON.parse(pm.collectionVariables.get('matrix'));
  m.roles.store.settings = true;
  pm.collectionVariables.set('putBody', JSON.stringify(m));
  ```

**P03 Team list as Venu now -> 200** (the change applies at once, no new sign-in)

- Duplicate T12 and rename it.

**P04 Take Settings back -> 200**

- Duplicate P02; in its Pre-request script change `true` to `false`.
- Then Send **T12** again: 403 again.

**P05 Owners without Settings -> 409 PERMISSION_LOCKED**

- Duplicate P02; Pre-request script: replace the middle line with `m.roles.owner.settings = false;`

**P06 Incomplete matrix -> 400 VALIDATION_FAILED**

- `PUT {{baseUrl}}/v1/admin/roles/permissions`
- Body: `{ "roles": { "owner": { "orders": false, "products": true, "inventory": true, "bookings": true, "customers": true, "staff": true, "contracts": true, "complaints": true, "finance": true, "settings": true } } }`

**T15 Make Venu an Owner -> 200**

- `PATCH {{baseUrl}}/v1/admin/team/{{venuId}}`
- Body: `{ "role": "owner" }`

**T16 Team list as Venu the Owner -> 200**

- Duplicate T12 and rename it.

**T17 Demote the last Owner -> 409 LAST_OWNER**

- `PATCH {{baseUrl}}/v1/admin/team/{{venuId}}`
- Body: `{ "role": "store" }`

**T18 Remove the last Owner -> 409 LAST_OWNER**

- `POST {{baseUrl}}/v1/admin/team/{{venuId}}/archive` (no body)

**T19 Change the Super admin -> 409 SUPER_ADMIN_LOCKED**

- `PATCH {{baseUrl}}/v1/admin/team/{{saId}}`
- Body: `{ "role": "store" }`

**T20 Reset the Super admin authenticator -> 409 SUPER_ADMIN_LOCKED**

- `POST {{baseUrl}}/v1/admin/team/{{saId}}/reset-two-factor`

**T21 Remove yourself -> 409 CANNOT_ARCHIVE_SELF**

- `POST {{baseUrl}}/v1/admin/team/{{saId}}/archive`

**T22 Invite Divya -> 201**

- `POST {{baseUrl}}/v1/admin/team/invites`
- Body: `{ "email": "divya@clento.local", "role": "finance", "allCities": true, "cityIds": [] }`
- Script (Post-response): `pm.collectionVariables.set("divyaId", pm.response.json().id);`
- Put the token from her email (API window) in a new variable `divyaInvite`.

**T23 Resend Divya invite -> 204**

- `POST {{baseUrl}}/v1/admin/team/invites/{{divyaId}}/resend`

**T24 Old Divya link -> 404 INVITE_INVALID** (no Auth; the resend replaced it)

- `GET {{baseUrl}}/v1/admin/auth/invites/{{divyaInvite}}`

**T25 Cancel Divya invite -> 204**

- `POST {{baseUrl}}/v1/admin/team/invites/{{divyaId}}/cancel`

**T26 Cancel again -> 404 NOT_FOUND**

- Duplicate T25 and rename it.

**T27 Invite Ram -> 201**

- `POST {{baseUrl}}/v1/admin/team/invites`
- Body: `{ "email": "ram@clento.local", "role": "finance", "allCities": true, "cityIds": [] }`
- Put the token from his email in a new variable `ramInvite`.

**T28 Accept Ram -> 200** (no Auth)

- `POST {{baseUrl}}/v1/admin/auth/invites/{{ramInvite}}/accept`
- Body: `{ "name": "Ram S.", "password": "ram long password 01" }`

**T29 Find Ram -> 200**

- `GET {{baseUrl}}/v1/admin/team?pageSize=100`
- Script (Post-response):
  ```js
  pm.collectionVariables.set(
    'ramId',
    pm.response.json().items.find((m) => m.email === 'ram@clento.local').id,
  );
  ```

**T30 Remove Ram -> 204**

- `POST {{baseUrl}}/v1/admin/team/{{ramId}}/archive`
- Send T29 again: Ram is gone from the list (its script then fails, which is expected).

**Y01 Cities -> 200**

- `GET {{baseUrl}}/v1/admin/cities`
- Script (Post-response):
  ```js
  pm.collectionVariables.set(
    'hydId',
    pm.response.json().items.find((c) => c.code === 'hyderabad').id,
  );
  ```

**Y02 Add Bengaluru -> 201**

- `POST {{baseUrl}}/v1/admin/cities`
- Body: `{ "code": "bengaluru", "name": "Bengaluru", "status": "planned" }`
- Script (Post-response): `pm.collectionVariables.set("blrId", pm.response.json().id);`

**Y03 Add Bengaluru again -> 409 CITY_CODE_TAKEN**

- Duplicate Y02 and rename it (and remove its script).

**Y04 Bad city code -> 400 VALIDATION_FAILED**

- `POST {{baseUrl}}/v1/admin/cities`
- Body: `{ "code": "Bad Code", "name": "X", "status": "planned" }`

**Y05 Rename Bengaluru -> 200**

- `PATCH {{baseUrl}}/v1/admin/cities/{{blrId}}`
- Body: `{ "name": "Bengaluru Urban" }`

**Y06 Last live city -> 409 LAST_LIVE_CITY**

- `PATCH {{baseUrl}}/v1/admin/cities/{{hydId}}`
- Body: `{ "status": "planned" }`

**L01 Audit log -> 200**

- `GET {{baseUrl}}/v1/admin/audit-log?page=1&pageSize=25`
- Check: newest first; entries such as `cities.changed`, `team.archived`,
  `roles.permissions_changed`, `team.invited`, `auth.signed_in`.

**L02 Audit log cities only -> 200**

- `GET {{baseUrl}}/v1/admin/audit-log?entityType=city`

**L03 Audit log bad date -> 400 VALIDATION_FAILED**

- `GET {{baseUrl}}/v1/admin/audit-log?from=2026-13-01`

## Part G. Passwords, as Venu (folder `5 Passwords`)

Venu's access token lasts 15 minutes. If W01 gives `UNAUTHENTICATED`, sign Venu in: duplicate A01
as `W00 Login Venu -> 200` with Body
`{ "email": "venu@clento.local", "password": "venu long password 01", "remember": false }`, then a
duplicate of A05 named `W00b Sign in Venu -> 200` with `{{venuCode}}` as the code.

**W01 Wrong current password -> 401 INVALID_CREDENTIALS**

- `POST {{baseUrl}}/v1/admin/me/password`
- Auth: `Bearer {{venuAccess}}`
- Body: `{ "currentPassword": "not mine at all", "newPassword": "venu long password 02" }`

**W02 Weak new password -> 400 PASSWORD_TOO_WEAK**

- Same, Body: `{ "currentPassword": "venu long password 01", "newPassword": "short" }`

**W03 Change password Venu -> 204**

- Same, Body: `{ "currentPassword": "venu long password 01", "newPassword": "venu long password 02" }`

**W04 Reset for unknown email -> 202** (no Auth; no email appears in the API window)

- `POST {{baseUrl}}/v1/admin/auth/password-reset`
- Body: `{ "email": "nobody@clento.local" }`

**W05 Reset for Venu -> 202** (no Auth)

- Same, Body: `{ "email": "venu@clento.local" }`
- Put everything after `token=` from the email in the API window into `resetToken`.

**W06 Reset with weak password -> 400 PASSWORD_TOO_WEAK** (no Auth)

- `POST {{baseUrl}}/v1/admin/auth/password-reset/confirm`
- Body: `{ "token": "{{resetToken}}", "password": "short" }`

**W07 Reset Venu password -> 204** (no Auth)

- Same, Body: `{ "token": "{{resetToken}}", "password": "venu long password 03" }`

**W08 Venu after reset -> 401 UNAUTHENTICATED** (every session ended)

- `GET {{baseUrl}}/v1/admin/me`
- Auth: `Bearer {{venuAccess}}`

**W09 Reset link again -> 404 RESET_INVALID** (a link works once)

- Duplicate W07 and rename it.

**W10 Venu old password -> 401 INVALID_CREDENTIALS**

- `POST {{baseUrl}}/v1/admin/auth/login`
- Body: `{ "email": "venu@clento.local", "password": "venu long password 02", "remember": false }`

**W11 Venu new password -> 200** (the authenticator is still asked for)

- Same, Body with `"password": "venu long password 03"`
- Script (Post-response): `pm.test("authenticator still needed", () => pm.expect(pm.response.json().next).to.eql("totp"));`

**W12 Reset Venu authenticator -> 204**

- `POST {{baseUrl}}/v1/admin/team/{{venuId}}/reset-two-factor`
- Auth: `Bearer {{saAccess}}`

**W13 Venu login after authenticator reset -> 200**

- Duplicate W11; its script: change `"totp"` to `"totp-setup"`.

## Part H. Security (folder `6 Security`)

**X01 No token -> 401 UNAUTHENTICATED**

- `GET {{baseUrl}}/v1/admin/me` (No Auth)
- Check Headers: `WWW-Authenticate: Bearer`

**X02 Fake token -> 401 UNAUTHENTICATED**

- Same, Auth: `Bearer not.a.token`

**X03 Customer token on admin routes -> 403 FORBIDDEN**

- Same, Auth: `Bearer {{customerAccess}}` (from the last customer sign-in; if it is older than 15
  minutes, sign in again with C01 and C05 and a new `phone`)

**X04 Unknown email -> 401 INVALID_CREDENTIALS**

- `POST {{baseUrl}}/v1/admin/auth/login`
- Body: `{ "email": "nobody@clento.local", "password": "some password 12", "remember": false }`

**X05 Wrong password -> 401 INVALID_CREDENTIALS**

- Same, Body: `{ "email": "{{adminEmail}}", "password": "some password 12", "remember": false }`
- Compare with X04: the `message` is the same, so nobody can tell which emails exist.

**X06 Lockout (send 6 times)**

- `POST {{baseUrl}}/v1/admin/auth/login`
- Body: `{ "email": "lockout-test@clento.local", "password": "wrong password here", "remember": false }`
- Script (Post-response):
  ```js
  pm.test('401 for the first five, then 429', () =>
    pm.expect([401, 429]).to.include(pm.response.code),
  );
  console.log(pm.response.code, 'Retry-After:', pm.response.headers.get('Retry-After'));
  ```
- 1st to 5th: 401. 6th: 429 `SIGN_IN_LOCKED`, `Retry-After` about 900 (15 minutes).

**X07 Security headers -> 200**

- `GET {{baseUrl}}/v1/admin/me`
- Auth: `Bearer {{saAccess}}`
- Script (Post-response):
  ```js
  const h = (n) => pm.response.headers.get(n);
  pm.test('no caching', () => pm.expect(h('Cache-Control')).to.eql('no-store'));
  pm.test('nosniff', () => pm.expect(h('X-Content-Type-Options')).to.eql('nosniff'));
  pm.test('no framing', () => pm.expect(h('X-Frame-Options')).to.eql('SAMEORIGIN'));
  pm.test('HSTS', () => pm.expect(h('Strict-Transport-Security')).to.include('max-age='));
  pm.test('no CORS', () => pm.expect(h('Access-Control-Allow-Origin')).to.eql(undefined));
  ```

**X08 Codes refused while Redis is down -> 503 OTP_UNAVAILABLE**

- Open **Docker Desktop** → **Containers** → expand **clento** → **redis-cache** → **Stop** (■).
- `POST {{baseUrl}}/v1/customer/auth/otp` Body `{ "phone": "9876500020" }`
- Then Send **A01** and **A05**: admin sign-in still works (200).
- Docker Desktop → **redis-cache** → **Start** (▶).

## Part I. Expiry and time limits (folder `7 Expiry`)

Postman can wait for you: a Pre-request script like `setTimeout(() => {}, 61000);` holds the
request for 61 seconds, then sends it (the Send button spins meanwhile). If Postman gives up
before that, open **Settings** → **General** → **Request timeout** and set it to `0`. You can
also just wait by the clock and press Send.

**E01 Code lifetime -> 202**

- Set `phone` to `9876500030`.
- `POST {{baseUrl}}/v1/customer/auth/otp` Body `{ "phone": "{{phone}}" }`
- Script (Post-response):
  ```js
  pm.test('valid 300 s, resend after 60 s', () =>
    pm.expect(pm.response.json()).to.eql({ resendAfterSeconds: 60, expiresInSeconds: 300 }),
  );
  ```

**E02 Resend too soon -> 429 OTP_RATE_LIMITED**

- Duplicate C03; Script (Post-response):
  ```js
  pm.test('Retry-After 1 to 60 s', () =>
    pm.expect(Number(pm.response.headers.get('Retry-After'))).to.be.within(1, 60),
  );
  ```

**E03 Resend after one minute -> 202**

- Duplicate C01; Script (Pre-request): `setTimeout(() => {}, 61000);`
- Put the new code from the API window in `otpCode`.

**E04 Code after 5 minutes -> 401 OTP_EXPIRED**

- Duplicate C05 (remove its script); Script (Pre-request): `setTimeout(() => {}, 301000);`
- Send right after E03; it sends after 5 minutes and is refused.

**E05 Access token after 15 minutes -> 401 UNAUTHENTICATED**

- Sign in a customer first (new `phone`, C01, set `otpCode`, C05).
- Duplicate C07; Script (Pre-request): `setTimeout(() => {}, 905000);`
- Then Send **C10**: 200. The session itself is still valid; only the short access token ended.

**E06 Challenge after 5 minutes -> 401 CHALLENGE_INVALID**

- Send **A01** first.
- Duplicate A05; Script (Pre-request): `setTimeout(() => {}, 301000);`

**E07 Old authenticator code -> 401 TOTP_INVALID**

- Send **A01** first.
- `POST {{baseUrl}}/v1/admin/auth/totp`
- Body: `{ "challengeToken": "{{challenge}}", "code": "{{oldCode}}" }`
- Script (Pre-request): keeps the current code, then waits 65 seconds:
  ```js
  pm.collectionVariables.set('oldCode', pm.collectionVariables.get('saCode'));
  setTimeout(() => {}, 65000);
  ```
- Afterwards Send **A05**: the current code works (200).

**E08 Wrong code -> 401 TOTP_INVALID** (for E09)

- Duplicate A05; Body: `{ "challengeToken": "{{challenge}}", "code": "000000" }`

**E09 Right code after 10 wrong -> 429 SIGN_IN_LOCKED** (10 authenticator guesses in 15 minutes)

- Send **A01**, then **E08** five times. Send **A01**, then **E08** five more times.
- Send **A01**, then this: a duplicate of A05 with this name.
- The lock lasts 15 minutes: normal sign-in (A01, A05) works again after that.

**E10 Lockout over -> 401 INVALID_CREDENTIALS** (15 minutes after X06's 429)

- Duplicate X06 (remove its script), rename it.
- Optional Pre-request: `setTimeout(() => {}, 901000);`

**E11 Reset link after 30 minutes -> 404 RESET_INVALID**

- Send **W05** and put the new token in `resetToken`.
- Duplicate W07; Body password `"venu long password 04"`; Pre-request `setTimeout(() => {}, 1801000);`

**E12 Fourth reset email in an hour -> 429 RESET_RATE_LIMITED**

- Duplicate W05 and rename it; Send it until it is refused (W05 and E11 already used two).

**Long lifetimes.** A session lasts 90 days (customer, staff) or 12 hours (admin), an invite 7
days: too long to wait for in Postman. Their lengths are checked by C05, A04, A13 and T06 above
(the expiry time in the answer), and A11 checks an admin refresh never extends a session. What
happens after the end is checked by the automated tests; to see it here too, ask for the
fast-forward command.

---

## When you are done

- Every request's **Test Results** green means that rule works.
- If one fails, note the request name, the response and its `requestId`: the API window shows
  the same id on every line about that request.
- To run a whole folder again quickly: right-click it → **Run folder**. Requests that need a
  code from the API window (C05, S04, invites, resets) need you to update the variable first.
