# City Center (ستي سنتر) — Ordering App · Menu Style

Clickable design of the City Center customer ordering app (Arabic, RTL), "Menu Style" version.
Everything runs in the browser with **sample data only** — no backend, no API keys, no passwords, no customer records.

## Run it locally

You need to serve the `src` folder over http (opening `index.html` directly as a file will not load the saved photos).

**With Node.js (18 or newer):**

```bash
npm install
npm start
```

Then open http://localhost:5173 — best viewed at phone width (e.g. Chrome DevTools → device toolbar, 390–430 px wide).

**Without Node.js (Python 3):**

```bash
cd src
python3 -m http.server 5173
```

Then open http://localhost:5173.

Everything (React, fonts, images) is included locally, so it also works offline.

## What's inside

```
src/
  index.html                  the whole app: screens (markup) + logic (the <script data-dc-script> block at the bottom)
  city-center-config.js       sample content: menu items, prices (IQD), categories, delivery areas, promo code, texts
  support.js                  design-component runtime that renders index.html (generated, don't edit)
  image-slot.js               photo placeholders you can drop pictures onto (generated, don't edit)
  .image-slots.state.json     photos already placed in the design (hero + one category)
  assets/                     logos + 13 category illustrations (assets/categories/*.svg)
  fonts/                      Noto Kufi Arabic + IBM Plex Sans Arabic (woff2, SIL OFL) + fonts.css
  vendor/                     React 18.3.1 UMD builds
  _ds/                        base design-system tokens (colours/fonts are overridden in index.html)
package.json                  "npm start" = local static server
```

## Where to edit

- **Menu, prices, categories, delivery areas, promo code:** `src/city-center-config.js`.
- **Layout, colours, texts on screens:** `src/index.html`. Colours are CSS variables at the top (`--color-accent`, `--ink`, `--color-bg`…). Each screen is a block marked with a comment, e.g. `<!-- ============ CART ============ -->`.
- **Behaviour (cart, sizes, address picker, slider, etc.):** the `class Component extends DCLogic` script at the bottom of `index.html`.
- **Category pictures:** replace the files in `src/assets/categories/` (keep the names).

## Screens included

Loading screen · language picker · welcome · phone sign-in + code · Homepage (promo slider, best sellers, categories, family, new) ·
Menu (category circles, sticky sections, back-to-top) · dish sheet with sizes & options · cart · checkout · confirmation ·
orders · account · edit profile · complaints form · address picker sheet · add address (map + details).

## Notes for the developer

- **Sample data only.** Names, phone numbers (0770 123 4567), addresses and past orders are examples.
- **Placeholders to replace:** the WhatsApp / call number (`9647700000000`), the map in "add address" (illustration — connect Google Maps or similar; tapping it simulates moving the pin), sign-in code check, and sending orders/complaints to your server.
- Numbers are Western digits (0–9); currency is IQD (د.ع); payment is cash on delivery (card shown as "coming soon").
