# Visual reference

## What belongs here

Full-page PNGs of every screen and state of the **approved design**, at 390×844 and
430×932, in Arabic and English — the visual truth this implementation is measured against.

## How to produce them

`harness.html` in this folder does it. It loads the approved design once per state, drives
it there with real clicks, sizes each frame to the full page height and lays the stages out
in horizontal groups so a single capture can be split into individual files.

    # from the repo root, with the design source available
    open visual-reference/harness.html?w=390        # then ?w=430

The page sets `document.title = "ready N"` when every stage has settled, and exposes
`window.__stages` — group name → `[{ name, w, h, x, y }]` — so a capture can be split
programmatically. Any state whose script failed is listed in `window.__errors`.

The 28 states, in order: home · home-menu-list · categories · search-results ·
search-no-results · item-required-and-extras · item-extras-chosen · item-quota-empty ·
item-quota-filled · item-notes · cart-empty · cart-filled · cart-upsell-and-promo ·
cart-summary · checkout · checkout-payment-and-total · order-confirmed · delivery-area ·
delivery-area-search · delivery-area-no-match · address · address-form · orders · account ·
sign-in · sign-in-filled · otp-empty · otp-filled.

Not included, because the approved design has no such screen: splash, hamburger menu open
and closed, live order tracking. See HANDOFF-REPORT.md.

## Then compare

`tests/visual.spec.ts` screenshots the same states from **this implementation** and
compares them to baselines you record with `npm run test:update`. Check those baselines
against the images produced here before you accept them — that comparison is the
pixel-for-pixel sign-off.
