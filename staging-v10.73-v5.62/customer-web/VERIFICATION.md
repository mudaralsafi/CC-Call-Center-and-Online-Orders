# Staging verification

Verified on 2026-09-09 against Supabase Staging project `crtaidddnnybksaupidx`.
Live/Production was not accessed or modified.

## Passed locally

- `npm ci`
- `npm run typecheck`
- `npm test` — 7/7 integration-contract checks
- `npm run build` — Vite production bundle generated successfully
- Approved Claude standalone reference SHA-256 remains
  `DDD2FB5D451D5F476530551272AC1B3A3ECC444C6145107228939EC3D728E7CE`.

The contract suite verifies:

- no Live or deleted-project reference ships in the customer browser bundle;
- no service-role credential ships in the browser;
- quote and create-order use the normalized secure backend functions;
- real SKU and modifier option IDs are sent to the order API;
- order creation uses a persistent idempotency key;
- email/password uses Supabase Auth rather than simulated OTP;
- site configuration and image uploads are server-backed;
- Arabic and English expose the same complete key set;
- root, customer routes and `/admin` support browser refresh/deep links.

## Verified on Staging Supabase

- Migration `customer_claude_site_config` applied successfully.
- `cc_customer_web_theme` now has additive draft/published JSON configuration columns.
- `anon` and `authenticated` have no direct table privileges; only the server-side
  service role can read/write the configuration table.
- `city-center-customer-admin-api` deployed as version 7.
- `city-center-customer-public-api` deployed as version 6.
- The public bootstrap returned version 5 and the normalized Staging catalog.
- Pre/post security and performance advisor results did not gain a new warning.

## Browser verification

The app was manually inspected at a 390×844 viewport: Arabic menu, item, cart,
email/password sign-in and responsive admin login rendered and navigated correctly.

Playwright was also attempted, but this Windows host refused to launch its Chromium
binary with `spawn UNKNOWN` before any assertion ran. The browser specs remain in
`tests/customer.spec.ts` for CI or another machine.

## Not yet verified

- Authenticated quote/create-order/status requires a usable Staging customer login.
- Accept & Print requires a connected, signed-in Staging branch Android/Sunmi device.
- Admin draft/publish and media-upload mutations require the user's Staging admin login.

These are environment/credential/device checks, not local build failures.
