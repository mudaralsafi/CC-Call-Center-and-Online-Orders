# AGENTS.md — Instructions for Codex

You are implementing the **City Center (ستي سنتر) customer ordering app** from an approved design.
The design is final. Your job is to build it faithfully in the production codebase, not to redesign it.

## Sources of truth (in priority order)

1. `screens/*.png` — what every screen and state must look like (430 px wide, 2× resolution).
2. `design/src/index.html` — the clickable design. Exact colours, sizes, spacing, radii, copy and behaviour are in its inline styles and in the `class Component extends DCLogic` script at the bottom. Run it with `cd design && npm install && npm start`.
3. `docs/01-SCREENS.md` — screen-by-screen behaviour, navigation and Arabic copy.
4. `tokens/tokens.css` / `tokens/tokens.json` — design tokens. Use them; do not hard-code new colours.
5. `docs/03-DATA-CONTRACT.md` + `types/models.ts` — data shapes the UI expects.

If two sources disagree, follow the higher one and leave a `// DESIGN-QUESTION:` comment plus a note in your PR description. Never silently invent.

## Non-negotiable rules

- **Arabic, RTL first.** `<html lang="ar" dir="rtl">`. Use logical CSS (`margin-inline-start`, `inset-inline-end`) so layout mirrors correctly.
- **Western digits only (0–9) everywhere.** Never Arabic-Indic digits (٠-٩). Format prices with `toLocaleString('en-US')` + ` د.ع` (e.g. `14,750 د.ع`).
- **Phone numbers are LTR**: render inside `dir="ltr"` / `unicode-bidi: isolate`. Field layout: `🇮🇶 +964 | 770 123 4567` (country code on the LEFT).
- **Fonts:** headings `h1`/`h2` = Noto Kufi Arabic 800; everything else = IBM Plex Sans Arabic 400/500/600/700. Self-host the woff2 files in `design/src/fonts/`. Letter-spacing 0 on Arabic headings.
- **Currency IQD (د.ع), integers only.** No decimals anywhere.
- **Payment: cash on delivery only.** Card row is visible but disabled with the label `قريباً`.
- **Delivery only** (no pickup/curbside in this phase). Delivery fee and time come from the **area**, never one flat number.
- **Sign-in is phone + 4-digit code only.** No Google/Apple sign-in. Guests can browse and skip sign-in.
- **Accessibility:** real `<button>` / `<a>` / `<input>` + `<label>`; `aria-label` on icon-only buttons; text contrast ≥ 4.5:1 (the tokens already pass); respect `prefers-reduced-motion` (stop the promo auto-slide and animations).
- **Do not add** features, screens, colours, shadows or copy that are not in the design. Do not change Arabic wording.
- **Never commit secrets.** API keys / Supabase keys go in environment variables (`.env`, git-ignored). The design contains sample data only.

## How to work

- Build **one screen or flow per PR**, in the order in `docs/04-BUILD-PLAN.md`.
- For every screen: implement → run the app at 430 × 900 → take a screenshot → compare side by side with the matching file in `screens/` → fix differences → then open the PR.
- Put each PR's screenshots (yours + the reference) in the PR description.
- Reuse components: bottom tab bar, cart bar, round back button, card, pill/chip, stepper (− qty +), sheet, primary button. See `docs/02-DESIGN-TOKENS.md` → Components.
- Keep business rules identical to the design script (pricing, required options, quota choices, sizes, delivery fee, promo). They are summarised in `docs/03-DATA-CONTRACT.md` → Business rules.
- Map / location: the design's map is an illustration. Use a real map SDK for the pin step; derive the delivery area from the pin (point-in-polygon on the areas' zones) and show `هذا الموقع خارج نطاق التوصيل` when outside.

## Definition of done (per screen)

- Pixel comparison against `screens/` shows no visible difference in layout, colour, type size/weight, spacing or radius at 430 px.
- All states listed for that screen in `docs/01-SCREENS.md` exist (empty, filled, disabled, error, selected…).
- RTL correct, Western digits, phone LTR.
- Works at 360 px and 480 px widths without overflow.
- No console errors. Keyboard focus visible. Lighthouse accessibility ≥ 95.
