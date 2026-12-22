# Build plan

The seven build phases, every module, its steps, and who builds, reviews and tests it.

Source: Clento Project Guide, v3 draft (7 Dec 2026), "Build plan" and "Steps by phase". Tick a
step's box in the pull request that finishes it. Partial progress and notes on each step are in
[STATUS.md](STATUS.md).

## How the work is split

- Each module has one developer who builds its backend and connects the finished dashboard
  screens and the app screens to it.
- The next developer in the order **Abin → Nehal → Ankith → Abin** reviews it. The third tests
  it on their own machine, against the real API and local services, with sample data (there is no
  staging environment). So: Abin's modules are reviewed by Nehal and tested by Ankith;
  Nehal's by Ankith and Abin; Ankith's by Abin and Nehal.
- A module starts when the modules it needs have been tested. Two exceptions: the API and app
  starters come first in their phases, and the job routes are agreed before phase 4 so that
  contracts and daily records can start on sample data.
- The dashboard screens the client asked for are finished in phase 1, so later phases only
  connect them to real data.
- A module is done when the checks pass, the reviewer has approved it, the third developer has
  tested it locally and no sample data is left in its screens.

## Milestones

| When            | What                                                                                                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| End of phase 3B | **First release (MVP)** to production. Customers register, browse, order, book and pay; the admin assigns the job. Overview, Finance, Contracts and Complaints screens hidden |
| End of phase 4  | **First full demo**: hotel books, admin assigns, staff completes with photos, hotel sees the record                                                                           |
| Phases 4 to 6   | The hidden screens are shown as each is connected                                                                                                                             |
| Phase 7         | Launch update, advanced analytics, more cities                                                                                                                                |

## Phase 1: Foundation and dashboard

| Module                         | Builds | Reviews | Tests  |
| ------------------------------ | ------ | ------- | ------ |
| Dashboard completion           | Abin   | Nehal   | Ankith |
| Login and roles                | Nehal  | Ankith  | Abin   |
| Project setup and environments | Ankith | Abin    | Nehal  |

**Dashboard completion** — the screens the client asked for, finished on sample data. No
required screen work is left after this phase. Currently partial: most remaining work needs the
backend, so it continues after project setup and the first backend modules (see
[STATUS.md](STATUS.md#dashboard)).

- [ ] 1. Fix the layout problems from the browser check: Overview chart height, the side rail on
      short screens and card heights
- [ ] 2. Build the missing pieces on sample data: the Add staff, New contract and New ticket forms,
      and the booking details that open from a booking card or row
- [ ] 3. Scale the sample data to demo size, with the product photos still missing
- [ ] 4. Test every screen in Chrome, Firefox and Safari
- [ ] 5. Review the changes, then test locally

The full invoice list, the create invoice form and the year picker moved to phase 6 (Ankith, 22 Dec
2026): Finance is hidden at the first release. Their screens were then built early, on sample data
only (23 Dec 2026, see [STATUS.md](STATUS.md)); phase 6 still connects them and issues invoices.

**Login and roles**

- [ ] 1. Phone OTP login for customers and staff, with access and refresh tokens, and the role in
      the token
- [ ] 2. Role checks on the customer, staff and admin route groups, and the audit log
- [ ] 3. Admin users with a password and authenticator app, role permissions and cities, a
      `city_id` on every location, staff, order and booking record, and connect the Settings
      screen
- [ ] 4. Review the changes, then test locally

**Project setup and environments** — built exactly to the accepted decisions
[0001](decisions/0001-database-access-layer.md), [0002](decisions/0002-repository-layout.md) and
[0003](decisions/0003-api-and-workers-layout.md).

- [ ] 1. Create the API starter and the shared code, and set up local PostgreSQL and Redis
- [x] 2. Add automatic checks on every pull request and the generated API client
- [x] 3. Build the outbox table and the worker that relays events
- [ ] 4. Review the changes, then test locally

## Phase 2: Products and customers

| Module            | Builds | Reviews | Tests  |
| ----------------- | ------ | ------- | ------ |
| Catalog and stock | Abin   | Nehal   | Ankith |
| Customers         | Nehal  | Ankith  | Abin   |
| App starters      | Ankith | Abin    | Nehal  |

**Catalog and stock**

- [ ] 1. Products, categories, variants, prices, tax rates and HSN or SAC codes in the API
- [ ] 2. Stock levels, warehouse locations and goods received from manufacturers
- [ ] 3. Low-stock alerts, then connect the Products and Inventory screens and the customer app
      catalog
- [ ] 4. Review the changes, then test locally

**Customers**

- [ ] 1. Customer registration and company profiles with GSTIN
- [ ] 2. Contacts and multiple addresses
- [ ] 3. Connect the Customers screen and the customer app profile
- [ ] 4. Review the changes, then test locally

**App starters**

- [ ] 1. Create the customer and staff app projects with Expo and the shared code
- [ ] 2. Add login screens that use the generated API client
- [ ] 3. Load the local database with the sample data taken from the dashboard's sample data
- [ ] 4. Review the changes, then test locally

## Phase 3A: Orders, bookings and first jobs

| Module                    | Builds | Reviews | Tests  |
| ------------------------- | ------ | ------- | ------ |
| Orders and payments       | Abin   | Nehal   | Ankith |
| Services and bookings     | Ankith | Abin    | Nehal  |
| Staff and notifications   | Nehal  | Ankith  | Abin   |
| Cancellations and refunds | Abin   | Nehal   | Ankith |
| Delivery updates          | Nehal  | Ankith  | Abin   |
| Quotations                | Ankith | Abin    | Nehal  |
| Simple job assignment     | Nehal  | Ankith  | Abin   |

**Orders and payments**

- [ ] 1. Cart and checkout with stock reservation
- [ ] 2. Razorpay payment and verified webhooks, each handled once
- [ ] 3. Delivery slots, assignment to the client's own delivery team and delivery status
- [ ] 4. Reorder, then connect the Orders screen and the customer app
- [ ] 5. Review the changes, then test locally

**Services and bookings**

- [ ] 1. Service types, and regular, deep cleaning and laundry bookings
- [ ] 2. Instant, hourly, daily and monthly bookings, and urgent requests
- [ ] 3. Status tracking, then connect the Bookings screen and the customer app booking screens
- [ ] 4. Review the changes, then test locally

**Staff and notifications**

- [ ] 1. Staff records, availability and attendance
- [ ] 2. Staff app login
- [ ] 3. Push notifications for customers, staff and admin sent by the workers, then connect the
      Staff screen
- [ ] 4. Review the changes, then test locally

**Cancellations and refunds**

- [ ] 1. Cancellation rules for orders and bookings
- [ ] 2. Razorpay refunds, returned stock added back to inventory, refund status in the apps
- [ ] 3. Review the changes, then test locally

**Delivery updates**

- [ ] 1. A delivery role in the staff app with assigned deliveries and status
- [ ] 2. Proof of delivery, with the admin still able to update the status
- [ ] 3. Review the changes, then test locally

**Quotations**

- [ ] 1. Bulk quotation requests and the admin's price
- [ ] 2. Customer approval, and the quote becomes an order
- [ ] 3. Review the changes, then test locally

**Simple job assignment** — moved forward from phase 4 so the first release can run.

- [ ] 1. The admin picks a staff member for a booking
- [ ] 2. The staff member sees the job in the app and completes it
- [ ] 3. Review the changes, then test locally

## Phase 3B: Invoices, testing and first release

Phase 3B ends with the first release (MVP) to production.

| Module                          | Builds | Reviews | Tests  |
| ------------------------------- | ------ | ------- | ------ |
| Basic invoices                  | Abin   | Nehal   | Ankith |
| Production, testing and release | Ankith | Abin    | Nehal  |

**Basic invoices** — moved forward from phase 6 so the first release can bill.

- [ ] 1. GST invoices with numbering, tax rates and HSN or SAC codes
- [ ] 2. Credit notes for cancellations and refunds
- [ ] 3. PDF invoices stored in S3 with signed download links, and the download button in the
      customer app
- [ ] 4. Review the changes, then test locally

**Production, testing and release**

- [ ] 1. Build production on AWS with Terraform, with separate Redis instances for the cache and
      the queues, then add deployment, backups and monitoring
- [ ] 2. Store listings and app submission to the Play Store and the App Store
- [ ] 3. Hide the Overview, Finance, Contracts and Complaints screens until they are connected in
      phases 4 to 6
- [ ] 4. Review the changes, then test locally
- [ ] 5. Test the whole journey ourselves (all three; the client does no testing), on production
      before it opens to customers, with Razorpay test keys (proposed,
      [decision 14](decisions/README.md))
- [ ] 6. Fix what we find, then release the first version (MVP) to production

## Phase 4: Jobs and contracts

| Module                      | Builds | Reviews | Tests  |
| --------------------------- | ------ | ------- | ------ |
| Job assignment              | Nehal  | Ankith  | Abin   |
| Staff location              | Ankith | Abin    | Nehal  |
| Contracts and daily records | Abin   | Nehal   | Ankith |

**Job assignment**

- [ ] 1. Full job assignment: the admin assigns and reassigns jobs, building on the simple
      assignment from phase 3
- [ ] 2. Job notifications, acknowledgement and status updates
- [ ] 3. Arrival and completion times, before and after photos, problem reports and previous
      jobs; save check-ins and photos on the phone and retry them in poor signal; then connect
      the assign screen and the staff app job screens
- [ ] 4. Review the changes, then test locally

**Staff location**

- [ ] 1. The staff app shares live location while on duty
- [ ] 2. Store the latest location and whether the staff member is available
- [ ] 3. Find available staff near an address
- [ ] 4. Review the changes, then test locally

**Contracts and daily records**

- [ ] 1. Active contracts, included services, billing schedule, renewal alerts, credit terms and
      recurring invoices created from the billing schedule
- [ ] 2. Daily records with staff, arrival and completion times
- [ ] 3. Connect the Contracts screen and the customer app contract and record screens
- [ ] 4. Review the changes, then test locally

At the end of this phase the first full demo works, with the admin assigning the job.

## Phase 5: Dispatch and support

| Module                 | Builds | Reviews | Tests  |
| ---------------------- | ------ | ------- | ------ |
| Job dispatch           | Nehal  | Ankith  | Abin   |
| Live tracking          | Ankith | Abin    | Nehal  |
| Complaints and support | Abin   | Nehal   | Ankith |

**Job dispatch**

- [ ] 1. Send a new urgent or instant job to every available staff member nearby. Contract and
      scheduled work stays assigned in advance
- [ ] 2. Accept in the staff app: the database saves the first accept and refuses later ones
- [ ] 3. Tell the other staff the job is taken. Add the escalation: widen the search after 2
      minutes with no accept, alert the admin after 5 minutes, tell the customer if the 45-minute
      target is at risk, and start again if the assigned person cancels
- [ ] 4. Keep admin assign and reassign working beside it
- [ ] 5. Review the changes, then test locally

**Live tracking**

- [ ] 1. Share the assigned staff member's location with the customer
- [ ] 2. Arrival estimate
- [ ] 3. Customer map screen in the app
- [ ] 4. Review the changes, then test locally

**Complaints and support**

- [ ] 1. Tickets linked to a booking and a staff member
- [ ] 2. Replies and internal notes
- [ ] 3. Connect the Complaints screen and the customer app complaint screens
- [ ] 4. Review the changes, then test locally

## Phase 6: Money and reports

| Module                | Builds | Reviews | Tests  |
| --------------------- | ------ | ------- | ------ |
| Invoices and payments | Abin   | Nehal   | Ankith |
| Business reports      | Nehal  | Ankith  | Abin   |
| Overview              | Ankith | Abin    | Nehal  |

**Invoices and payments**

- [ ] 1. Full invoice list, building on the basic invoices from phase 3 and the recurring
      contract invoices from phase 4
- [ ] 2. Payment history and pending invoices, then connect the Finance screen and the customer
      app. Includes the Finance screens moved from phase 1: the full invoice list, the create
      invoice form and the year picker
- [ ] 3. Review the changes, then test locally

**Business reports**

- [ ] 1. Product sales and service revenue
- [ ] 2. Business expenses and profit and loss, once the rule for counting revenue is decided
- [ ] 3. Staff performance, then connect the report screens
- [ ] 4. Review the changes, then test locally

**Overview**

- [ ] 1. Dashboard totals read from the other modules
- [ ] 2. Connect the Overview screen to real data
- [ ] 3. Review the changes, then test locally

## Phase 7: Launch and expansion

| Module             | Builds    | Reviews | Tests  |
| ------------------ | --------- | ------- | ------ |
| Launch             | All three | —       | —      |
| Advanced analytics | Ankith    | Abin    | Nehal  |
| More cities        | Abin      | Nehal   | Ankith |

**Launch**

- [ ] 1. Update the apps in the Play Store and the App Store
- [ ] 2. Final testing of the whole system ourselves (all three), locally (proposed,
      [decision 14](decisions/README.md))
- [ ] 3. Fix what we find, then release the update to production

**Advanced analytics**

- [ ] 1. Build the data behind the Analytics screen
- [ ] 2. Connect the Analytics screen
- [ ] 3. Review the changes, then test locally

**More cities**

- [ ] 1. Add the city picker and the second city, since every record already carries a `city_id`
      from phase 1
- [ ] 2. Show and choose the city on the dashboard and in the apps
- [ ] 3. Review the changes, then test locally
