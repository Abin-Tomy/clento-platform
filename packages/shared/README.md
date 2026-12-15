# @clento/shared

Money and time helpers used by the API, the dashboard and, later, the mobile apps
([0002](../../docs/decisions/0002-repository-layout.md)). Plain TypeScript, built to `dist` as
ES modules.

## Rules

- No React, React Native, DOM or Node-only code: everything here must run in every app.
- Depend on it by name (`"@clento/shared": "*"`), never by a relative path.
- Change it with care: all three apps use it. Every function has a test in `test/`.

## What it holds

| Export                                | What it does                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `rupeesToPaise(rupees)`               | Rupees as typed (`19.99`, `"1250.5"`) to whole paise, read exactly; refuses more than 2 decimals |
| `paiseToRupees(paise)`                | Paise to rupees, for display only                                                                |
| `toPaiseNumber(paise)`                | A `number` or `bigint` of paise to a `number`, refusing values JavaScript cannot hold exactly    |
| `isPaise(value)`                      | True for a whole, exactly held number of paise                                                   |
| `MAX_INT_PAISE`                       | The PostgreSQL `integer` limit, about ₹2.14 crore, for `Int` amounts                             |
| `istDateOf(instant)`                  | The IST calendar day (`YYYY-MM-DD`) of a moment                                                  |
| `istDayRange(day)`                    | The start and end (exclusive) of an IST day, as UTC instants, for "today's bookings" queries     |
| `shiftIstDate(day, days)`             | An IST day plus or minus some days                                                               |
| `isIsoDate(day)`                      | True for a real `YYYY-MM-DD` date                                                                |
| `IST_TIME_ZONE`, `IST_OFFSET_MINUTES` | `Asia/Kolkata` and its fixed +05:30 offset (India has no daylight saving time)                   |

Money is stored and sent as whole paise; which amounts are `Int` and which `BigInt` is in
[0004](../../docs/decisions/0004-data-and-api-conventions.md), rule 9.

## Scripts (`npm run <script> -w @clento/shared`)

| Script      | What it does                                                     |
| ----------- | ---------------------------------------------------------------- |
| `build`     | Compile `src` to `dist`. The root `build` and `typecheck` run it |
| `dev`       | Rebuild on save, while changing the package                      |
| `typecheck` | Type-check without writing files                                 |
| `test`      | Build, then run the tests with Node's test runner                |
