# 04 · Build plan & acceptance checklist

Build in this order, **one PR per step**. Each PR: implement → screenshot at 430 × 900 → compare with `screens/` → fix → PR with both screenshots.

| # | Step | Screens to match |
|---|---|---|
| 1 | Foundations: tokens, fonts (self-hosted), RTL, app column, number/price formatter, phone formatter | — |
| 2 | Shared components: tab bar, cart bar, back button, primary button (+ disabled), card, chips, stepper, radio/checkbox, inputs, bottom sheet, back-to-top | all |
| 3 | Data layer: models, seed data from `design/src/city-center-config.js`, API client, cart store (rules in 03-DATA-CONTRACT) | — |
| 4 | Menu tab (categories, sticky sections, scroll-spy, dish cards, sizes, labels, + buttons) | 08, 09, 10 |
| 5 | Dish screen (sizes, `one` / `many` / `quota` / `remove`, notes, add bar) | 12, 13, 14 |
| 6 | Homepage (top bar, promo slider auto + swipe, rows, category cards) | 07, 11 |
| 7 | Cart (empty, lines, upsell, promo, summary) | 15, 16 |
| 8 | Address picker sheet + map step + details step | 26, 27, 28, 29, 30 |
| 9 | Checkout + confirmation | 17, 18 |
| 10 | Sign-in, code, guest flow (skip sign-in, guest Account card) | 04, 05, 06 |
| 11 | Splash (image / video + skip / plain), language, welcome (first open only) | 01, 02, 03, 31 |
| 12 | Orders, account (signed in + guest), edit profile | 19, 20, 21, 22 |
| 13 | Complaints form + sent | 23, 24, 25 |
| 14 | Polish: motion, reduced motion, 360/480 px widths, accessibility pass, performance | all |

## Acceptance checklist (every PR)

- [ ] Matches the reference screenshot(s): layout, colours, type, spacing, radius, shadows
- [ ] All states for the screen exist (see 01-SCREENS)
- [ ] Arabic RTL, copy identical to the design
- [ ] Western digits only; prices `14,750 د.ع`; phone numbers LTR with +964 on the left
- [ ] Works at 360, 390, 430 and 480 px; no horizontal scroll
- [ ] Buttons are real buttons; icon-only buttons have `aria-label`; visible focus
- [ ] `prefers-reduced-motion` respected
- [ ] No console errors; no secrets in code
- [ ] Screenshots (yours + reference) in the PR description

## Prompt to start Codex

> Read `AGENTS.md`, then `docs/01-SCREENS.md`, `docs/02-DESIGN-TOKENS.md`, `docs/03-DATA-CONTRACT.md` and `docs/04-BUILD-PLAN.md`. Run the design with `cd design && npm install && npm start` and click through it. Then do **step 1** of the build plan only. When done, show me screenshots and wait for my OK before step 2.

For each next step:

> Do step N of `docs/04-BUILD-PLAN.md`. Match `screens/<files>` exactly. Before opening the PR, put your screenshot next to the reference and fix every difference.
