# Local reliability tests

Run the dependency-free actual-handler/client suite with Node 24:

```sh
node --test --test-isolation=none tests/reliability-hardening/local.test.cjs
```

Browser tests use real IndexedDB and actual page boot, with every non-localhost request aborted:

```sh
npm ci --ignore-scripts --prefix tests/reliability-hardening
tests/reliability-hardening/node_modules/.bin/playwright install chromium
node tests/reliability-hardening/browser.cjs
```

`CC_BROWSER` optionally points to an installed Chromium/Edge executable. No authenticated hosted ordering or physical printing is performed.

The database suite is **not** self-provisioning. It requires the dedicated synthetic audit fixture, upgraded with the three v10.82 migrations, on `127.0.0.1:55437`, database `city_center_audit`, role `postgres`. Set `CC_TEST_PSQL` to a local psql executable. The harness does not accept a remote hostname/URL and refuses non-`audit-*` staff accounts. It creates synthetic orders/events/accounts and is inappropriate for any business-data database.

```sh
node --test --test-isolation=none tests/reliability-hardening/database.test.cjs
```

Prerequisites: original audit's Supabase platform/legacy fixtures, synthetic routing/catalog (Harithiya and CC-1001), and two active synthetic administrators. The unrepaired historical migration bootstrap makes clean, automated provisioning an open audit item. Do not silently skip that limitation or run these tests against hosted Staging/Live. It is intentionally not included in cloud CI until isolated provisioning is complete.

Android's `testDebugUnitTest` now runs 13 JUnit cases, including five former standalone suites. The test-only JSON dependency allows actual AppState tests instead of Android's throwing JSON stubs. SUNMI paper, power and lifecycle tests remain a separate hardware gate.
