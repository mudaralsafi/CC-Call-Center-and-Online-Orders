# Staging customer order, cart recovery and admin dialog fixes

Scope: audit issues 1, 2 and 6. Feature branch `fix-customer-orders-cart-dialog-20261124`, based on Staging `959827d6f5c0c3c34903eb24d11effea1a058670`. No Live changes or Android changes.

## Behavior

- Order validation accepts the core route UUID used by historical Customer Website snapshots as well as the legacy route ID used by Call Center. Active-route, area-name and branch-assignment checks remain enforced.
- New customer orders use the shared route's legacy ID when the customer channel has a source route. Independent channel routes retain their trusted channel ID; creation is not newly blocked by a missing core mapping.
- Pure waiting-order note edits preserve existing channel prices, delivery fee and promotion. Changing protected fields still invokes full canonical validation. Accepted-order approval rules remain unchanged.
- Customer cart quantities, repeated option IDs, item notes, order notes and promo input persist locally per account (and separately for guests). Restored carts obtain a fresh server quote before a new submission.
- The React checkout now uses the existing transactional IndexedDB submission journal. It saves the entire immutable request before sending and reuses it after lost responses, reloads and concurrent-tab submissions. An uncertain result remains visible with Retry. A definite 422 validation rejection retains the cart for correction; network failures, 5xx and conflicts do not create a fresh request.
- Requests and token refreshes have a 20-second timeout per attempt; authentication refresh retries once, rather than recursively forever. The cart is cleared only after confirmed success, with confirmation journaled first.
- Validation notices appear above admin editors, retain Tab focus and return focus to the editor when dismissed.

## Local verification

- Customer typecheck, production build and 24 tests: passed, including guest-to-account cart transfer and exclusion of sign-in fields from persisted drafts.
- Actual built browser: cart/options/notes survive refresh; lost-response retry after refresh yields one identical request; IndexedDB shares an envelope across tabs; notice click, Tab, Escape and focus restoration: passed.
- All 16 Call Center offline verifiers (including submission behavior tests): passed.
- Existing PostgreSQL reliability/history suite: 16 passed, including 168 permission/state rules, two-agent 50-order/200-transition run and 50,000 archived orders.
- Six new PostgreSQL regression cases: passed (UUID/legacy route parity, invalid routes rejected, waiting edits and accepted revision, note-only price preservation, privileges, real customer creation using shared legacy route).
- Fresh application-schema rebuild including the new migration: passed using the repository's documented local PostgreSQL recipe. This is not a full Supabase Auth/Storage emulator.
- Existing Windows Playwright 1.47 could not launch the installed Edge. Browser regression passed with the repository's existing Playwright 1.62 harness via `CC_PLAYWRIGHT_MODULE`; CI uses its pinned browser installation.

Commands: `npm run check`, `npm run build`, `node tests/order-recovery-browser.mjs` from customer-web; `node staging-v10.73-v5.62/web/editable-source/VERIFY_STAGING_LOCAL.js`; `node --test tests/reliability-hardening/customer-order-edit-database.test.cjs` against the localhost-only synthetic database harness. Both new regression suites are wired into Staging CI.

Migration: `20261124162435_customer_order_route_identity.sql`. Applied only to Supabase Staging `crtaidddnnybksaupidx`. The CLI-created file was renamed, without SQL changes, to the actual version recorded by the Supabase migration API, so future deployment tools recognize it as applied. No Edge Function deployment required. No historical migration or customer/order record is rewritten by this migration.

Hosted Staging API verification: synthetic customer order #12173 created successfully; replay returned the same order with `created:false`; agent note edit returned 200 and preserved totals; quantity edit returned 200; cancellation returned 200 and final status `cancelled`. Internal RPC privileges remain service-only. Security-advisor findings are unchanged (existing RLS-without-policy informational entries and leaked-password-protection warning).

Physical Sunmi receipt testing remains deferred at the user's request. Browser data survives ordinary refresh/restart, but cannot survive a user clearing site storage or the browser removing it. Frontend deployment verification is recorded in the release response after deployment.
