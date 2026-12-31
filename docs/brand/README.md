# Brand

The client's brand kit (`Clento_Logo_Kit`, received 29 Dec 2026), for the dashboard, both mobile
apps and the website. The files are the client's own and unchanged: never edit them here. The kit
also has large PNGs of the same six logos; export a PNG from the SVG when one is needed.

## Logo

| File                       | What it is                             | Use it for                                     |
| -------------------------- | -------------------------------------- | ---------------------------------------------- |
| `Clento_Flat_Logo.svg`     | Symbol and wordmark                    | The full logo on white or a very light surface |
| `Clento_Flat_Icon.svg`     | Symbol on the powder blue tile         | Small sizes, dark surfaces, browser tab        |
| `Clento_Flat_Symbol.svg`   | Symbol alone                           | Light surfaces, where the name is already said |
| `Clento_Silver_Logo.svg`   | Brushed silver symbol, and wordmark    | Large, promotional use                         |
| `Clento_Silver_Icon.svg`   | Brushed silver symbol on its blue tile | Store icons and splash screens (a proposal)    |
| `Clento_Silver_Symbol.svg` | Brushed silver symbol alone            | Large, promotional use                         |

The kit has no written usage rules. These are ours, taken from how the kit uses its own files:

- Do not redraw, stretch, rotate, outline or recolour the logo, or type "Clento" in a font in its
  place.
- Use flat below about 80px tall. Silver's shading and shadows turn muddy when small. The one
  exception is the dashboard's menu, where the client asked for the silver icon, cut round (31 Dec
  2026): `apps/dashboard/public/brand/clento-silver-round.png`, made from `Clento_Silver_Icon.svg`.
- Keep the wordmark Ink navy on light surfaces. The kit has no version for dark
  surfaces, so there the wordmark is white, beside the icon tile (accepted 29 Dec 2026, Ankith).
- An iOS icon needs a full square: fill the tile to its corners, because iOS rounds them itself.

## Colours

From `Clento_Colour_Palette_Final.png`.

| Name        | Hex       | Role in the kit  | How we use it                                              |
| ----------- | --------- | ---------------- | ---------------------------------------------------------- |
| Powder blue | `#ADC6E0` | Brand base       | Logo tile, large decorative shapes                         |
| Sky blue    | `#76ABD5` | Accent           | Badges, dots, accent button, chart line, focus on dark     |
| Cool silver | `#BEC5CE` | Flat silver      | Text on Ink navy, borders; its tints are the neutral greys |
| True black  | `#000000` | Text and details | Text, icons, primary buttons, selected states              |
| White       | `#FFFFFF` | Supporting       | Page and cards (light theme)                               |
| Frost       | `#E7F1FA` | Supporting       | Selected rows, accent chips, separators                    |
| Ice blue    | `#CEE2F4` | Supporting       | Page glow, stronger pale fills                             |
| Steel       | `#838D99` | Supporting       | Small labels on Ink navy                                   |
| Slate blue  | `#526782` | Supporting       | Secondary text, focus rings on light                       |
| Ink navy    | `#1A222D` | Supporting       | Large dark surfaces, the wordmark                          |

Contrast (WCAG AA asks for 4.5 for small text):

- Never put white text on Sky blue, Powder blue or Cool silver, or Sky blue text on white (2.5).
  Black on Sky blue is 8.6.
- Steel is too faint for small text on white (3.4). Use Slate blue (5.8).

The kit has no colours for success, warning and error: the dashboard's green, amber and red in
[tokens.md](../../apps/dashboard/design/tokens.md) stay (accepted 29 Dec 2026, Ankith).

**Open:** the kit names no typeface. Ankith is asking the client; Plus Jakarta Sans stays until they
answer.
