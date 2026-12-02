# City Center integration

The approved Claude React design is the presentation layer. Staging Supabase remains
the source of truth for customers, menu data, prices, modifiers, availability, delivery
areas, routing, quotes, orders and status.

## Runtime flow

1. `city-center-customer-public-api/bootstrap` supplies the normalized customer-web
   catalog plus the published presentation configuration.
2. Supabase Auth verifies the customer's phone number with a six-digit WhatsApp code.
3. `city-center-customer-api/profile`, `addresses`, `quote`, `create-order`, `orders`
   and `track` handle the authenticated customer workflow.
4. The secure quote calculates prices, delivery charge, promotion, ETA and branch.
5. Create-order calls `cc_create_customer_channel_order_v1`, entering the same normalized
   `cc_orders` / order-events / print-job pipeline consumed by the branch app.
6. A client request ID is retained across retries so a network retry cannot duplicate an
   order.

The browser never submits its own branch assignment or trusted total.

## Website settings

- `/admin/quick-settings` publishes valid changes automatically.
- `/admin` stores drafts and renders them in an embedded copy of the storefront.
  Publishing keeps unrelated changes from Quick Settings. The editor asks the owner
  to resolve conflicting edits before publishing.
- The Edge Function checks the current owner ID for both editors and for media uploads.
  Both use the existing owner's staff username and password.
- The main system still owns products, prices, modifiers, branches and delivery areas.
  The website settings can publish web-specific hours, minimums, free delivery and promo codes.

Draft settings keep their publication base in `draft_config`. Customers receive
`published_config` through the public API. A published change reaches other visible
customer tabs without a reload. The app refreshes on tab focus, reconnect and at
five-second intervals. Image uploads store URLs in the configuration.

### Staging configuration

- Set `CUSTOMER_WEB_OWNER_ID` to the owner's existing staff UUID in Supabase Edge Function secrets.
- Set `VITE_GOOGLE_MAPS_BROWSER_KEY` in the customer site's Staging build environment
  to a Maps JavaScript API key restricted to the Staging website. The address picker
  uses OpenStreetMap when the Google Maps key is absent or fails to load.
- Configure `CUSTOMER_PUSH_PUBLIC_KEY`, `CUSTOMER_PUSH_PRIVATE_KEY`,
  `CUSTOMER_PUSH_SUBJECT`, and `CUSTOMER_PUSH_WORKER_KEY` in Supabase Edge Function secrets.
  Vault entries `cc_customer_push_worker_url` and `cc_customer_push_worker_key` identify
  and authorize the notification worker. The queue remains idle until the worker is configured.
- Apply the website settings and notification migrations before deploying the corresponding
  Edge Functions. Verify both editors and the customer site's phone, checkout, and delivery flows together.
- The legal screens use the supplied draft copy. The owner must replace its bracketed
  placeholders and approve the final text before a production release.

## Environment boundary

`public/config.js` pins every browser/API call to Supabase Staging
`crtaidddnnybksaupidx`. The Netlify project is configured to build this Vite app from the
Git `staging` branch. Nothing in this integration authorizes or targets Live.
