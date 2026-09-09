# Design system — as built

Derived from the Modernist system (`src/styles/modernist-tokens.css`, vendored) with the
project's Arabic type pairing. Flat, architectural, zero radius, 2px ink rules, one red.

## Colour

| Role | Value | Where |
|---|---|---|
| Accent | `#ec3013` | primary buttons, poster ground, badges, active tab rule |
| Ink | `#201e1d` | text, every 2px rule, dark panels (quota bar, checkout ETA) |
| Page ground | `#f3f2f2` | app background, inactive tab labels' ground |
| Surface | `#ffffff` | cards, header, modifier panels, inputs |
| Divider | `color-mix(in srgb, #201e1d 40%, transparent)` | 1px hairlines inside panels |
| Desk | `#d9d7d7` | body, outside the 430px frame |
| Disabled | `--color-neutral-300` on `--color-neutral-600` | gated CTAs |
| Accent tint | `--color-accent-100` | selected rows (areas, payment) |
| Accent deep | `--color-accent-700` | accent-coloured text (promo, discounts) — body-size safe |

Ramps `--color-neutral-100..900` and `--color-accent-100..900` come from the tokens sheet.
Never introduce a hex the config does not carry: `theme.colors.*` is the only source.

## Type

    Headings   'Noto Kufi Arabic', 800, letter-spacing 0   (negative tracking breaks Arabic joins)
    Body       'IBM Plex Sans Arabic', 400-700
    Numerals   Western 0-9 in both languages, always

Sizes in use: 38 (poster h1), 36 (confirmation h1), 22 (item title), 21 (page titles),
19 (totals), 17 (panel titles), 15 (group titles, list rows 14), 13 (body/rows),
12.5 (secondary), 11.5-11 (labels), 10.5-9 (kickers, badges). Minimum shipped size is 8.5px
(the photo-slot annotations only).

## Spacing and structure

    Screen padding    16px horizontal
    Section gap       10px (a page-ground gutter between white panels)
    Rules             2px ink between sections; 1px divider between rows
    Radius            0 everywhere
    Shadows           none
    Frame             max-width 430px, 2px side rules above 430px, edge-to-edge below
    Touch targets     >= 40px (steppers 32-44px, nav tabs 21px icon + label in a 44px+ row)

## Breakpoints and responsive rules

| Viewport | Behaviour |
|---|---|
| 375×812 · 390×844 · 393×852 · 414×896 · 430×932 | the frame IS the viewport; side rules dropped at <=430px |
| 768×1024 | the 430px column centres on the desk ground |
| 1440×900 | same, centred; admin at /admin uses the full width (3-column) |

Mobile is not a scaled desktop: the layout is authored at phone width and the desktop
view is that same column centred, exactly as approved.

Safe areas: `.cc-safe-bar` adds `env(safe-area-inset-bottom)` on top of the approved 14px
of bottom padding; `.cc-safe-nav` pads the tab bar. `min-height: 100dvh` keeps the frame
honest while a mobile address bar animates. `viewport-fit=cover` is set in index.html.

## Interaction states

Focus is a 2px accent `:focus-visible` ring with 2px offset, everywhere. Disabled controls
drop to `--color-neutral-300`/`600` (add-to-cart before required choices, card payment,
scheduled delivery). Selected state is weight 800 + accent dot/plate, never colour alone.
`prefers-reduced-motion` collapses transitions.
