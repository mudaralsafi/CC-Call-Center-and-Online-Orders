# City Center Customer Web — Staging

This is the customer-facing web MVP for the active City Center Staging environment.

- Supabase project: `crtaidddnnybksaupidx`
- Netlify target: `city-center-customer-web-staging`
- Publish directory: `public`
- Local check: `npm run check`
- Local preview: `npm run serve`

The browser talks only to the public and authenticated customer Edge Functions. Menu prices, modifiers, availability, delivery fees, ETA, and branch selection are recalculated server-side before an order is created.

Do not link this directory to any Live Supabase or Netlify project.
