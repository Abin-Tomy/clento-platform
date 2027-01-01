# Decisions

Open questions, and the record of decisions made. A decision that changes how others build is
written here in the same pull request that acts on it.

## Open decisions

From the Clento Architecture v3 draft, "Open decisions", unless marked otherwise.

| #   | Decision                      | Where it stands                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Needed by                 |
| --- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 2   | Hosting cost                  | The AWS setup is larger than a single small server and has not been priced. Price the first-release setup in the Mumbai region before it is shared                                                                                                                                                                                                                                                                                                                                                                                  | Phase 3B, production      |
| 3   | Job dispatch                  | The client's written requirement is admin-controlled assignment first and automatic later. We plan the nearby-alert, first-to-accept flow from the start, with admin assignment kept. Needs the client's written confirmation                                                                                                                                                                                                                                                                                                       | Before phase 5            |
| 4   | Dispatch timings              | 2 minutes (widen search), 5 minutes (alert admin) and 45 minutes (response target) are proposals to agree with the client                                                                                                                                                                                                                                                                                                                                                                                                           | Before phase 5            |
| 5   | Revenue recognition rule      | When a booking or order counts as revenue in finance reports is not decided                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Phase 6, business reports |
| 6   | GST rules                     | Confirm invoice numbering, tax codes and credit note rules with the client's accountant                                                                                                                                                                                                                                                                                                                                                                                                                                             | Phase 3B, basic invoices  |
| 7   | Release plan                  | Launching the MVP after phase 3 is a proposal and changes the original build plan                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Phase 3                   |
| 8   | Client accounts               | AWS, Razorpay, Firebase, Google Maps, Apple Developer (needs a D-U-N-S number), Google Play and an SMS provider with DLT registration, in the client's name. Each needs an owner and a start date. Start SMS DLT now: phone login depends on it                                                                                                                                                                                                                                                                                     | Phase 1                   |
| 9   | Mobile builds and submission  | _Added, not in the guide._ iOS builds need macOS with Xcode or a cloud service such as EAS Build. Ankith now also works on a Mac, so local iOS builds with Xcode are possible; signing and store submission still need a choice (local or EAS). Choose how both apps are built, signed and submitted                                                                                                                                                                                                                                | Phase 2, app starters     |
| 13  | npm install scripts and audit | _Added, not in the guide._ npm 11.21 warns about every package whose install scripts are not listed in `allowScripts` in the root `package.json`, and says a later release will block them. Prisma's two (`prisma`, `@prisma/engines`) download the schema engine for each machine (Windows, macOS, Linux in CI and Docker). Approve them with `npm approve-scripts prisma @prisma/engines` (pinned to the version) before npm starts blocking. Also accept or override the `effect` advisory, used only by the Prisma CLI          | Project setup step 2, CI  |
| 14  | Testing without staging       | _Added, not in the guide._ The staging environment is dropped (Ankith, 22 Dec 2026), so [0002](0002-repository-layout.md)'s `envs/staging` folder is not made. The client does no testing and leaves it to us (Ankith, 22 Dec 2026). The third developer tests each module locally, and all three test the whole journey before a release. Proposed for where: the first release on production before it opens to customers, with Razorpay test keys; later releases locally, because customers are live. Abin and Nehal to approve |
| 15  | Map service for the dashboard | _Added, not in the guide._ Live map uses OpenFreeMap (OpenStreetMap data) with MapLibre, because the client's Google Maps account does not exist yet. It is free for commercial use and needs no key, but comes with no uptime promise and can stop without notice. Before launch: keep it with a paid or self-hosted plan, or move to Google Maps as ARCHITECTURE.md plans                                                                                                                                                         |

Settled by the guide and not open: staff app offline mode is out of scope (check-ins and photos
are only saved on the phone and retried in poor signal).

## Decided

**Accepted decisions are rules for everyone.** Their short form is in
[CONTRIBUTING.md](../../CONTRIBUTING.md#code-rules-for-every-workspace) and
[CLAUDE.md](../../CLAUDE.md); the decision file is the full version and wins if they disagree.

A decision is written as a file `NNNN-short-title.md` from the template
below, with status **Proposed**, and linked from its row above. When all three developers have
approved it in review, change its status to **Accepted**, move its row here and remove it from
the open list.

| #   | Decision                                                                                                                                                                                               | Date       | File                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ---------------------------------------- |
| 1   | Database access layer: Prisma, with parameterised raw SQL for reports, row locks and location                                                                                                          | 2026-12-15 | [0001](0001-database-access-layer.md)    |
| 10  | Repository layout and workspace names: short app folders, `@clento/*` packages built to `dist`, apps keep their own view types                                                                         | 2026-12-15 | [0002](0002-repository-layout.md)        |
| 11  | API and workers layout: one NestJS app, two entry points, one image, two ECS services; outbox job id `<outbox-id>.<handler>`                                                                           | 2026-12-15 | [0003](0003-api-and-workers-layout.md)   |
| 12  | Data and API conventions: UUID ids, gapless invoice numbers from a counter row, `timestamptz`, IST calendar days, `BigInt` for invoices and payments, no deleting final records, error and list shapes | 2026-12-15 | [0004](0004-data-and-api-conventions.md) |

## Template

```markdown
# NNNN. Title

- Status: Proposed | Accepted | Replaced by NNNN
- Date: YYYY-MM-DD
- Proposed by: name. Accepted by: names

## Context

What we need to decide and why now. The facts and limits that matter.

## Options

What we looked at, with the main gain and cost of each.

## Decision

What we chose.

## Consequences

What changes because of it, what becomes harder, and what to watch.
```
