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
- muted text: #7A7A75, line: #E6E6E1
- status: green text #1E8A5C on #DDF3E7, red #C93B3B on #FADFDF, amber #B7791F on #FBEFD2 (use sparingly, chips only)
- No pink or violet gradients on buttons, badges or cards. Solid black or pale lavender instead.

## Shape
- card radius: 44px 44px 44px 14px (large cards), 28px (small cards)
- buttons, inputs, chips: full pill
- rail: floating, 14px from edges, radius 36px, closed width 78px, open width 262px
- active nav item: white tab flush to the rail's right edge, left radius 26px, with concave 24px fillets above and below (SVG, not radial-gradient, so no seams)
- page content gap between cards: 22px, card padding 26px 28px

## Type
- Plus Jakarta Sans 400, 500, 600, 700, 800
- page title 36 to 44px, weight 700, letter-spacing -0.045em
- card title 15 to 16px weight 700; body 13px; small 11 to 12px muted

## Icons and imagery
- Phosphor icons, duotone (bold for caret, plus, check, x, dots; fill for star)
- Illustrations: unDraw SVGs in assets/illustrations, primary colour via currentColor, set to #8B80F2 (login #5B4FE0)
- Product photos: assets/products (Unsplash, free licence). Placeholders only. Replace with client photos later.

## Additions (v9 decisions)
- mist #F6F6F8: small fills only (inputs, icon chips, table stripes). Large cards use the card gradient above.
- graphite-2 #2A2A2E: solid dark secondary cards. #2E2C4A is used only as the end stop of the dark gradient card (#0B0B0B to #2E2C4A, 135deg).
- Violet gradients (#7C6FF0 to #B9A8FF) are NOT used. Lavender solids only. The only gradient in the UI is the page glow, the card surface and the dark card.
- screens/01-design-system.png was regenerated to match this file.
