# Clento dashboard design tokens (from Clento_Dashboard_UI_v9.pdf)

Colours follow the client's brand kit since 29 Dec 2026 (docs/brand/README.md: palette, logo files and
rules). The screens in screens/ were drawn before it, in lavender and violet: use them for layout and
sizes, never for colour.

## Logo

- components/brand/Logo.tsx holds the kit's flat logo. Logo: the full logo, 40px tall (login); in the dark theme it becomes the icon tile with the white wordmark. LogoSilver: the kit's silver symbol on its blue background, cut round, 44px (rail, phone menu; the client's request, 31 Dec 2026), from public/brand/clento-silver-round.png. Wordmark: the letters in white, 18px tall, beside it on Ink navy. In the menu the logo is a link to Overview (a Store manager's opens their store).
- browser tab: src/app/icon.svg and favicon.ico (16, 32, 48px). Phone home screen: src/app/apple-icon.png (180px, square, because iOS rounds it).

## Colour

Token names are in globals.css. "Tint" is a kit colour mixed with white.

- ink #000000 (True black): text, icons, primary buttons, selected tabs and controls
- navy #1A222D (Ink navy): large dark surfaces: rail, phone menu, dark cards, form action bar, toasts; also the primary button's hover
- sky #76ABD5 (Sky blue): the accent: badges, dots, login button, focus on dark, the second chart line. Text on it is black (text-black), never white; never use it for text on white
- powder #ADC6E0 (Powder blue): logo tile, login blob
- slate #526782 (Slate blue): second dark fill
- slate-deep #263857 (darkest blue in the kit's artwork): login panel, dark card
- ice #CEE2F4 and frost #E7F1FA: pale fills (selected metric; selected rows, accent chips). frost-soft #F1F8FD: hovers and the card gradient
- page background: white with ONE blue glow top right. Use OPAQUE stops only:
  radial-gradient(760px 460px at 100% -12%, ice 0%, frost 30%, frost-soft 48%, #FFFFFF 66%)
  Never use rgba or "transparent" in gradients (PDF viewers turn them pink).
- card: linear-gradient(165deg, #FFFFFF 0%, frost-soft 100%), border 1px frost, no shadow
- selected metric card (dark tone): linear-gradient(135deg, ink, navy)
- muted text: slate #526782. line: #D0DBE6 (the kit's hairline); line-soft: frost
- neutral greys are tints of Cool silver #BEC5CE: mist #F5F6F8 (15%), board #F2F3F5 (20%), mist-strong and silver-soft #EBEEF0 (30%), chip and chart-grid #E5E8EB (40%), silver-mid #E2E5E9 (45%), control-border the full colour
- status: green text #1E8A5C on #DDF3E7, red #C93B3B on #FADFDF, amber #B7791F on #FBEFD2 (not in the kit; use sparingly, for meaning only)
- No gradients on buttons, badges or chips.

## Light and dark theme

One set of classes serves both themes: components name a role, and `[data-theme='dark']` in globals.css changes what the role looks like. A `dark:` class is for the rare case a role cannot cover (Switch, Logo).

| Role         | Light             | Dark              | Use                                                 |
| ------------ | ----------------- | ----------------- | --------------------------------------------------- |
| page         | #FFFFFF           | #0D1219           | the page, and what merges with it (active rail tab) |
| card         | #FFFFFF           | #18202A           | a flat card; large cards use .card-surface          |
| surface      | #FFFFFF           | #202A37           | fields, pills and tiles on a card                   |
| popup        | #FFFFFF           | #1F2935           | menus, lists, tooltips                              |
| ink / on-ink | #000000 / #FFFFFF | #EEF3F8 / #0D1219 | text and main buttons / what sits on an ink fill    |
| ink-hover    | navy              | ice               | hover on an ink fill                                |
| muted        | slate             | #93A3B6           | secondary text                                      |
| link         | slate-deep        | #A9CBEA           | links, positive changes, accent chip text           |
| focus        | slate             | sky               | focus rings                                         |
| bar          | navy              | powder            | chart bars                                          |
| feature      | navy              | #2B4059           | the highlighted stat tile                           |

- Never bg-white for a surface, or text-white on ink: they do not follow the theme. White and black are for things that look the same in both (text on the rail, text on sky, shadows, masks).
- Depth in dark is lightness: page, card, surface, then popups and dialogs, which also get a lighter edge because shadows do not show.
- The rail, login panel, toasts and brand blues keep their character in both themes. Illustrations swap their greys and darks (--illus-*); skin and sky stay.
- Text keeps 4.5 contrast in both, except the rail's small labels (4.1) and the help line on the login panel (3.3), which are the same in both themes. No pure white text on dark: ink is #EEF3F8.
- Light is the default for everyone; the computer's own light or dark setting is ignored. Dark is chosen with the toggle (top bar; in the phone menu, under Settings) and kept in that browser (localStorage, clento.theme). An inline script sets it before the first paint. Code: src/lib/theme.ts, components/theme.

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
- Illustrations: unDraw SVGs in assets/illustrations, primary colour via currentColor, set to sky (login: slate). Their dark lines and clothes are navy and slate-deep
- Product photos: assets/products (Unsplash, free licence). Placeholders only. Replace with client photos later.
- Before and after photos: public/mock/work (Unsplash, free licence). Placeholders only, until staff take their own in the staff app. `<scene>-<pair>-<before|after>.jpg`, two pairs for each scene; before and after are different places. 1120 x 770, no people. Sources (unsplash.com/photos/):
  - floor: 1 before CnyFrPvRoIw, 1 after zCQsBI7ZltQ, 2 before N1iA4RykxtI, 2 after HuWm7malJ18
  - washroom: 1 before _bXLDgVO3pQ, 1 after Kk9ZMyIDovI, 2 before VOJ3by8HOTU, 2 after gPSTr6qsBWg
  - pantry: 1 before HD0_9HvELKI, 1 after x1cPojx3CNs, 2 before VKPLOCtxJRs, 2 after Vh8ZagbLjk4
  - room: 1 before 0wI21kt2cYE, 1 after lTrbjFd8Iwo, 2 before CREKZID5kbw, 2 after wItbwu49Wdc
  - glass: 1 before IMSr68Dl_O0, 1 after jUQvd3CGDCQ, 2 before 9EyiD1RRYRs, 2 after he95Ar0PCbQ

## Additions (v9 decisions)

- mist: small fills only (icon chips, table stripes, hovers). Large cards use the card gradient above.
- inputs, selects, search fields: white with a 1px line border, 38px tall, full pill. Textareas use radius 22px.
- fields and list controls inside a card (tone card, surface card): white with a 1px ice hairline, sky on hover, so they read on the card's near-white gradient.
- dark gradient card: navy to slate-deep, 135deg.
- The only gradients in the UI are the page glow, the card surface, the dark card, the selected metric card and the login panel and blob (below).

## Additions (steps 3 and 3b)

- mist-strong: hover on mist fills (secondary button, icon button)
- chip: neutral chip background, inactive tab count pill
- control-border: unchecked checkbox border
- line-soft: table row separators (screens 07, 09)
- toast (navy): toast surface (screen 19)
- toast-icon #505965: toast icon circle (screen 19)

## Login (step 4, measured from screens/20-login.png)

- login panel: radial-gradient(1600px 800px at 100% 0%, slate-deep 0%, #202D42 40%, navy 75%, #141E2B 100%)
- frost-soft: login decorative dots and blob highlight. Blob: linear-gradient(135deg, frost-soft, ice); inner blob: linear-gradient(135deg, ice, powder)
- status-red-light #FFB4B4: error text and invalid outline on the dark login panel (status-red is too dark there)
- login layout: full screen, white, no card frame (the reference's 1300x760 card was dropped). From 900px wide the dark panel is clamp(560px, 55%, 820px) wide (712px at 1300px) and its wave edge stretches with the screen height; below 900px it stacks. Inputs on the panel 54px, white at 10%; login button sky 56px

## Rail (dark sidebar)

- spacing (supersedes the stepped row heights below): room left over goes to the gaps between the categories first, then to the rows. Open: rows from 36px down to 28px, each category's name 11px with the gap above it, 26 to 44px together (at least 22px on short screens). Closed: rows from 38px down to 28px, gaps of 20 to 36px (at least 18px). Overview stands alone with no heading; a line sets Settings and the profile apart. The city pill shows from 1040px tall and the search pill from 960px, since the topbar has both. The whole menu fits down to about 680px tall; below that the nav region scrolls, keeping the active tab in view.
- the rail is navy. rail-text #BEC5CE: icons and labels in the closed rail
- rail-text-open #BEC5CE: text and icons in the open rail (search pill, city, sign out)
- rail-label #838D99: small labels in the open rail (group headings, CITY, user role)
- rail-surface #272E39: pills inside the rail (city switcher, search)
- rail-surface-2 #272E39: small round buttons in the rail
- rail-kbd #505965: the Ctrl K chip in the open rail's search pill (03, 05, 07), 17px tall, 10px text at white 70%
- rail-sep #272E39: separators between rail groups
- closed rail (09-products): icons 24px, items 46px apart (44px since step 13, which added Assign staff from 02-navigation's menu structure; open rail items 39px to 38px), active tab 42px; search icon centre y 108, 10px from an item to the separator below and 5px from a separator to the next item; badge dot 9px (5px sky, 2px ring); there is no expand button (see Rail toggle below), and sign out lives only in the open rail's footer
- short screens: the --rail-* variables on .app-rail in globals.css step the sizes down at 860, 760 and 700px tall; the smallest tab is 28px. Rows shrink, the gaps between categories do not close up. Change those variables, not the components.
- open rail (03, 05 and 07 agree): logo 44px at x 34 y 32; city pill y 86-131 and search pill y 140-175 (icons at x 40 and 38); group labels at x 40, 6px above and 2px below; items 37px tabs from x 26, 39px apart, icon centre x 52, label x 76; count badges 15px tall, 11px semibold, right edge x 245; footer pill y 814-867

## Overview (step 5, measured from screens/03-overview.png)

- chart-grid: chart grid lines and baseline, 1px, spanning only the plotted x range
- chart-stripe #D9EAF8: 1px vertical stripes every ~5px under the revenue line (the area fill; opaque, no gradient)
- radius-tile 34px 34px 34px 10px: the three flat stat tiles (mist, or solid navy when highlighted), padding 18px 20px
- radius-hero 56px 56px 56px 14px: the hero card (flat mist), illustration overflowing top and bottom
- chart lines: revenue ink 2px, orders sky 2px, previous period muted 1.5px dashed; hover crosshair muted 1px dashed 2/4; tooltip on toast with white text

## Bookings board (step 6, measured from screens/05-bookings.png)

- silver-soft: key chips (Ctrl K in the topbar search, Esc) with muted regular 11px text, 17px tall; also the loading skeletons in 19
- silver-mid: the count pill in a board column header (10px muted text)
- board: board columns, radius-board 18px, 12px side padding, 23px between columns
- radius-board-card 26px 26px 26px 8px: booking cards on the board (card surface gradient), 12px inset, 9px apart
- view tabs (Board / List / Calendar / Map): 32px pills, ink when active, mist with a muted label otherwise
- list controls: 36px borderless pills, mist on the page (05), white on a card (07, 09); muted label and placeholder
- board chips: 19px tall, 12px semibold (Urgent and Unassigned dark, On site neutral, Rated accent); status colours are not used on the board

## Orders (step 7, measured from screens/07-orders.png)

- figures: four compact stat cards (StatCard shape compact), 75px tall, 23px apart, label glyphs 15px below the top, delta centred on the value; list card 10px below
- status tabs on a card: 32px pills, ink when active, white with a muted label otherwise, 7px apart
- table: header row 42px, rows 51px, 16px checkboxes, outer cells 10px from the table edge, inner cells 12px
- chip-ink (navy): neutral chip label and dot; slate-deep: accent chip label and dot (Paid, Delivered); Overdue is the dark chip; status colours are not used
- pagination: Previous / Next as 26px mist pills, 6px apart

## Overview fit (step 19 follow-up)

- the page fits one screen from about 730px tall: the chart's plot height follows the viewport (components/overview/frame.ts). Up to 840px tall the hero is 172px (title 32px), the stat tiles 113px and the gaps 14px.
- both columns end on the same line: the analytics card and the low stock card take the height that is left. From 880px tall the low stock card lists 3 low products, from 1000px 5, each opening its product.
- the hero illustration stays inside the hero card: 12px from top and bottom, 40px from the right.

## Stacked cards on narrow windows

- a list and its detail panel never stack: where the panel does not fit beside the list (below 960px of page width, 1100px on Complaints), it opens as a sheet over the list (SidePanel.tsx).
- other side-by-side cards that stack (Overview, forms, Assign staff) keep their natural height and the page scrolls. Never let stacked cards share one screen height: they get cut off.

## Screen sizes

Five kinds of screen. Layout inside a page follows the room it has (container queries: `@min-[960px]`, `@min-[680px]/content`), not the screen; only the shell and what a finger needs follow the screen.

| Screen                                       | Class                                            | What it gets                                                                                |
| -------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Phone: below 600px wide, or below 480px tall | `phone:`, and `handset:` for this one alone      | the phone layout (below); dialogs and panels are sheets from the bottom                     |
| Tablet held upright: 600 to 979px            | `phone:`, and `tablet:` to change something here | the phone layout, two things across: table cards, agenda, four figures; dialogs are centred |
| Tablet on its side, small laptop: from 980px | none                                             | the rail and fixed page; panels are a sheet from the right below 960px of page width        |
| Laptop and desktop                           | none                                             | the reference screens                                                                       |
| Large monitor                                | none                                             | the page stops at 2160px wide and sits in the middle (AppShell.tsx)                         |

- finger or mouse: `touch:` is the phone layout plus any larger screen used with a finger (`pointer: coarse`). It only sets sizes: 44px controls, 16px inputs, whole rows that open their record. Use it, not `phone:`, for the size of anything tapped.
- tables that are still tables do not scroll sideways (only Contracts can, below about 1050px with the menu kept open): below 780px of table the cells sit 8px apart (`tightBelow` for a table with more columns), and a column with `hideBelow` goes when the table is narrower than that. Only hide what the record itself shows, so never on Contracts, which has no detail view.
- the calendar's timeline is the one thing that scrolls sideways inside its card (from 980px of card down).

## Phones

Below 980px wide, or below 480px tall (a phone held sideways). In classes: the `phone:` variant (globals.css); in handlers: `isPhone()` (src/lib/use-phone.ts, the same query). Wider screens are not affected: never change a desktop value to fix a phone, add a `phone:` one. A few form rows use `@max-[480px]` instead, because they depend on the width of their own form.

- page: the document scrolls, 16px side margins, 14px between cards, card padding 18/16, title 26px. No breadcrumb. The header's button stays beside the title.
- top bar: sticky, with a menu button. The menu is a navy drawer from the left (MobileNav.tsx), 320px or 84% of the screen; swipe, Escape or a tap beside it closes it.
- controls: 44px tall. Small text links take `.touch-area`, which widens the tap area without moving anything. Inputs use 16px text, or iOS zooms the page in.
- tabs and filters: one row that scrolls sideways (`.phone-row`; Tabs does it itself), with search on its own line above. On a tablet search and filters share a line while they fit.
- tables: each row is a card. A DataTable column says where its cell goes with `phone`: title, aside (right of the title), plain, field (with its column name, the default), foot (a last line of its own, for status chips, so they sit in the same spot on every card), end (the end of the last line) or hide. A table of inputs shows each input's column name above it (ProductForm.tsx, variants). The title's link covers the whole card.
- side panels: a sheet from the bottom (SidePanel.tsx), on a tablet from the right, 460px wide (560px for a ticket). Dialogs are bottom sheets too, on a tablet centred as on a desktop; quick search drops from the top.
- forms: Save and Cancel sit in a bar fixed to the bottom (PhoneBar.tsx; `phoneActions="bar"` on PageHeader). Toasts appear above it.
- bookings: board columns are 84% of the screen (260px on a tablet) and swipe; the calendar is a list by hour; the map starts at the chosen area with the list below.

## Motion

Motion shows what a person's action changed. A page at rest does not move: no staggered entrances, no counting numbers, no lift on every card.

- tokens: `ease-settle` cubic-bezier(0.22, 1, 0.36, 1) for things that arrive or slide into place; `ease-glide` cubic-bezier(0.4, 0, 0.2, 1) for things that leave, resize or fade. `--speed-out` 110ms, `--speed-in` 180ms, `--speed-move` 320ms. Leaving is always quicker than arriving.
- leaving: components/ui/Presence.tsx keeps an element until its CSS transition ends (usePresence; ModalPresence for a dialog mounted only while open). The page behind is usable at once.
- dialogs (.modal): fade with a small settle from 97%, 180 to 260ms; fade out in 110ms. Browsers without the overlay property skip the exit.
- booking card to details (board only): the card itself grows into the dialog and shrinks back, 300ms, a view transition named booking. The one showpiece; do not copy it to every list.
- theme change: the new theme opens as a circle from the centre of the toggle's icon to the farthest corner, both ways, `--speed-theme` 520ms on `ease-reveal` cubic-bezier(0.4, 0, 0.7, 0.7): a soft start, then an even pace past the far corner, because slowing down there leaves a sliver of the old theme beside the rail. A view transition of the whole page, so every colour changes at the circle's edge and nothing fades by itself. A click while it runs turns the circle around where it is, back into the toggle; it never jumps to the end first. The browser sends presses to the page, not the toggle, while it runs: theme.ts catches them, so quick clicks count and do not select the breadcrumb as a double click. Text needs no z-index to sit above a picture: put the picture first in the markup. A z-index can give the text its own layer, and its edges then shimmer while the theme changes. Reduced motion: a 180ms fade. Without the API: an instant change.
- menus and dropdown lists (.popup): grow from the edge that touches their button, 130 to 200ms; out in 90ms.
- toasts (.toast-row): each opens its own space, so the others glide. Form action bar (.action-bar): up 20px from the bottom edge and back down.
- errors, added form lines (.reveal): their height opens, so what is below slides instead of jumping. New table rows, board cards and messages (.row-enter) fade in, 150ms.
- rows that open in place (.disclosure, native details): the content slides open in 280ms and the caret before the label turns. Several can be open at once. Only for long records in parts, such as the floors of a building.
- a record just added (data-fresh): pale row, or slate card outline, for about 3 seconds.
- chart bars and map pins (.glide): move to the new value or place, 420ms.
- rail: the active tab is a white layer (.rail-tab) that slides from the old item to the new one on navigation, 380ms cubic-bezier(0.22, 1, 0.36, 1), behind the icons; the new item's icon turns ink 150ms in. Rail icons scale or nudge 2px on hover.
- rail toggle (no expand or collapse button): resting the mouse on the closed rail for 200ms peeks it, widening it to the open width over the page (300ms, the page keeps its width) and sliding labels and counts out beside the icons, which stay put; it closes 250ms after the pointer leaves, or on Escape. The sidebar button (or the [ key) keeps the menu open, where the page makes room (400ms), or collapses it; the logo only opens Overview. Closed-rail tooltips show on keyboard focus only.
- pill tabs (Tabs: status, view and Weekly/Monthly tabs): one ink pill slides to the selected tab, 320ms cubic-bezier(0.22, 1, 0.36, 1), over the other tabs' fills and under their labels (.tab-indicator in globals.css); the label turns white as it arrives.
- settings menu: 240px wide on every tab (so switching never moves the layout), rows 40px tall and 4px apart, 18px icons, labels ink at 70%; an ink pill slides to the active row, 320ms cubic-bezier(0.22, 1, 0.36, 1), and the new section fades in (.pane-enter, 180ms; also the customer and staff panels).
- pages: PageFrame fades in on mount, 180ms, without moving (.page-enter).
- rail collapse and expand: the rail's width and the content's left margin move together, 400ms, cubic-bezier(0.4, 0, 0.2, 1), so the page eases into its new width. The open rail is laid out at its full width and uncovered as the rail widens (clipped, with a 320ms fade); the closed rail's icons fade in over 260ms.
- buttons press to 97% scale; overview figure cards lift 2px on hover and their carets nudge right.
- under prefers-reduced-motion nothing moves or scales; dialogs, menus, toasts and pages still fade, so a change is never a hard cut.

## Token names in globals.css (for values listed above)

- colours: see Colour above; every value is in globals.css with a note on where it comes from
- radii: radius-card 44px 44px 44px 14px, radius-card-sm 28px, radius-tile 34px 34px 34px 10px, radius-hero 56px 56px 56px 14px, radius-board 18px, radius-board-card 26px 26px 26px 8px
- widths: spacing-rail 78px (closed rail), spacing-rail-open 262px
- layout (@theme static): rail-inset 14px, rail-radius 36px, tab-radius 26px, fillet 24px, card-gap 22px, card-pad-y 26px, card-pad-x 28px, content-top 18px, content-right 28px, content-gap-open 18px, content-gap-closed 20px
