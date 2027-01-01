# Project context

What Clento is, who uses it, what the client asked for, and where the project stands. For how it
is built, see [ARCHITECTURE.md](ARCHITECTURE.md). For who builds what and when, see
[BUILD_PLAN.md](BUILD_PLAN.md).

Source: Clento Project Guide and Architecture, v3 draft (7 Dec 2026, Abin Tomy).

## What Clento is

Clento is a commercial housekeeping platform for businesses in Hyderabad. It has a public website
and three applications. The three applications share one backend, so there is one set of
records: a booking made in the customer app is the same booking the admin assigns and the staff
member completes.

## The products

| Product                        | Used by                                                                             | Where it lives                     |
| ------------------------------ | ----------------------------------------------------------------------------------- | ---------------------------------- |
| Public website                 | Anyone                                                                              | Separate repository, already built |
| Customer app (Android and iOS) | Hotels, restaurants, offices, schools, colleges, hospitals and commercial buildings | `apps/customer` (README only)      |
| Staff app (Android and iOS)    | Housekeeping staff. A partner app: staff receive work through it                    | `apps/staff` (README only)         |
| Admin dashboard (web)          | The client's office team                                                            | `apps/dashboard`                   |
| Backend                        | Serves all three apps                                                               | `apps/api` (starter)               |

### Customer app

- Browse products, add to cart, pay online, track orders and deliveries, reorder.
- Request bulk quotations.
- Book services: regular, deep cleaning, laundry, instant, hourly, daily, monthly and
  contract-based.
- Track booking status and see the assigned staff member.
- Manage the company profile and several addresses.
- View contracts and daily service records.
- Download invoices, see payment history and raise complaints.
- Proposed by the client, 1 Jan 2027, not planned into a phase yet
  ([routes/customers.md](routes/customers.md#proposed-1-jan-2027)): business questions by industry at
  sign-up; property, cleaning tasks with photo checks, team attendance, materials and reports.

### Staff app

- Log in. Get alerts for new nearby jobs and accept them.
- See assigned jobs with customer, location and instructions.
- Get job notifications and acknowledge them.
- Mark attendance, update job status, upload before and after photos, mark jobs complete.
- Report problems or delays and view previous jobs.
- A delivery role: assigned deliveries, delivery status and proof of delivery (phase 3).

### Admin dashboard

- See customers, orders, revenue, pending payments, contracts and today's bookings.
- Manage products, prices, categories and warehouse stock, with low-stock alerts.
- Manage orders, deliveries, bookings, customers, contracts and complaints.
- Assign staff and track their availability, attendance and performance.
- Finance: product sales, service revenue, expenses, customer payments, pending invoices, profit
  and loss.

## Client requirements

- The client delivers with its own team: same-day or next-day, depending on stock and location.
- Only orders paid by UPI can be returned. Cash on delivery (COD) orders cannot (1 Jan 2027).
- Customers and stores ask Clento for stock; Clento never asks them (1 Jan 2027).
- Someone who only does sales, or only calls, sees just that side of a customer (1 Jan 2027).
- Urgent service requests have a target response of about 45 minutes where operations allow.
- Job dispatch works like a ride-booking app. When an urgent or instant job comes in, every
  available staff member nearby gets a notification and the first to accept gets the job. The
  others see that it is taken.
- The admin can also assign and reassign jobs manually, by staff availability, customer location,
  type of service and experience.
- Notifications and live service tracking.
- Advanced analytics and support for more cities are built last.

### Client phases and our build phases

The client listed three phases. We build in seven (see [BUILD_PLAN.md](BUILD_PLAN.md)).

| Client phase           | What the client listed                                                                                       | Our build phases                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| 1. MVP                 | Customer registration, catalogue and ordering, service booking, basic admin dashboard and inventory, payment | 1, 2 and 3, released at the end of phase 3                                                                             |
| 2. Business management | Contracts and daily records, staff assignment and delivery tracking, advanced operational reports            | 4, 5 and 6                                                                                                             |
| 3. Expansion           | Dedicated staff app, automated scheduling and workflows, multi-city operations, advanced analytics           | 7 for multi-city and analytics. The staff app and dispatch come earlier (phases 3 to 5): staff receive work through it |

The client asked for a separate estimate and timeline per client phase. Those are not part of
these documents.

## Milestones

- **First release (MVP), end of phase 3.** Customers can register, browse, order, book and pay
  in production, and the admin can assign the job. The Overview, Finance, Contracts and
  Complaints screens stay hidden until phases 4 to 6 connect them.
- **First full demo, end of phase 4.** The journey the client described: a hotel books a service,
  the admin assigns an employee, the employee completes it with before and after photos, and the
  hotel sees the completed record.
- **Phase 5** adds the alert to every nearby staff member (dispatch).

## Team

| Developer | Working branch | Phase 1 module                 |
| --------- | -------------- | ------------------------------ |
| Abin      | `dev-abin`     | Dashboard completion           |
| Nehal     | `dev-nehal`    | Login and roles                |
| Ankith    | `dev-ankith`   | Project setup and environments |

Each module has one developer who builds it, a second who reviews it and a third who tests it on
their own machine (there is no staging). Abin also checks payments, security and the phase demos. Each developer posts a daily
status of three lines: done, next, blocked. See [CONTRIBUTING.md](../CONTRIBUTING.md).

## Current status

The detailed, kept-up-to-date status is in [STATUS.md](STATUS.md): every module and step, every
dashboard screen, what is half done, what comes next and a handoff log.

In short (22 Dec 2026): phase 1. The admin dashboard is **partially** complete, as screens on
mock data; most of what is left needs the backend. Project setup is under way: the shared package,
local PostgreSQL and Redis, the API starter, CI, the generated API client and the outbox exist;
there is no staging, and production comes in phase 3B. Login and roles is built and reviewed. No other business module and no
mobile app project yet. Next: the phase 2 modules, then dashboard refinement.

## Before the build depends on them

These are open items from the guide that block work if left late. The full list of open
decisions is in [decisions/README.md](decisions/README.md).

- **Client accounts.** AWS, Razorpay, Firebase, Google Maps, Apple Developer (needs a D-U-N-S
  number), Google Play and an SMS provider with DLT registration, all in the client's name. Some
  take days or weeks. Each account needs an owner and a start date.
- **SMS DLT registration** should start now: phone login in phase 1 depends on it.
- **Written client confirmation on job dispatch** (see decisions).
- **AWS price** for the first-release setup in the Mumbai region.

## Terms

| Term             | Meaning                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------- |
| Booking          | A customer's request for a housekeeping service (regular, deep, laundry, instant, hourly, daily, monthly) |
| Urgent request   | A booking that needs a response in about 45 minutes. Dispatched the same way as an instant job            |
| Job              | The work a staff member does for a booking. Assigned by the admin or won through dispatch                 |
| Dispatch         | Broadcasting an urgent or instant job to available staff nearby. First to accept gets it                  |
| Order            | A customer's purchase of products, delivered by the client's own team                                     |
| Quotation        | A bulk price request. The admin sets the price, the customer approves, and it becomes an order            |
| Contract         | A recurring service agreement: included services, billing schedule, renewals, credit terms                |
| Daily record     | The record of one day's contract service: staff, arrival and completion times                             |
| Goods received   | Stock received from vendors into a warehouse. A tab of the dashboard's Vendors page                       |
| Vendor           | A company Clento buys products from. The API calls it a supplier                                          |
| Purchase order   | What Clento orders from a vendor to restock its own warehouses. Not a customer's order                    |
| Store            | A physical Clento shop with its own stock by batch, run by a Store manager. Not a warehouse               |
| Stock request    | What a customer or a store asks Clento for; the office sends it or declines it                            |
| Customers' staff | Workers a customer chose. They enrol in the staff app, then Clento invites them to work with it too       |
| Minimum order    | ₹3,000 for an order of products, GST included                                                             |
| Available stock  | On hand minus units reserved by orders still to pack. Every stock figure in the dashboard uses it         |
| Paise            | How money is stored: integer paise, never rupees as decimals                                              |
| `city_id`        | Carried on every address, warehouse, staff, order and booking record from the first migration             |
| Outbox           | The table where each event is saved in the same database step as the order or booking it belongs to       |
| Route group      | `/v1/customer`, `/v1/staff` or `/v1/admin`. The role in the login token decides which one answers         |
