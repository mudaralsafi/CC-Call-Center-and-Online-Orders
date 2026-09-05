# Customer Web MVP — Staging implementation record

## Safety boundary

- Supabase target: `crtaidddnnybksaupidx` (Staging only)
- Call-center Netlify target: `city-center-call-center-staging`
- Customer Netlify target: `city-center-customer-web-staging`
- Live is a read-only historical reference and must never receive these files.
- The three Customer Web migrations were applied to Staging on 2026-09-02. No Live project was contacted or modified.

## Verified Staging baseline

Read-only verification on 2026-09-02 found the Staging Supabase project healthy with the same 87 baseline migrations and 15 baseline Edge Functions as the corrected v10.73/v5.62 handoff. The authoritative branch flow reads the normalized `cc_orders` projection and performs branch actions through the normalized order API, including durable Accept & Print jobs.

## Local changes prepared

1. Added an isolated Customer Web configuration layer for its own menu, prices, modifier choices, participating branches, delivery areas, fees, providers, ETA rules, availability, and change history.
2. Added server-side quote and routing functions. The browser cannot submit a trusted price, delivery fee, or assigned branch.
3. Added a service-role-only Customer Web order-create function that writes a `waiting` order into the authoritative `cc_orders` table and adds an `order_created` event to `cc_order_events`.
4. Added Customer Web ownership/source fields to `cc_orders` without replacing the existing Call Center create function.
5. Added authenticated order history and status tracking for Customer Web orders.
6. Added the Customer Web admin API, using the existing Staging Admin session and recording configuration changes in the isolated audit table.
7. Added the customer-facing web MVP and pinned it to the active Staging project.
8. Added two full-width Admin navigation columns in the same order:
   - Call Center: Branches, Delivery Areas, Menu & Prices, Modifiers, History, Settings, Users
   - Customer Web: Branches, Delivery Areas, Menu & Prices, Modifiers, History, Settings, Providers
9. Added the expandable/collapsible hamburger control and Arabic labels.
10. Replaced the misleading Staging footer and connection-error references to “Live” with explicit English and Arabic Staging labels; operational phrases such as “live orders” remain unchanged.

## Staging rollout order

1. Re-run all local safety and compatibility checks.
2. Apply the three migrations in filename order. **Completed.**
3. Verify table security, function privileges, seeded Customer Web settings, and normalized order-pipeline health. **Completed.**
4. Deploy only these Staging Edge Functions:
   - `city-center-customer-public-api` — **completed, version 2**
   - `city-center-customer-api` — **completed, version 2**
   - `city-center-customer-admin-api` — **completed, version 1**
5. Deploy the Call Center Staging admin web files. **Completed:** current deploy `6a983d37643618a2b81460bb`.
6. Deploy the Customer Web Staging site. **Completed:** deploy `6a983b62d8f7b89a7012cd0f`.
7. Run a browser smoke test: bootstrap, menu, sign-in/sign-up controls, authenticated quote, create-order, and customer tracking are **completed**.
8. Place one clearly marked Staging order, verify its assigned branch in `cc_orders`, then verify it appears in the Staging branch flow. **Completed:** order `12171`, `waiting`, Naseem branch, 2,500 IQD. The order appears once in the Naseem branch projection and in no other branch projection.
9. Complete Accept & Print on the Staging Android device when that device is available.

## Known external test dependency

The final device proof requires access to a Staging Android branch device and printer. Until then, the normalized database event and branch API projection can be verified, but physical printing cannot be claimed as tested.

Server-side delivery and pickup quote smoke tests passed after deployment. The authenticated Customer Web flow created order `12171` with one `order_created` event, a customer-owned normalized record, and successful customer tracking. No print job exists before branch acceptance, as expected. The temporary test login was disabled and its sessions were revoked after verification; the order remains for the Android Accept & Print test.

Only physical Accept & Print remains. It requires the Staging Android app to be logged into the Naseem branch device and connected to its printer.
