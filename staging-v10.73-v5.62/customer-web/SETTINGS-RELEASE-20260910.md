# Customer appearance settings — Staging release

Scope: customer-web and its Staging-only browser test workflow. No database migration,
Edge Function, call-center source, Android source or Live/main change is required.

## Admin usage

Open `/admin` using the existing Staging Admin account.

- Brand: restaurant name, logo, accent, currency label, default language.
- Colours & type: global colours, fonts, sizes, weights, line spacing, radius, shadow,
  spacing and desktop frame width/borders.
- Page elements: 476 stable visual elements across the existing screens. Select an
  element in the actual iframe preview or use the searchable page/type list. Change
  visibility, permitted presentation styles, interface text, field placeholders or
  replace an icon/image. Reset one element to inherit its original appearance.
- Sections: visibility plus ordering for home, cart content and checkout content.
  Fixed/nested areas are visibility-only. Absent design features are explicitly disabled.
- Home/menu/categories: server-uploaded images, recommended dimensions, upload limits,
  crop/fit, focal point, image visibility and alternate text. Home poster schedule applies.
- Copy: Arabic/English interface overrides; empty text uses the bundled default.
- Save draft changes only the draft. Publish makes it visible to customers on reload.
  Reset all changes only the draft and requires Publish to affect the public page.

Business values (product names/prices/status/modifiers, areas, fees, promotions,
payment availability and routing) remain authoritative in the existing customer-channel
business admin. Presentation edits cannot change trusted quote/order amounts. This
release does not add guest checkout, loyalty, card payment or other missing services.
Do not hide required checkout controls unless intentionally disabling that path.

## Fixed defects

- Dotted keys in bracket paths previously saved into the wrong property.
- Bootstrap refresh overwrote uploaded product/category artwork. Explicit admin assets
  now persist; catalog-origin assets still follow later catalog changes.
- Global brand logo field used the wrong config path.
- Preview config could be overwritten by a slower bootstrap request. Parent-only
  messaging and a ready handshake prevent that race.
- Sections/order and appearance controls now reach the displayed elements.
- Arabic/password/login copy is editable alongside English.
- Default language applies after the first server config loads.
- Save/publish disabled until a valid draft loads and while a request is pending.
- Date scheduling displays local time instead of incorrectly treating UTC as local.
- Customer placeholders no longer expose technical upload instructions.

## Phone viewport

Customer-only viewport limits, `touch-action: pan-x pan-y`, Safari gesture cancellation
and multi-touch cancellation restrict website pinch/double-tap zoom while preserving
one-finger scrolling. Coarse-pointer inputs have a 16px floor to avoid Safari focus zoom.
Admin zoom is unrestricted. OS magnification/browser accessibility overrides cannot be
disabled by a website. Actual iPhone hardware verification remains a user-device check.

## Verification

- Local TypeScript check and Vite build: PASS.
- Local Node regression tests: 17 PASS (including backend adapter merge tests).
- Approved standalone reference: canonical Git SHA-256 unchanged; Windows CRLF checkout
  normalization is explicitly accounted for in the test.
- Local in-app browser: real Staging public menu rendered at 390px width.
- Local isolated admin: select a bottom-nav label, change both languages and font size,
  save draft, reload admin, publish, and read the custom English label in a new customer
  tab: PASS. This used the loopback-only synthetic server in `tests/preview-fixture.mjs`.
- Automated mobile/admin integration runs in `.github/workflows/customer-appearance.yml`.
  It uses the actual built app and adapters with isolated API fixtures; it does not
  create orders or modify deployed admin data. Evidence is attached to the workflow run.
- Local Edge headless launch was unavailable; no pass claimed for that local runner.

No guarantee of pixel parity with another design artifact or of actual physical-device
printing is implied by these appearance tests.
