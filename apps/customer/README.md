# Customer app (`apps/customer`)

The app that business customers use to order supplies and book housekeeping services. The
customers are hotels, restaurants, offices, schools, colleges, hospitals and commercial
buildings. One React Native codebase with Expo builds both the Android app (Play Store) and the
iOS app (App Store).

## Status

**Not started.** This folder holds only this README. It has no `package.json` yet, so npm does
not treat it as a workspace, and root commands skip it. The Expo project is created at phase 2,
**App starters** (built by Ankith, reviewed by Abin, tested by Nehal; see
[BUILD_PLAN.md](../../docs/BUILD_PLAN.md)). Progress is tracked in
[STATUS.md](../../docs/STATUS.md).

## What it does, by phase

| Phase | Screens and features                                                                                                                           | Backend module                                |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 2     | Phone login; company profile with GSTIN, contacts and several addresses; browse products                                                       | Login and roles, Customers, Catalog and stock |
| 3A    | Cart, checkout and online payment (Razorpay); track orders and deliveries; reorder                                                             | Orders and payments                           |
| 3A    | Book services: regular, deep cleaning, laundry, instant, hourly, daily, monthly; urgent requests; booking status and the assigned staff member | Services and bookings                         |
| 3A    | Cancel orders and bookings; refund status                                                                                                      | Cancellations and refunds                     |
| 3A    | Request a bulk quotation, approve the price                                                                                                    | Quotations                                    |
| 3A    | Push notifications                                                                                                                             | Staff and notifications                       |
| 3B    | Download GST invoices                                                                                                                          | Basic invoices                                |
| 4     | Contracts, included services and daily service records                                                                                         | Contracts and daily records                   |
| 5     | Live tracking of the staff member on the way to a booking                                                                                      | Live tracking                                 |
| 5     | Raise complaints and follow the replies                                                                                                        | Complaints and support                        |
| 6     | Full invoice list, payment history, pending invoices                                                                                           | Invoices and payments                         |

## Rules for this app

The project rules in [CLAUDE.md](../../CLAUDE.md), [CONTRIBUTING.md](../../CONTRIBUTING.md) and
the accepted decisions in [docs/decisions](../../docs/decisions/README.md) apply here. The ones
that matter most for this app:

- **Package:** the package name is `customer`, with `"private": true`
  ([0002](../../docs/decisions/0002-repository-layout.md)). Install and run scripts from the
  repository root; there is one `package-lock.json`, at the root.
- **API:** the app calls only `/v1/customer`, and only through the generated
  `@clento/api-client`. Never hand-write request or response types.
- **Types:** the app keeps its own view types. Only its data layer (one folder, like the
  dashboard's `src/lib/data`) imports API types and maps them to view types. Screens never
  import `@clento/api-client`.
- **Money:** the API sends whole paise. Only the data layer converts, with the `@clento/shared`
  money helpers. Screens show formatted rupees and never do arithmetic on floats.
- **Times and days:** the API sends UTC timestamps and IST calendar days (`YYYY-MM-DD`). Show
  times in IST, and work out "today" with the `@clento/shared` IST helpers, never from the phone's
  own time zone.
- **Errors:** every API error has the shape in
  [0004](../../docs/decisions/0004-data-and-api-conventions.md):
  `{ "error": { code, message, requestId, fields? } }`. Show `message`, switch on `code`, put
  `fields` next to form inputs, and include `requestId` in support reports.
- **Lists** page with `?page=` and `?pageSize=` (at most 100).
- **Shared code** comes only from `packages/*`. Never import from `apps/dashboard` or
  `apps/staff`.
- **Brand:** the logo files, colours and rules are in [docs/brand](../../docs/brand/README.md).
  Make the store icon and splash screen from its SVGs.
- **Secrets:** everything shipped in an app can be read by anyone who installs it. No secret
  goes in the app or in `EXPO_PUBLIC_*` variables: only public values such as the API's base
  URL. Signing keys (`.jks`, `.keystore`, `.p8`, `.p12`) and `.env` files never go in the
  repository.
- **Login tokens** (proposal): keep the refresh token in the phone's secure storage (for example
  `expo-secure-store`), never in plain storage.
- **Payments:** the app never decides that a payment succeeded. It shows the result the API
  confirms after checking Razorpay's signature.
- **Files:** product images and invoice PDFs come from signed S3 links the API gives out.
- **Maps and push:** Google Maps for addresses and live tracking; Firebase Cloud Messaging and
  Apple push for notifications. The accounts are in the client's name (decision 8).

## Creating the project (phase 2, App starters)

1. Choose the Expo SDK version and read Expo's monorepo guide for that version before running
   anything. Recent SDKs set Metro up for npm workspaces themselves; check rather than assume.
2. Create the project in this folder (keep this README). Set `"name": "customer"` and
   `"private": true` in its `package.json`, and delete any lock file it created: the root
   `package-lock.json` is the only one.
3. TypeScript: extend Expo's base and the root base, with `strict` on
   ([0002](../../docs/decisions/0002-repository-layout.md) rule 6). Add only what Expo needs.
4. The Expo SDK fixes its own React and React Native versions, which can differ from the
   dashboard's React 19.3.1. Keep the versions the SDK asks for, and check after `npm install`
   that the app resolves one copy of React (`npm explain react`).
5. Check that Metro resolves `@clento/shared` through its `exports` field. The package builds to
   `dist`, so run `npm run build:packages` first.
6. Add the scripts `start`, `lint` and `typecheck` to the app, and `dev:customer`
   (`npm run start -w customer`) to the root `package.json`. Root `lint` and `typecheck` must then
   cover this app.
7. Add the app's own `.gitignore` for Expo output (`.expo/`, native `android/` and `ios/` folders
   if they are generated).
8. How builds are signed and submitted, and whether iOS builds run on a Mac with Xcode or on a
   cloud service such as EAS Build, is open ([decision 9](../../docs/decisions/README.md)).
   Settle it before the first store build. The Apple Developer account needs the client's
   D-U-N-S number, which can take weeks to get.

## Moving code in from an old repository

If customer app code already exists in another repository, move it here before deleting or
archiving that repository:

1. Check that everything in the old repository is pushed, and write down its last commit, its
   Expo SDK version and any native settings (`app.json` or `app.config.*`, `eas.json`).
2. Copy the source into this folder. Leave behind `.git`, `node_modules`, `.expo`, build output,
   the old lock file, `.env` files and signing keys.
3. Follow steps 2 to 7 of [Creating the project](#creating-the-project-phase-2-app-starters) for
   the package name, TypeScript, React versions and scripts.
4. Replace any hand-written API calls and types with `@clento/api-client` once it exists, and
   move money and date handling to the `@clento/shared` helpers.
5. From the repository root, run `npm install`, `npm run lint`, `npm run typecheck` and
   `npm run test`, and start the app on an Android and an iOS device or simulator.
6. Record the move in [STATUS.md](../../docs/STATUS.md), with the old repository's name and last
   commit.
7. Only then retire the old repository. Archiving it (read-only) rather than deleting it keeps
   its history, which copying files does not bring across.

## Running it

Not available yet. Once the project exists: `npm run db:up` and the API for data, then
`npm run dev:customer` from the repository root, and open the app with Expo on a phone or a
simulator.
