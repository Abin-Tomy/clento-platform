# Route lists

Each backend module's routes are written down here and agreed by all three developers before any
screen or app depends on them ([CONTRIBUTING.md](../../CONTRIBUTING.md#routes-first)). One file
per module, named after it: `login-and-roles.md`, `catalog-and-stock.md`.

| Module                                    | Builds | Status                                   | Phase |
| ----------------------------------------- | ------ | ---------------------------------------- | ----- |
| [Login and roles](login-and-roles.md)     | Nehal  | Draft (built on the proposals, to agree) | 1     |
| [Catalog and stock](catalog-and-stock.md) | Abin   | Draft                                    | 2     |
| [Customers](customers.md)                 | Nehal  | Draft                                    | 2     |

## How a route list moves

1. **Draft.** The module's builder (or whoever drafts for them) writes the routes, request and
   response fields, error codes and permissions, and lists the open questions, each with a
   proposed answer.
2. **Agreed.** Abin, Nehal and Ankith settle the open questions in the pull request that adds or
   changes the file, then change its status to Agreed with the date and names. Screens and apps
   may depend on the routes from then on.
3. **Built.** The module's controllers and DTOs implement the list, `npm run openapi` writes
   them to `apps/api/openapi.json`, and the generated `@clento/api-client` follows. From here
   the OpenAPI file is the exact contract; this file keeps the reasons and the rules the
   OpenAPI file cannot say.

A change to an agreed route is a new pull request to its file, agreed the same way, before the
code changes.

## What every route list follows

These come from the accepted decisions and are not repeated in each file:

- **Route groups** ([route-groups.ts](../../apps/api/src/common/http/route-groups.ts)):
  `/v1/admin` (dashboard), `/v1/customer` (customer app), `/v1/staff` (staff app). The role in
  the access token decides which group answers. Only `/health` lives outside them.
- **Ids** are UUIDs; readable numbers (`ORD-000123`) are separate fields
  ([0004](../decisions/0004-data-and-api-conventions.md) rules 1 and 2).
- **Lists** take `?page=` (from 1) and `?pageSize=` (default 25, at most 100) and return
  `{ items, page, pageSize, total }` (0004 rule 12).
- **Money** is a whole number of paise; **times** are UTC ISO 8601 strings; **calendar days** are
  `YYYY-MM-DD` IST dates (0004 rule 13).
- **Errors** have the shared shape `{ "error": { code, message, requestId, fields? } }`
  (0004 rule 11). A route list names the codes each route can return. `VALIDATION_FAILED` (400)
  and `INTERNAL_ERROR` (500) can come from any route and are not listed.
- **Final records** are never deleted (0004 rule 10). Other records are archived
  (`archivedAt`); a route that removes something says which.
