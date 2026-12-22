# Clento dashboard design tokens (from Clento_Dashboard_UI_v9.pdf)

## Colour

- ink / rail / primary button: #0B0B0B
- dark-end #2E2C4A: end stop of the dark gradient card only (never a solid)
- lavender accent (badges, dots, login button): #B9B4FF
- violet (charts, links, active dots): #7B6FE0
- violet text on pale: #4B3FB8
- pale lavender fill (selected chip, metric): #E4E0FF / #ECE9FF
- page background: white with ONE lavender glow top right. Use OPAQUE stops only:
  radial-gradient(760px 460px at 100% -12%, #E2DEFF 0%, #EEEBFF 30%, #F8F7FF 48%, #FFFFFF 66%)
  Never use rgba or "transparent" in gradients (PDF viewers turn them pink).
- card: linear-gradient(165deg, #FFFFFF 0%, #F4F3FC 100%), border 1px #F0EFF8, no shadow
- selected metric card (dark tone): linear-gradient(135deg, ink, graphite-2) = #0B0B0B 0% to #2A2A2E 100%
- muted text: #7A7A75, line: #E6E6E1
- status: green text #1E8A5C on #DDF3E7, red #C93B3B on #FADFDF, amber #B7791F on #FBEFD2 (use sparingly, chips only)
- No pink or violet gradients on buttons, badges or cards. Solid black or pale lavender instead.

## Shape

- card radius: 44px 44px 44px 14px (large cards), 28px (small cards)
- buttons, inputs, chips: full pill
- rail: floating, 14px from edges, radius 36px, closed width 78px, open width 262px
- active nav item: white tab flush to the rail's right edge, left radius 26px, with concave 24px fillets above and below (SVG, not radial-gradient, so no seams)
- page content gap between cards: 22px, card padding 26px 28px
- content frame at 1440x900 (measured on 03, 07, 09): topbar and breadcrumb row 18px from the top (40px tall, bottom at 58), content 28px from the right edge, 18px right of the open rail (content x 294, width 1118) and 20px right of the closed rail (content x 112, width 1300)

## Type

- Plus Jakarta Sans 400, 500, 600, 700, 800
- page title 36 to 44px, weight 700, letter-spacing -0.045em
- PageHeader title 44px (measured on 07 and 09: cap top y 72), subtitle 13px muted 3px under it
- exception, login heading only ("Welcome back", screens/20-login.png): 42px, weight 700, letter-spacing -0.015em (40px below 900px wide). Every other title keeps -0.045em.
- card title 15 to 16px weight 700; body 13px; small 11 to 12px muted

## Icons and imagery

- Phosphor icons, duotone (bold for caret, plus, check, x, dots; fill for star)
- Illustrations: unDraw SVGs in assets/illustrations, primary colour via currentColor, set to #8B80F2 (login #6B5CE7, measured in screens/20-login.png)
- Product photos: assets/products (Unsplash, free licence). Placeholders only. Replace with client photos later.

## Additions (v9 decisions)

- mist #F6F6F8: small fills only (icon chips, table stripes, hovers). Large cards use the card gradient above.
- inputs, selects, search fields: white with a 1px line border (#E6E6E1), 38px tall, full pill. Textareas use radius 22px.
- fields and list controls inside a card (tone card, surface card): white with a 1px pale-strong (#E4E0FF) hairline, lavender on hover, so they read on the card's near-white gradient.
- graphite-2 #2A2A2E: solid dark secondary cards. #2E2C4A is used only as the end stop of the dark gradient card (#0B0B0B to #2E2C4A, 135deg).
- Violet gradients (#7C6FF0 to #B9A8FF) are NOT used. Lavender solids only. The only gradients in the UI are the page glow, the card surface, the dark card, the selected metric card and the login panel and blob (below).
- screens/01-design-system.png was regenerated to match this file.

## Additions (steps 3 and 3b)

- mist-strong #ECECF0: hover on mist fills (secondary button, icon button)
- chip #EDEDE9: neutral chip background, inactive tab count pill
- control-border #C9C9D2: unchecked checkbox border
- line-soft #F1F1ED: table row separators (screens 07, 09)
- toast #16211C: toast surface (screen 19)
- toast-icon #3A3A3A: toast icon circle (screen 19)

## Login (step 4, measured from screens/20-login.png)

- login-night #2A2553: top-right stop of the login panel gradient. Panel: radial-gradient(1600px 800px at 100% 0%, #2A2553 0%, #1E1B3F 30%, #16142F 45%, #111022 66%, #0C0C0D 89%, #0B0B0B 100%)
- pale-soft #F0EEFF: login decorative dots and blob highlight. Blob: linear-gradient(135deg, #F0EEFF, #E4E0FF); inner blob: linear-gradient(135deg, #E4E0FF, #D7D0FF)
- status-red-light #FFB4B4: error text and invalid outline on the dark login panel (status-red is too dark there)
- login layout: full screen, white, no card frame (the reference's 1300x760 card was dropped). From 900px wide the dark panel is clamp(560px, 55%, 820px) wide (712px at 1300px) and its wave edge stretches with the screen height; below 900px it stacks. Inputs on the panel 54px, white at 10%; login button lavender 56px

## Rail (dark sidebar)

- spacing (supersedes the stepped row heights below): the middle nav rows flex with the room. Closed: 38px tabs in rows of 44px preferred (40 to 46px), separators 19px preferred (at least 11px), icons 22px. Open: 36px tabs in rows of 39px preferred (36 to 40px), group labels 28px preferred (at least 16px) with the text sitting low, next to its group; up to 860px tall the labels give way to thin separators and the city pill is hidden. Below the floors the nav region scrolls, keeping the active tab in view.
- rail-text #8E8E98: icons and labels in the closed rail
- rail-text-open #9A9AA2: text and icons in the open rail (search pill, city, sign out)
- rail-label #6C6C76: small labels in the open rail (group headings, CITY, user role)
- rail-surface #1A1A1E: pills inside the rail (city switcher, search)
- rail-surface-2 #1F1F23: small round buttons in the rail
- rail-kbd #393939: the Ctrl K chip in the open rail's search pill (03, 05, 07), 17px tall, 10px text at white 70%
- rail-sep #26262B: separators between rail groups
- closed rail (09-products): icons 24px, items 46px apart (44px since step 13, which added Assign staff from 02-navigation's menu structure; open rail items 39px to 38px), active tab 42px; search icon centre y 108, 10px from an item to the separator below and 5px from a separator to the next item; badge dot 9px (5px lavender, 2px ring); there is no expand button (see Rail toggle below), and sign out lives only in the open rail's footer
- short screens (step 1 of Dashboard completion): the rail never scrolls down to 600px tall. The --rail-* variables on .app-rail in globals.css step the tabs and rows down at 890, 858, 800, 740 and 660px tall; the smallest tab is 28px. Change those variables, not the components.
- open rail (03, 05 and 07 agree): logo 44px at x 34 y 32 (also the collapse control); city pill y 86-131 and search pill y 140-175 (icons at x 40 and 38); group labels at x 40, 6px above and 2px below; items 37px tabs from x 26, 39px apart, icon centre x 52, label x 76; count badges 15px tall, 11px semibold, right edge x 245; footer pill y 814-867

## Overview (step 5, measured from screens/03-overview.png)

- chart-grid #ECE6D6: chart grid lines and baseline, 1px, spanning only the plotted x range
- chart-stripe #E6E4EF: 1px vertical stripes every ~5px under the revenue line (the area fill; opaque, no gradient)
- radius-tile 34px 34px 34px 10px: the three flat stat tiles (mist, or solid ink when highlighted), padding 18px 20px
- radius-hero 56px 56px 56px 14px: the hero card (flat mist), illustration overflowing top and bottom
- chart lines: revenue ink 2px, orders violet 2px, previous period muted 1.5px dashed; hover crosshair muted 1px dashed 2/4; tooltip on toast with white text

## Bookings board (step 6, measured from screens/05-bookings.png)

- cream #F1ECDF: key chips (Ctrl K in the topbar search, Esc) with muted regular 11px text, 17px tall; also the loading skeletons in 19
- cream-strong #E4DDCD: the count pill in a board column header (10px muted text)
- board #F1F1EE: board columns, radius-board 18px, 12px side padding, 23px between columns
- radius-board-card 26px 26px 26px 8px: booking cards on the board (card surface gradient), 12px inset, 9px apart
- view tabs (Board / List / Calendar / Map): 32px pills, ink when active, mist with a muted label otherwise
- list controls: 36px borderless pills, mist on the page (05), white on a card (07, 09); muted label and placeholder
- board chips: 19px tall, 12px semibold (Urgent and Unassigned dark, On site neutral, Rated accent); status colours are not used on the board

## Orders (step 7, measured from screens/07-orders.png)

- figures: four compact stat cards (StatCard shape compact), 75px tall, 23px apart, label glyphs 15px below the top, delta centred on the value; list card 10px below
- status tabs on a card: 32px pills, ink when active, white with a muted label otherwise, 7px apart
- table: header row 42px, rows 51px, 16px checkboxes, outer cells 10px from the table edge, inner cells 12px
- chip-ink #3A3A36: neutral chip label and dot; violet-deep #3B2F8F: accent chip label and dot (Paid, Delivered); Overdue is the dark chip; status colours are not used
- pagination: Previous / Next as 26px mist pills, 6px apart

## Overview fit (step 19 follow-up)

- the page fits one screen from about 730px tall: the chart's plot height follows the viewport (components/overview/frame.ts). Up to 840px tall the hero is 172px (title 32px), the stat tiles 113px and the gaps 14px.
- both columns end on the same line: the analytics card and the low stock card take the height that is left. From 880px tall the low stock card lists 3 low products, from 1000px 5, each opening its product.
- the hero illustration stays inside the hero card: 12px from top and bottom, 40px from the right.

## Stacked cards on narrow windows

- when side-by-side cards stack (below 960px of page width, 1100px on Assign staff and Complaints), each card keeps its natural height and the page scrolls. Never let stacked cards share one screen height: they get cut off.

## Phones

Below 768px wide, or below 480px tall (a phone held sideways). In classes: the `phone:` variant (globals.css); in handlers: `isPhone()` (src/lib/use-phone.ts, the same query). Wider screens are not affected: never change a desktop value to fix a phone, add a `phone:` one. A few form rows use `@max-[480px]` instead, because they depend on the width of their own form.

- page: the document scrolls, 16px side margins, 14px between cards, card padding 18/16, title 26px. No breadcrumb. The header's button stays beside the title.
- top bar: sticky, with a menu button. The menu is an ink drawer from the left (MobileNav.tsx), 320px or 84% of the screen; swipe, Escape or a tap beside it closes it.
- controls: 44px tall. Small text links take `.touch-area`, which widens the tap area without moving anything. Inputs use 16px text, or iOS zooms the page in.
- tabs and filters: one row that scrolls sideways (`.phone-row`; Tabs does it itself), with search on its own line above.
- tables: each row is a card. A DataTable column says where its cell goes with `phone`: title, aside (right of the title), plain, field (with its column name, the default), end or hide. The title's link covers the whole card.
- side panels: a sheet from the bottom (SidePanel.tsx). Dialogs are bottom sheets too; quick search drops from the top.
- forms: Save and Cancel sit in a bar fixed to the bottom (PhoneBar.tsx; `phoneActions="bar"` on PageHeader). Toasts appear above it.
- bookings: board columns are 84% of the screen and swipe; the calendar is a list by hour; the map starts at its middle with the list below.

## Motion

Motion shows what a person's action changed. A page at rest does not move: no staggered entrances, no counting numbers, no lift on every card.

- tokens: `ease-settle` cubic-bezier(0.22, 1, 0.36, 1) for things that arrive or slide into place; `ease-glide` cubic-bezier(0.4, 0, 0.2, 1) for things that leave, resize or fade. `--speed-out` 110ms, `--speed-in` 180ms, `--speed-move` 320ms. Leaving is always quicker than arriving.
- leaving: components/ui/Presence.tsx keeps an element until its CSS transition ends (usePresence; ModalPresence for a dialog mounted only while open). The page behind is usable at once.
- dialogs (.modal): fade with a small settle from 97%, 180 to 260ms; fade out in 110ms. Browsers without the overlay property skip the exit.
- booking card to details (board only): the card itself grows into the dialog and shrinks back, 300ms, a view transition named booking. The one showpiece; do not copy it to every list.
- menus and dropdown lists (.popup): grow from the edge that touches their button, 130 to 200ms; out in 90ms.
- toasts (.toast-row): each opens its own space, so the others glide. Form action bar (.action-bar): up 20px from the bottom edge and back down.
- errors, added form lines (.reveal): their height opens, so what is below slides instead of jumping. New table rows, board cards and messages (.row-enter) fade in, 150ms.
- a record just added (data-fresh): pale row, or violet card outline, for about 3 seconds.
- chart bars and map pins (.glide): move to the new value or place, 420ms.
- rail: the active tab is a white layer (.rail-tab) that slides from the old item to the new one on navigation, 380ms cubic-bezier(0.22, 1, 0.36, 1), behind the icons; the new item's icon turns ink 150ms in. Rail icons scale or nudge 2px on hover.
- rail toggle (no expand or collapse button): resting the mouse on the closed rail for 200ms peeks it, widening it to the open width over the page (300ms, the page keeps its width) and sliding labels and counts out beside the icons, which stay put; it closes 250ms after the pointer leaves, or on Escape. The logo is the toggle: click it (or press [) to keep the menu open, where the page makes room (400ms), or to collapse it; on hover or focus the mark turns into a sidebar icon. While peeking, a "Keep open [" hint sits beside the wordmark. Closed-rail tooltips show on keyboard focus only.
- pill tabs (Tabs: status, view and Weekly/Monthly tabs): one ink pill slides to the selected tab, 320ms cubic-bezier(0.22, 1, 0.36, 1), over the other tabs' fills and under their labels (.tab-indicator in globals.css); the label turns white as it arrives.
- settings menu: 240px wide on every tab (so switching never moves the layout), rows 40px tall and 4px apart, 18px icons, labels ink at 70%; an ink pill slides to the active row, 320ms cubic-bezier(0.22, 1, 0.36, 1), and the new section fades in (.pane-enter, 180ms; also the customer and staff panels).
- pages: PageFrame fades in on mount, 180ms, without moving (.page-enter).
- rail collapse and expand: the rail's width and the content's left margin move together, 400ms, cubic-bezier(0.4, 0, 0.2, 1), so the page eases into its new width. The open rail is laid out at its full width and uncovered as the rail widens (clipped, with a 320ms fade); the closed rail's icons fade in over 260ms.
- buttons press to 97% scale; overview figure cards lift 2px on hover and their carets nudge right.
- under prefers-reduced-motion nothing moves or scales; dialogs, menus, toasts and pages still fade, so a change is never a hard cut.

## Token names in globals.css (for values listed above)

- colours: cream #F1ECDF, cream-strong #E4DDCD, board #F1F1EE, rail-kbd #393939, chip-ink #3A3A36, violet-deep #3B2F8F, violet-ink #4B3FB8, pale #ECE9FF, pale-strong #E4E0FF, card-border #F0EFF8, status-green #1E8A5C / status-green-bg #DDF3E7, status-red #C93B3B / status-red-bg #FADFDF, status-amber #B7791F / status-amber-bg #FBEFD2
- radii: radius-card 44px 44px 44px 14px, radius-card-sm 28px, radius-tile 34px 34px 34px 10px, radius-hero 56px 56px 56px 14px, radius-board 18px, radius-board-card 26px 26px 26px 8px
- widths: spacing-rail 78px (closed rail), spacing-rail-open 262px
- layout (@theme static): rail-inset 14px, rail-radius 36px, tab-radius 26px, fillet 24px, card-gap 22px, card-pad-y 26px, card-pad-x 28px, content-top 18px, content-right 28px, content-gap-open 18px, content-gap-closed 20px
