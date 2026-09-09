# City Center integration

The approved Claude React design is the presentation layer. Staging Supabase remains
the source of truth for customers, menu data, prices, modifiers, availability, delivery
areas, routing, quotes, orders and status.

## Runtime flow

1. `city-center-customer-public-api/bootstrap` supplies the normalized customer-web
   catalog plus the published presentation configuration.
2. Supabase Auth signs in customers with email and password.
3. `city-center-customer-api/profile`, `addresses`, `quote`, `create-order`, `orders`
   and `track` handle the authenticated customer workflow.
4. The secure quote calculates prices, delivery charge, promotion, ETA and branch.
5. Create-order calls `cc_create_customer_channel_order_v1`, entering the same normalized
   `cc_orders` / order-events / print-job pipeline consumed by the branch app.
6. A client request ID is retained across retries so a network retry cannot duplicate an
   order.

The browser never submits its own branch assignment or trusted total.

## Admin split, one account

- `/admin` on the customer site manages presentation: every customer-facing translation,
  brand/logo asset, colors, fonts, sizes, spacing, page sections, visibility switches,
  ordering and customer product/category card images.
- Menu names, SKUs, prices, availability, modifiers, branches, providers, delivery areas,
  delivery charges and ETA stay in the existing Staging Customer Web administration page.
- Both use the same existing Staging admin username and password.

Draft presentation settings are stored in `draft_config`. Customers see only
`published_config`. Image bytes are uploaded to the existing Staging asset service and
only their public URLs are stored in the configuration.

## Environment boundary

`public/config.js` pins every browser/API call to Supabase Staging
`crtaidddnnybksaupidx`. The Netlify project is configured to build this Vite app from the
Git `staging` branch. Nothing in this integration authorizes or targets Live.
