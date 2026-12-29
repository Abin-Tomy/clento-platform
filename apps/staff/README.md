# Staff app (`apps/staff`)

The partner app for the client's housekeeping staff. Staff receive work through it: they get
alerts for jobs, accept them, check in, update status and send photos. The client's delivery
team uses it too, through a delivery role. One React Native codebase with Expo builds both the
Android app (Play Store) and the iOS app (App Store).

## Status

**Not started.** This folder holds only this README. It has no `package.json` yet, so npm does
not treat it as a workspace, and root commands skip it. The Expo project is created at phase 2,
**App starters** (built by Ankith, reviewed by Abin, tested by Nehal; see
[BUILD_PLAN.md](../../docs/BUILD_PLAN.md)). Progress is tracked in
[STATUS.md](../../docs/STATUS.md).

## What it does, by phase

| Phase | Screens and features                                                                              | Backend module          |
| ----- | ------------------------------------------------------------------------------------------------- | ----------------------- |
| 2     | App starter: phone login screen on the generated API client                                       | Login and roles         |
| 3A    | Staff login, availability and attendance; push notifications                                      | Staff and notifications |
| 3A    | Assigned jobs with customer, location and instructions; acknowledge, update status, mark complete | Simple job assignment   |
| 3A    | Delivery role: assigned deliveries, delivery status and proof of delivery                         | Delivery updates        |
| 4     | Full job flow: before and after photos, report problems or delays, previous jobs                  | Job assignment          |
| 4     | Share live location while on duty                                                                 | Staff location          |
| 5     | Alerts for new urgent or instant jobs nearby; accept, and the first to accept gets the job        | Job dispatch            |

## Rules for this app

The project rules in [CLAUDE.md](../../CLAUDE.md), [CONTRIBUTING.md](../../CONTRIBUTING.md) and
the accepted decisions in [docs/decisions](../../docs/decisions/README.md) apply here. The ones
that matter most for this app:

- **Package:** the package name is `staff`, with `"private": true`
  ([0002](../../docs/decisions/0002-repository-layout.md)). Install and run scripts from the
  repository root; there is one `package-lock.json`, at the root.
- **API:** the app calls only `/v1/staff`, and only through the generated `@clento/api-client`.
  The API limits every answer to the logged-in staff member's own jobs.
- **Types:** the app keeps its own view types. Only its data layer (one folder, like the
  dashboard's `src/lib/data`) imports API types and maps them to view types. Screens never
  import `@clento/api-client`.
- **Accepting a job:** the app sends the accept and shows what the API answers. The database
  saves the first accept and refuses later ones; a refusal means another staff member got the
  job. Show that plainly, and never treat a job as taken before the API confirms it.
- **Poor signal (phase 4):** check-ins and photos are saved on the phone and retried until the
  API accepts them. Each retry must be safe to repeat, so the same check-in or photo is never
  recorded twice. Full offline mode is out of scope.
- **Location (phase 4):** sent only while the staff member is on duty. Background location needs
  a clear reason shown to the user and in both store listings, or the stores reject the app.
- **Times and days:** the API sends UTC timestamps and IST calendar days (`YYYY-MM-DD`). Show
  times in IST, and work out "today's jobs" with the `@clento/shared` IST helpers, never from the
  phone's own time zone.
- **Money**, where it appears, arrives as whole paise; only the data layer converts, with the
  `@clento/shared` helpers.
- **Errors:** every API error has the shape in
  [0004](../../docs/decisions/0004-data-and-api-conventions.md):
  `{ "error": { code, message, requestId, fields? } }`. Show `message`, switch on `code`, and
  include `requestId` in problem reports.
- **Shared code** comes only from `packages/*`. Never import from `apps/dashboard` or
  `apps/customer`.
- **Brand:** the logo files, colours and rules are in [docs/brand](../../docs/brand/README.md).
  Make the store icon and splash screen from its SVGs.
- **Secrets:** everything shipped in an app can be read by anyone who installs it. No secret
  goes in the app or in `EXPO_PUBLIC_*` variables: only public values such as the API's base
  URL. Signing keys (`.jks`, `.keystore`, `.p8`, `.p12`) and `.env` files never go in the
  repository.
- **Login tokens** (proposal): keep the refresh token in the phone's secure storage (for example
  `expo-secure-store`), never in plain storage. A disabled staff member's tokens stop working at
  once, so the app must handle being logged out mid-shift.
- **Files:** photos and proof of delivery go straight to S3 through signed links the API gives
  out, never through the API itself.
- **Maps and push:** Google Maps for job locations; Firebase Cloud Messaging and Apple push for
  job alerts. The accounts are in the client's name (decision 8).

## Creating the project (phase 2, App starters)

1. Choose the Expo SDK version and read Expo's monorepo guide for that version before running
   anything. Use the same SDK as the customer app, so both apps share one React Native version.
2. Create the project in this folder (keep this README). Set `"name": "staff"` and
   `"private": true` in its `package.json`, and delete any lock file it created: the root
   `package-lock.json` is the only one.
3. TypeScript: extend Expo's base and the root base, with `strict` on
   ([0002](../../docs/decisions/0002-repository-layout.md) rule 6). Add only what Expo needs.
4. The Expo SDK fixes its own React and React Native versions, which can differ from the
   dashboard's React 19.3.1. Keep the versions the SDK asks for, and check after `npm install`
   that the app resolves one copy of React (`npm explain react`).
5. Check that Metro resolves `@clento/shared` through its `exports` field. The package builds to
   `dist`, so run `npm run build:packages` first.
6. Add the scripts `start`, `lint` and `typecheck` to the app, and `dev:staff`
   (`npm run start -w staff`) to the root `package.json`. Root `lint` and `typecheck` must then
   cover this app.
7. Add the app's own `.gitignore` for Expo output (`.expo/`, native `android/` and `ios/` folders
   if they are generated).
8. How builds are signed and submitted, and whether iOS builds run on a Mac with Xcode or on a
   cloud service such as EAS Build, is open ([decision 9](../../docs/decisions/README.md)).
   Settle it before the first store build. Background location, camera and push permissions
   need their usage texts set before the first build.

## Moving code in from an old repository

If staff app code already exists in another repository, move it here before deleting or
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
`npm run dev:staff` from the repository root, and open the app with Expo on a phone or a
simulator.
