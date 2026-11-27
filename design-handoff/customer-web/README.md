# City Center ordering app — Design handoff for Codex

Approved design: **City Center App – Menu Style** (Arabic, RTL, delivery only, cash on delivery).
Everything here is sample data. No API keys, passwords or customer records.

## Start here

1. **`AGENTS.md`** — rules for Codex (read first; put it at the root of the code repo).
2. **`screens/`** — 31 reference screenshots (430 px, 2×). These are what the app must look like.
3. **`design/`** — the clickable design with full source. Run: `cd design && npm install && npm start` → http://localhost:5173 (phone width).
4. **`docs/01-SCREENS.md`** — every screen, state, button and Arabic text.
5. **`docs/02-DESIGN-TOKENS.md`** + **`tokens/`** — colours, fonts, sizes, radii, shadows, shared components.
6. **`docs/03-DATA-CONTRACT.md`** + **`types/models.ts`** — data the app needs and the business rules.
7. **`docs/04-BUILD-PLAN.md`** — build order (one PR per step), acceptance checklist and ready-to-paste prompts.

## How to use it with Codex

- Copy this whole folder into the code repository, e.g. `/design-handoff`, and move `AGENTS.md` to the repo root.
- Paste the first prompt from `docs/04-BUILD-PLAN.md`.
- After each step, compare Codex's screenshots with `screens/`. Send them to Claude for a design review if anything looks off.
- Design changes: update the design first, re-export, replace `design/` and `screens/`, then tell Codex what changed.

## Screens index

| File | Screen |
|---|---|
| 01 | Loading (splash) |
| 02 · 31 | Language picker (first open · from Account) |
| 03 | Welcome |
| 04 · 05 | Phone sign-in (empty · filled) |
| 06 | Code entry |
| 07 · 11 | Homepage (full · with cart bar) |
| 08 · 09 · 10 | Menu (top · scrolled with back-to-top · with cart bar) |
| 12 · 13 · 14 | Dish (options · sizes · pick-N mezze) |
| 15 · 16 | Cart (empty · full) |
| 17 · 18 | Checkout · Confirmation |
| 19 | Orders |
| 20 · 21 · 22 | Account (signed in · guest) · Edit profile |
| 23 · 24 · 25 | Complaint (empty · ready · sent) |
| 26 | Address picker sheet |
| 27 · 28 | Add address — map (inside zone · outside zone) |
| 29 · 30 | Add address — details (empty · filled) |

## Placeholders to replace in production

WhatsApp / call number (`9647700000000`) · real map SDK for the pin step · SMS code sending/checking · order, complaint and address APIs · real food photos (the design uses category illustrations and empty photo slots).
