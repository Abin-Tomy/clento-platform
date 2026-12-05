# Clento Platform

B2B commercial housekeeping platform (Hyderabad client). npm workspaces monorepo.

## Stack

- apps/dashboard: Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Phosphor icons (duotone), Plus Jakarta Sans via next/font
- apps/api: not started (backend TBD). packages/shared: not started.
- Node 24.23.0, npm 11 (engine-strict)

## Commands (run from the repo root)

- `npm install`, `npm run dev`, `npm run build`, `npm run lint`, `npm run format`

## Rules

- apps/dashboard/design/tokens.md is the visual source of truth for colours, shapes, type and icons.
- Tokens live in apps/dashboard/src/app/globals.css (@theme). Don't hard-code values that exist as tokens.
- Pages get data only through src/lib/data, which reads mock data from src/mocks. Never import src/mocks from a page or component.
- Data layer: src/lib/data exports async functions (e.g. getOverviewData(), getRevenueSeries(range)) that server-component pages await; types live in apps/dashboard/src/types; mocks are plain typed literals with fixed dates (today is TODAY in src/lib/data/today.ts), so no Date.now(), new Date() or Math.random() at render.
- List pages (bookings first): state lives in the URL. The server page awaits searchParams, validates them with src/lib/list (parseEnum, parsePage, parseQuery) and calls a src/lib/data function; src/components/list (FilterTabs, ListToolbar, ListSearch, ListSelect, Pagination, useListParams) write the URL. Defaults stay out of the URL and any filter change drops ?page=. Tab clicks push a history entry; arrow-key tab moves and search typing replace it.
- Inventory figures (Products, Inventory, low stock) are available stock: on hand minus units reserved by orders still to pack (see src/mocks/products.ts).
- No gradient may use rgba() or transparent. Gradients use opaque colours only.
- Icons: @phosphor-icons/react, weight duotone by default; bold for caret, plus, check, x, dots; fill for star. In server components import from @phosphor-icons/react/ssr.
- This Next.js version differs from older ones: read apps/dashboard/AGENTS.md and node_modules/next/dist/docs before writing Next code.
