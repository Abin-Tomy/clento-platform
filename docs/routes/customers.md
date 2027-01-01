# Customers: routes

- Status: **Draft**, for agreement by Abin, Nehal and Ankith (see [How a route list moves](README.md#how-a-route-list-moves))
- Drafted: 2026-12-22, by Ankith, for Nehal
- Builds: Nehal. Reviews: Ankith. Tests: Abin ([BUILD_PLAN.md](../BUILD_PLAN.md), phase 2)
- Module: `apps/api/src/modules/customers` (the folder name is part of this draft)

The module owns companies, their contacts and their addresses, and knows which signed-in customer
belongs to which company. It serves registration and the profile in the customer app, and the
dashboard's Customers screens.

**Settle the [open questions](#open-questions) first.** Each has a proposed answer, and the routes
below are written as if the proposals are accepted. Nothing here is built.

## Contents

- [How companies and people work](#how-companies-and-people-work)
- [Routes](#routes): [customer app](#customer-app-v1customer),
  [dashboard](#dashboard-v1admincustomers)
- [Error codes](#error-codes)
- [What other modules get](#what-other-modules-get)
- [Dashboard mapping](#dashboard-mapping)
- [Open questions](#open-questions)
- [Notes for building it](#notes-for-building-it)
- [Proposed, 1 Jan 2027](#proposed-1-jan-2027): sign-up questions by industry, and what customers
  run in the app

## How companies and people work

- **A customer is a company**: a hotel, an office, a school. Orders, bookings and invoices belong to
  the company, not to the person who made them.
- **A contact is a person at the company.** Some can sign in to the app, some are only a name and a
  number. Sign-in itself stays in [Login and roles](login-and-roles.md): phone and a code.
- **A person belongs to one company** at a time (question 1). Their role there is `manager` (changes
  the company, contacts and addresses) or `member` (orders and books) (question 2).
- **Two ways in:**
  1. _They register._ Someone signs in for the first time, has no company, and creates one. They
     become its first manager.
  2. _They are added._ The office, or a manager, adds a contact who may sign in. When that phone
     number signs in, the app asks "Join Kakatiya Hotels?". Nobody is put into a company without
     agreeing.
- **Addresses are places we go to**: deliveries and services. Each is in a live city. The dashboard
  calls them sites.
- **The billing address is separate** and part of the company. It can be anywhere in India, because
  a head office is often in another state (question 3).
- **Suspended companies** can sign in and see their records, but not order or book.

## Routes

### Customer app (`/v1/customer`)

Every route needs a customer's token and works only on the caller's own company. "Manager" means a
member gets `MANAGER_ONLY` (403). Without a company, every route except the first four answers
`COMPANY_REQUIRED` (409).

| Method | Path                                    | Who     | Purpose                               |
| ------ | --------------------------------------- | ------- | ------------------------------------- |
| GET    | `/v1/customer/membership`               | anyone  | Where to go after sign-in             |
| POST   | `/v1/customer/company`                  | anyone  | Register a company                    |
| POST   | `/v1/customer/invitations/{id}/accept`  | anyone  | Join the company that added them      |
| POST   | `/v1/customer/invitations/{id}/decline` | anyone  | Say no                                |
| GET    | `/v1/customer/company`                  | all     | The company profile                   |
| PATCH  | `/v1/customer/company`                  | manager | Change it                             |
| GET    | `/v1/customer/contacts`                 | all     | People at the company                 |
| POST   | `/v1/customer/contacts`                 | manager | Add one                               |
| PATCH  | `/v1/customer/contacts/{id}`            | manager | Change one                            |
| POST   | `/v1/customer/contacts/{id}/remove`     | manager | Remove one; their access ends at once |
| GET    | `/v1/customer/addresses`                | all     | Delivery and service addresses        |
| POST   | `/v1/customer/addresses`                | manager | Add one                               |
| PATCH  | `/v1/customer/addresses/{id}`           | manager | Change one, or make it the default    |
| POST   | `/v1/customer/addresses/{id}/remove`    | manager | Remove one from the list              |

**GET `/membership`** → `200`
`{ "status": "none" | "member", "role": "manager" | "member" | null, "companyName": string | null, "invitations": [{ "id", "companyName", "invitedBy" }] }`.
The app calls it after every sign-in: `none` with invitations asks to join, `none` without goes to
registration, `member` goes home. Invitations are listed only while the person has no company.

**POST `/company`** (register)

```json
{
  "name": "Kakatiya Hotels",
  "businessType": "hotel",
  "cityId": "…",
  "contactName": "Ravi Teja",
  "email": "accounts@kakatiyahotels.in",
  "gstin": "27AAPFU0939F1ZV"
}
```

→ `201` `Company`. `gstin` is optional. `businessType` is `hotel`, `restaurant`, `office`, `school`,
`college`, `hospital`, `commercial-building` or `other`. The company is active at once (question 4).
Addresses are added afterwards; checkout asks for the ones it needs. Errors: `ALREADY_IN_COMPANY`
(409, also for a second tap).

**`Company`** (GET, and what PATCH returns):

```json
{
  "id": "…",
  "name": "Kakatiya Hotels",
  "businessType": "hotel",
  "status": "active",
  "cityId": "…",
  "gstin": "27AAPFU0939F1ZV",
  "billingEmail": "accounts@kakatiyahotels.in",
  "billingAddress": {
    "line1": "Plot 10",
    "line2": null,
    "city": "Mumbai",
    "stateCode": "27",
    "pincode": "400001"
  },
  "createdAt": "2026-12-22T06:30:00.000Z"
}
```

**PATCH** takes any of `name`, `businessType`, `gstin`, `billingEmail` and `billingAddress` (whole,
or `null`). `stateCode` is the two-digit GST state code (36 is Telangana). When both are set, the
GSTIN must start with the billing address's `stateCode`. A change never alters invoices already made.

**Contacts.** `Contact`:
`{ "id", "name", "designation" | null, "phone" | null, "email" | null, "primary": true, "signIn": "none" | "invited" | "active", "role": "manager" | "member" | null }`.
At most 50, so not paged.

- **POST** `{ "name", "designation"?, "phone"?, "email"?, "canSignIn": true, "role": "member" }` →
  `201`. `canSignIn` needs a mobile number and a `role`. The answer is the same whether or not that
  number already uses Clento, so it cannot be used to find out. Errors: `CONTACT_PHONE_TAKEN` (409,
  already a contact of this company).
- **PATCH** takes the same fields, and `"primary": true` (exactly one contact is primary: the one the
  office calls). The phone of someone who signs in cannot be changed, because the phone is their
  sign-in: remove them and add the new number. `CONTACT_PHONE_LOCKED` (409).
- **remove** → `204`. The last manager cannot be removed or made a member: `LAST_MANAGER` (409).
  The primary contact cannot be removed until another is primary: `PRIMARY_CONTACT` (409).

**Addresses.** `Address`:

```json
{
  "id": "…",
  "label": "Tower A",
  "line1": "Tower A, Plot 10",
  "line2": null,
  "locality": "Kukatpally",
  "landmark": null,
  "cityId": "…",
  "pincode": "500072",
  "location": { "lat": 17.4948, "lng": 78.3996 },
  "contactName": "Ravi Teja",
  "contactPhone": "+919848013718",
  "instructions": "Service lift at the back gate",
  "default": true
}
```

- `label`, `line1`, `locality`, `cityId` (a live city) and `pincode` (6 digits) are required.
  `location` is optional now; finding nearby staff needs it from phase 4 (question 5).
- At most 100, so not paged. The first one is the default; making another the default ends its turn.
- **remove** → `204`: it leaves the list but stays on past orders and bookings. If it was the default,
  the oldest one left takes over.

### Dashboard (`/v1/admin/customers`)

`/customers` and `/customers/new`. An admin limited to some cities sees companies whose `cityId` is
one of them (question 6).

| Method | Path                                                    | Area        | Purpose                                    |
| ------ | ------------------------------------------------------- | ----------- | ------------------------------------------ |
| GET    | `/v1/admin/customers`                                   | `customers` | The list                                   |
| GET    | `/v1/admin/customers/summary`                           | `customers` | Totals for the header                      |
| GET    | `/v1/admin/customers/{id}`                              | `customers` | One company with contacts and addresses    |
| POST   | `/v1/admin/customers`                                   | `customers` | Add a customer                             |
| PATCH  | `/v1/admin/customers/{id}`                              | `customers` | Change the company                         |
| POST   | `/v1/admin/customers/{id}/suspend`, `…/reactivate`      | `customers` | Stop or allow new orders and bookings      |
| POST   | `/v1/admin/customers/{id}/contacts`                     | `customers` | Add a contact                              |
| PATCH  | `/v1/admin/customers/{id}/contacts/{contactId}`         | `customers` | Change one                                 |
| POST   | `/v1/admin/customers/{id}/contacts/{contactId}/remove`  | `customers` | Remove one                                 |
| POST   | `/v1/admin/customers/{id}/addresses`                    | `customers` | Add an address                             |
| PATCH  | `/v1/admin/customers/{id}/addresses/{addressId}`        | `customers` | Change one                                 |
| POST   | `/v1/admin/customers/{id}/addresses/{addressId}/remove` | `customers` | Remove one                                 |
| GET    | `/v1/admin/customer-options`                            | any         | Customers to choose from: orders, bookings |
| GET    | `/v1/admin/localities`                                  | any         | Localities in use, for forms and filters   |

**GET list** `?q&businessType&status&cityId&locality&sort=name|newest&page&pageSize` → `200` paged
list of
`{ "id", "name", "businessType", "status", "cityId", "locality" | null, "gstin" | null, "primaryContact": { "name", "phone", "email" }, "addressCount", "createdAt" }`.
`locality` is the default address's. `q` searches name, locality, GSTIN, and contacts' names and
phones.

**GET summary** `?cityId` → `200` `{ "total", "suspended", "newThisMonth" }` (an IST month).

**GET one** → `200` `Company` plus `"contacts": [Contact]`, `"addresses": [Address]` and
`"sameGstin": [{ "id", "name" }]`: other companies with this GSTIN, so the office can spot a double
registration (question 7).

**POST** (add a customer)

```json
{
  "name": "Kakatiya Hotels",
  "businessType": "hotel",
  "cityId": "…",
  "gstin": null,
  "billingEmail": "accounts@kakatiyahotels.in",
  "billingAddress": null,
  "contact": { "name": "Ravi Teja", "phone": "+919848013718", "email": null, "canSignIn": true },
  "address": {
    "label": "Tower A",
    "line1": "…",
    "locality": "…",
    "cityId": "…",
    "pincode": "500072"
  }
}
```

→ `201`, as GET one. The company, its primary contact (a manager) and its first address are saved
together. The contact joins from the app with that number.

**PATCH**, contacts and addresses use the same bodies, rules and errors as the customer app, with one
difference: the office may remove the last manager, for a company whose only user has left.

**GET `/customer-options`** `?q&page&pageSize` → `200` paged list of
`{ "id", "name", "status", "addresses": [{ "id", "label", "locality", "line1", "default" }] }`. It is
open to every admin because the Store role creates orders but cannot open Customers.

**GET `/localities`** `?cityId` → `200` `{ "items": ["Banjara Hills", "…"] }`.

## Error codes

Codes this module adds. `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND` and `CITY_NOT_FOUND` are as in
[Login and roles](login-and-roles.md#error-codes). A wrong GSTIN, pincode or phone is
`VALIDATION_FAILED` with `fields`.

| Code                   | Status | When                                                        |
| ---------------------- | ------ | ----------------------------------------------------------- |
| `COMPANY_REQUIRED`     | 409    | Signed in, but not in a company yet: go to registration     |
| `ALREADY_IN_COMPANY`   | 409    | They already belong to a company                            |
| `COMPANY_SUSPENDED`    | 403    | The office stopped new orders and bookings for this company |
| `MANAGER_ONLY`         | 403    | Only the company's managers may do this                     |
| `CONTACT_PHONE_TAKEN`  | 409    | Another contact of this company has the number              |
| `CONTACT_PHONE_LOCKED` | 409    | The number is how they sign in                              |
| `LAST_MANAGER`         | 409    | The company must keep a manager                             |
| `PRIMARY_CONTACT`      | 409    | Make another contact primary first                          |

Accepting an invitation that was withdrawn, declined or already used gives `NOT_FOUND`.

## What other modules get

- **The caller's company:** a guard for customer routes that puts `companyId` and the role on the
  request. Every customer query in every module is limited by it.
- **`CustomersService`:**
  - `requireCanOrder(companyId)`: refuses with `COMPANY_SUSPENDED`;
  - `getAddress(companyId, addressId)`: Orders and Bookings copy the address onto their record, so
    changing it later never changes a past order;
  - `getBilling(companyId)`: name, GSTIN and billing address, for invoices;
  - `getNames(companyIds)`: for lists in other modules.

**From Login and roles** this module needs one new `AuthService` function: the user with a verified
phone, to match an invitation to the person signing in.

## Dashboard mapping

| Dashboard today                               | API                                                                                                                             |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `Customer.area`                               | `locality` of the default address                                                                                               |
| `Customer.address`, one line                  | `billingAddress`, in parts. The form needs a pincode and a state                                                                |
| `email`, `phone` on the customer              | The primary contact's; `billingEmail` for invoices                                                                              |
| `kind`: contract or retail                    | Not stored: a company is "contract" while a contract is in force (phase 4). The form's Type field becomes the business type     |
| `CustomerSite`                                | `Address`. Its `service` and `staff` (crew) come with Bookings (3A), `paused` with Contracts (4)                                |
| Orders, spent, outstanding, overdue, activity | Orders and payments (3A); until then hidden, not zero. Tabs Contract and Overdue also wait                                      |
| Default sort: biggest spender                 | Name, until 3A                                                                                                                  |
| `isGstin` checks the pattern only             | The API also checks the last character. The example in the form's message, `36AABCU9603R1ZM`, fails that check: use a valid one |
| `cus-061` ids                                 | UUIDs                                                                                                                           |

New, with no screen yet: editing a customer, contacts, several addresses, suspend.

## Open questions

The first three change the most.

1. **Can one person belong to two companies?** An owner of two hotels might want it. **Proposal:** no,
   one at a time; two branches can be two addresses of one company. Allowing it later needs a company
   switcher in the app but no change to stored records.
2. **Do we need roles inside a company?** **Proposal:** yes, just two. `manager` changes the company,
   people and addresses; `member` orders and books. Spending limits and approvals are not planned.
3. **Can the billing address be outside our cities?** [0004](../decisions/0004-data-and-api-conventions.md)
   says every address has a `cityId`, but a company in Hyderabad may be billed in Mumbai, and GST
   depends on the state. **Proposal:** the billing address is plain fields on the company with a GST
   state code, not an address record, so 0004 still holds for every place we go to.
4. **Does the office approve new companies?** **Proposal:** no. A new company can order at once and
   pay online, and the office can suspend it. Approval can be added if false registrations appear.
5. **Map location on addresses.** Google Maps needs the client's account (decision 8), and nearby
   staff alerts need each address's position. **Proposal:** optional now, filled in when the map
   picker exists. Addresses without it are not offered to nearby staff automatically.
6. **Which admins see which customers?** **Proposal:** a company has a home city, chosen when it
   registers, and admins limited to some cities see the companies based there. Orders and bookings
   follow their own address's city.
7. **Two companies with the same GSTIN.** Branches in one state share a GSTIN, and someone may type
   another company's. **Proposal:** allow it and show the office the others with the same number.
   Refusing it would let a typing mistake lock out the real company.
8. **Is GSTIN required?** Without one, a business cannot claim the GST back. **Proposal:** optional,
   because small customers may not have one. The accountant confirms what an invoice without it needs
   (decision 6).
9. **Deleting an account.** Apple and Google require apps that create accounts to let people delete
   them inside the app, and neither this list nor Login and roles has a route for it. **Proposal:** add
   `POST /v1/customer/me/delete` to Login and roles: it signs the person out everywhere, removes their
   name, phone and email, and ends their membership. Orders and invoices stay, because the law
   requires them. The last manager can delete too; the company then has no users.

## Notes for building it

Not part of the agreement; the builder decides.

- **Tables** (`prisma/schema/customers.prisma`): `companies`, `company_contacts` (with an optional
  `user_id`, unique, which makes "one company at a time" a database rule) and `company_addresses`.
  Removed contacts and addresses get `archivedAt`.
- **Races:** accepting is one conditional write (`WHERE user_id IS NULL AND archived_at IS NULL`).
  "Last manager" and "one primary" lock the company's row, as Login and roles does for the last Owner.
- **GSTIN check** goes in `@clento/shared`, so the dashboard, the app and the API use the same one.
- **Order figures in the list** (3A): Orders writes an event, and this module keeps totals per company
  from them. Then the list can sort by spend without reading another module's tables.
- **Audit:** every office change goes to `AuditService`. Changes customers make themselves are not
  admin actions.
- **Tests:** a customer reading another company's address or contact by its id gets `NOT_FOUND`, for
  every route with an id.

## Proposed, 1 Jan 2027

The client wants the admin to see everything about a customer's business, and to suggest services,
products and quantities from it. The dashboard already shows this on sample data
(`/customers/[id]`). **Nothing here is agreed, and there are no routes for it yet.** All three
developers agree it first, like the rest of this draft.

### Sign-up questions

The app asks for the industry, then that industry's questions. Every answer except the industry is
optional and can be changed later. The full list, with keys and types, is
`apps/dashboard/src/lib/data/industryRules.ts`.

| Asked of              | Questions                                                                                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Everyone              | Buildings, floors in each, floor area, parking space, staircases, lifts, garden; employees; own housekeeping staff, main floor type, best time to clean, days open. Washrooms and visitors a day, in the industry's words |
| Hotel                 | Guest rooms, kitchens, restaurants and bars, banquet and meeting halls, swimming pool, laundry, rooms taken                                                                                                               |
| Hospital              | Wards, ICUs, operation theatres, consulting rooms, labs, canteens, beds                                                                                                                                                   |
| Clinic or lab         | Consulting rooms, labs, waiting areas                                                                                                                                                                                     |
| Restaurant or kitchen | Kitchens, dining areas, cold rooms and stores, grease trap, seats                                                                                                                                                         |
| School or college     | Classrooms, labs, halls, canteens, playgrounds                                                                                                                                                                            |
| Office                | Work areas, meeting rooms, pantries, cafeterias, server room, desks                                                                                                                                                       |
| Commercial building   | Offices and shops inside, lobbies, food courts, glass front                                                                                                                                                               |
| Gym or studio         | Workout floors, changing rooms, steam or sauna, swimming pool, members                                                                                                                                                    |
| Apartments            | Flats, corridors, clubhouse, swimming pool, play area                                                                                                                                                                     |
| Factory or plant      | Production halls, clean rooms, warehouses, office areas, canteens, working shifts                                                                                                                                         |
| Shop or showroom      | Sales floors, trial rooms, storerooms, glass front                                                                                                                                                                        |
| Other                 | Rooms and areas, kitchens                                                                                                                                                                                                 |

- `businessType` needs five more values: `clinic`, `gym`, `apartments`, `factory` and `shop`. The
  dashboard shows `school` and `college` as one, because the questions are the same.
- Answers fit one JSON column on the company, checked against the list. The list then belongs in
  `@clento/shared`, so the app, the API and the dashboard ask and check the same things.

### What customers run in the app

These are new features for the customer app, not in [PROJECT_CONTEXT.md](../PROJECT_CONTEXT.md)
before today. Each needs an owner and a phase.

- **Property:** buildings, floors and rooms. The dashboard lays them out from the answers; the app
  would let customers name and change them.
- **Cleaning tasks:** once, daily, weekly or monthly, with a place, a time and a person. Pending, in
  progress, completed, overdue. Before and after photos, then approved or sent back with a reason.
- **Team:** attendance, shifts and work of their own people, next to Clento's staff at their sites.
- **Materials:** what they have left, and a warning when it lasts less than 7 days.
- **Reports:** daily, weekly and monthly.

### Questions to settle

1. **Who approves a finished task,** the customer's manager or Clento's office? The dashboard lets
   the office do it. **Proposal:** either, and the record says who.
2. **How many questions at sign-up?** About 20 is long on a phone. **Proposal:** ask the industry,
   floor area, floors and the industry's main rooms at sign-up, and the rest later under Profile.
3. **Who sets the suggestion rates?** **Proposal:** Clento, in Settings. Until then they are our
   starting figures in `suggestRules.ts`.
