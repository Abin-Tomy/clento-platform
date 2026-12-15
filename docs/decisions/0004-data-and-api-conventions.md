# 0004. Data and API conventions

- Status: Accepted
- Date: 2026-12-15
- Proposed by: Ankith, from the cross-check of 0001 to 0003. Accepted by: Abin, Nehal and Ankith,
  2026-12-15

## Context

0001 to 0003 fix the tools and the layout. They leave open how every table and every route
looks, and some of the defaults would quietly break the project's own rules:

- Prisma's `DateTime` becomes PostgreSQL `timestamp` **without** a time zone by default, while
  the rule is "times are stored in UTC".
- "Times in UTC" says nothing about calendar days. Between 00:00 and 05:30 IST it is still the
  previous day in UTC, so "today's bookings" or a daily record dated from UTC lands on the wrong
  day.
- GST invoices need unique, consecutive numbers per financial year. A PostgreSQL sequence skips
  numbers when a transaction rolls back.
- No id format is set. The outbox job id cannot be a plain integer (0003), and sequential ids in
  URLs let one customer guess another's records.
- "Every error has the same shape" names no shape, and the API starter (project setup step 1)
  has to build it.

These need settling before the first migration (Login and roles, phase 1) and the starter's
error handling.

## Decision

### Tables

1. **Ids:** every primary key is a UUID: `String @id @default(uuid()) @db.Uuid`. Never expose
   sequential numbers as ids.
2. **Readable references** (order, booking, quotation and ticket numbers such as `ORD-000123`)
   are a separate unique column, filled from a PostgreSQL sequence. Gaps there are harmless.
3. **Invoice and credit note numbers** come from a counter row per series and financial year,
   updated with `UPDATE ... RETURNING` in the same transaction as the invoice. Never from a
   sequence, because a rolled-back invoice must not leave a gap. The exact format follows the
   accountant's rules (decision 6).
4. **Every table** has `id`, `createdAt` and `updatedAt`. Every address, warehouse, staff, order
   and booking table has a required `cityId` with a foreign key to cities.
5. **Names:** models in PascalCase and fields in camelCase in Prisma. Tables and columns in
   snake_case in PostgreSQL, through `@@map` and `@map`, so hand-written SQL reads naturally.

### Time

6. **Every timestamp** is `DateTime @db.Timestamptz(3)`, never Prisma's default. The database
   and the API process run with the time zone set to UTC.
7. **Calendar days** (a booking's service date, a daily record's date, an invoice date, "today")
   are `DateTime @db.Date` holding the **IST** date. Code that works out "today" or a day's range
   uses the `Asia/Kolkata` helpers in `@clento/shared`, never UTC midnight.

### Money

8. Amounts are whole paise, never floats ([0001](0001-database-access-layer.md)).
9. **Invoices and payments are `BigInt`.** A single invoice for a large contract billed yearly
   could pass the `Int` limit (about ₹2.14 crore), so the team chose `BigInt` over a hard limit
   on invoice size. The full split:
   - **`BigInt`:** every amount on an invoice or a credit note (lines, tax, totals), every payment
     and refund amount, contract values, and totals across many documents (reports, ledgers).
     Credit notes and refunds follow invoices and payments because one can reverse the whole of
     the other; invoice lines follow the total because a yearly contract can be billed on one
     line.
   - **`Int`:** every other amount on one document: a price, and the lines, tax and totals of a
     cart, order, quotation or booking.
   - JavaScript cannot mix `bigint` and `number` in arithmetic (it throws a `TypeError`). Code
     that compares an order total with a payment converts one side explicitly.

### Records that matter later

10. **Never delete or edit final records:** orders, bookings, payments, refunds, invoices, credit
    notes, stock movements and the audit log. They change status, and corrections are new
    records (a credit note, a stock adjustment). Other records may be archived with an
    `archivedAt` timestamp instead of being deleted.

### API

11. **Error shape**, for every error from every route group:

    ```json
    {
      "error": {
        "code": "STOCK_UNAVAILABLE",
        "message": "Only 4 units of Floor cleaner 5L are available.",
        "requestId": "0f3c9a2e-…",
        "fields": [{ "field": "lines[0].quantity", "message": "Must be 4 or fewer." }]
      }
    }
    ```

    - `code` is a stable UPPER_SNAKE_CASE value the apps can switch on; `message` is safe to
      show a person; `fields` appears only for validation errors.
    - `requestId` matches the `X-Request-Id` response header. The API accepts an incoming
      `X-Request-Id` or makes one, and writes it on every log line, so a support ticket can be
      traced.
    - Internal details (stack traces, SQL) never reach the response; they go to the logs and
      Sentry.

12. **Lists** take `?page=` (from 1) and `?pageSize=` (default 25, at most 100) and return
    `{ "items": [...], "page": 1, "pageSize": 25, "total": 340 }`. This matches the dashboard's
    page-based lists.
13. **Money and time in JSON:** money is a whole number of paise; timestamps are ISO 8601 strings
    in UTC (`2026-12-15T04:30:00.000Z`); calendar days are `YYYY-MM-DD` IST dates.

## Consequences

- The first migration (Login and roles) already follows these, so no table needs a later rename
  or type change.
- The starter's exception filter and request-id middleware implement rule 11 once, in
  `apps/api/src/common`, and every module inherits them.
- `@clento/shared` gains IST date helpers (today, start and end of an IST day as UTC instants)
  alongside the money helpers.
- Every rule applies from the first migration. Invoice and credit note number formats wait on
  the accountant ([decision 6](README.md)); rule 3 fixes only how the numbers are allocated.
- Rule 10: the team confirmed that orders and bookings are never deleted, only cancelled (a
  status), and no dashboard screen deletes one. Removing a team member in Settings archives the
  account (`archivedAt`) rather than deleting it.
