# Local reliability tests

Run from the repository root with Node 24. Never point these tests at hosted Staging or Live.

```sh
node staging-v10.73-v5.62/web/editable-source/VERIFY_STAGING_LOCAL.js
node --test --test-isolation=none tests/reliability-hardening/local.test.cjs tests/reliability-hardening/history.test.cjs
npm run check --prefix staging-v10.73-v5.62/customer-web
```

The first command runs 16 safe verifiers including 34 actual submission cases. The second runs 38 handler/client/history/rebuild cases: **72 behavior cases total**, not counting static checks.

## Browser

```sh
npm ci --ignore-scripts --prefix tests/reliability-hardening
tests/reliability-hardening/node_modules/.bin/playwright install chromium
node tests/reliability-hardening/browser.cjs
node tests/reliability-hardening/history-browser.cjs
```

CC_BROWSER optionally selects installed Chromium/Edge. Every non-localhost request is blocked. Six storage/offline-boot checks plus five actual DOM history checks are not authenticated hosted journeys.

## Fresh local database

Follow [the safe rebuild recipe](../../tools/database-rebuild/README.md). Set CC_TEST_PSQL to psql and CC_TEST_DB to a fresh city_center_rebuild_<unique>. The harness forces localhost:55437 and refuses other targets; existing database names are never reset.

```sh
node tools/database-rebuild/rebuild.cjs --local-platform
node tests/reliability-hardening/seed-rebuild.cjs
node --test --test-isolation=none tests/reliability-hardening/database.test.cjs tests/reliability-hardening/history-database.test.cjs
```

All data is synthetic. The 16 groups are:

1. Late commit changes the visible checkpoint.
2. Concurrent/idempotent ETA commands.
3. Durable/uncertain printing, fencing and operator review.
4. Session revocation transaction.
5. Last-admin guard.
6. Concurrent last-admin changes.
7. Customer replay before mutable eligibility.
8. Internal RPC privileges.
9. 168 role/status/action cases.
10. Two lanes, 50 orders, 200 transitions.
11. Working-set visibility, old active orders and cancellation acknowledgements.
12. 50,000 archived orders, full customer totals, bounded pages and generic query plans.
13. Keyset pagination with tied timestamps and cursor scope.
14. Date/query/customer/branch filters.
15. Late working-set commit.
16. New history/statistics RPC privileges.

The Staging PR workflow provisions the isolated database on official PostgreSQL 17.6 pinned by digest. Four historical pg_net installation statements are explicitly skipped on this platform; remaining SQL executes with documented source-derived fresh-install adjustments. This is not full Supabase Auth/Storage/Realtime testing or a restore drill.

## Android

Inside staging-v10.73-v5.62/android/source:

```sh
./gradlew --no-daemon testDebugUnitTest assembleDebug
node VERIFY_V5_62_REPEATABLE_MODIFIERS.js
```

Use gradlew.bat on Windows. Thirteen JUnit cases cover print completion, receipt/revision snapshots, action intents and stale order merging. Physical SUNMI paper, power/Doze, history UI and lifecycle tests remain separate acceptance gates.
