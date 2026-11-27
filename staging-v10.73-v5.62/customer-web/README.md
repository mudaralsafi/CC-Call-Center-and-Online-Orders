# City Center Customer Web — Staging

React/Vite implementation of the approved Claude customer-ordering design, connected
only to the active City Center Staging environment.

- Supabase: `crtaidddnnybksaupidx`
- Netlify: `city-center-customer-web-staging`
- Customer home: `/`
- Full catalog: `/menu`
- Design administration: `/admin`
- Build output: `dist`

The menu-style export supplies the visual design, category illustrations and local
fonts. Menu items, prices, images and pickup/delivery availability come from City
Center Staging. Admin-published appearance settings still apply.

## Local verification

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run test:browser -- --project=iphone-390
```

The last command needs a host that permits Playwright Chromium to launch. See
`VERIFICATION.md` for the latest observed results and remaining device/login checks.

## Safety boundary

The browser loads all environment values from `public/config.js`, which is pinned to
Staging. Quotes and orders are recalculated and routed server-side. Never link this
directory or its deployment to a Live Supabase or Netlify project.
