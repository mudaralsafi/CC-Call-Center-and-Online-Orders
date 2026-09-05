# Audit remediation candidate — Staging only

Historical candidate report. The unmerged [v10.83 continuation](AUDIT-HISTORY-REBUILD-v10.83.md) supersedes its history/rebuild status and version/count claims. Results below describe the earlier v10.82 run, not a deployment.

5 September 2026. **Draft, not deployed; not production-ready certification.**

Base fetched from GitHub: `origin/staging` = `64753ad469a481649617476ed62cf2b18f302dd5` (v10.81). `origin/main` remains `dcdaeceaa6f815416af7aaf2897b033a894569bb`. These branches are no longer identical because v10.81 was Staging-only. Work is isolated on `audit-reliability-hardening-20260905-b72f4e`. No Live source, infrastructure or main branch was modified. No hosted migration, Edge Function deployment, device installation or branch merge was performed for this candidate.

## What the operator gets

- Staff can continue taking the next order after the v10.81 durable handoff, even while an earlier submission is awaiting a response. This change preserves that behavior.
- Customer retries/reloads reuse the original saved order identity and contents instead of generating another order. A genuinely rejected request can be edited; an unknown result must first be resolved. Saved submissions are scoped to API environment and account. Storage failure prevents sending and retains the editable cart.
- A temporary identity lookup outage is a retryable service failure, not proof of logout. Old-session replies cannot replace a new account or log it out. Customer token refresh is bounded and single-flight.
- Old web/Android responses cannot replace newer confirmed order content/status. Incremental order sync compares visible-row fingerprints rather than treating timestamps as commit order. Full configuration reconciliation remains periodic (web 60s, Android 120s).
- Android records print success only after SUNMI's whole-transaction `onPrintResult(0, ...)`, not `onRunResult`. Persisted attempt markers and server attempt fencing prevent blind crash/lease retries. Manual reprints use durable immutable snapshots with an actor audit trail.
- If output is uncertain, **printing for that branch pauses**, while order receiving/acceptance remains available. Staff see a review prompt, inspect the paper, and choose complete receipt present or request another copy. A reprint can produce a duplicate if the original actually printed. Physical exactly-once printing is not promised.
- Two simultaneous +15-minute delay commands add 30 minutes. Repeating the same command after a lost response does not add more delay. The UI uses the returned authoritative value.
- Staff password/role/branch/activation changes revoke sessions in the same database transaction; removing the final active administrator is rejected, including concurrent changes. Password changes require signing in again, including on the changing user's current device.
- Order clocks read/index cached orders once per tick and skip hidden pages. Cache-quota failures keep confirmed server results in memory. SheetJS is pinned locally to 0.20.3 with SRI, upstream license and an Arabic import/export regression test.

## Audit findings: exact status

| Finding | Candidate status / evidence |
| --- | --- |
| P0-01 physical-print acknowledgement | Code and local protocol/callback tests corrected; **real SUNMI hardware gate remains open**. |
| P0-02 customer duplicate retry | Actual client lost-response/reload test and real IndexedDB tests pass. SQL replay is before mutable eligibility. Hosted customer E2E remains open. |
| P1-01 staff submission ambiguity | Previously fixed in Staging v10.81; 34 behavioral regressions still pass. |
| P1-02 late-commit sync | Real delayed-COMMIT and actual handler tests pass with visibility checkpoint. Android acknowledges checkpoints only after application. Configuration recovery is periodic, not instant commit-safe streaming. |
| P1-03 stale response regression | Web behavioral and Android AppState tests pass. |
| P1-04 auth outage logout | Twelve actual staff/admin handlers tested with HTTP failure, malformed identity reply (including null/missing-field rows) and network failure; existing order-api tests retained. Customer refresh outage/session-switch tests added. |
| P1-05 unbounded history | **Partially addressed only.** Timer parsing, caching failure and unchanged-poll transfer improved. Active/history separation, paged history, bounded changed projection and large-history performance remain open. |
| P1-06 clean migration replay | **Open.** LF normalization policy added. Sanitized legacy admin seed, missing `app_data` foundation/policy, and empty-data aggregate failure are not repaired. Historical migrations were not silently rewritten. |
| Concurrent ETA loss | Real concurrent delta and identity replay tests pass. |
| Session revocation and last-admin race | Real rollback/commit and concurrent account tests pass. Does not assert revocation of already in-flight requests. |
| Spreadsheet vulnerability | 0.18.5 removed from active HTML; official 0.20.3 vendored and round-trip tested. No blanket dependency-security certification. |
| Weak tests/release gates | Real web tests plus Android JUnit wired into Staging PR CI. Local SQL harness included; **clean DB fixture provisioning/SQL CI and required branch protection remain open**. |
| Historical docs/parity | This document supersedes old handoff version/count claims for this candidate only. No hosted parity claim. |
| Backups, hosted latency, network/Doze/shift soak | **Unverified.** Requires isolated restore drill, Staging API measurements and actual branch device testing. |
| Health margin / data-retention / complete privacy review | **Open follow-ups.** No guessed timeout threshold or silent historical deletion. |

The checkpoint hashes all visible order metadata; it is not a bounded event feed. Changed/bootstrap projections still include historical orders. Old clients without a checkpoint receive full order projections each poll. Do not represent this as a completed scalability fix.

## Source and compatibility inventory

- Call Center editable source: `staging-v10.73-v5.62/web/editable-source`, HTML entry `index.html`, candidate `STAGING v10.82.0`.
- Customer source: `staging-v10.73-v5.62/customer-web/public`, `app.js`/`submission.js` asset version 5.15.0. Unchanged CSS retains 5.14.0 cache key.
- Android editable project: `staging-v10.73-v5.62/android/source`, package `com.citycentercallcenter.staging`, code **98**, name **5.63-reliability-staging**, label **City Center Branch STAGING**. Build output under `app/build/outputs/apk/debug/app-debug.apk` is generated and not committed; historical packaged APKs are not this version.
- Active backend: **97 migrations**, **16 Edge Functions** (plus `_shared/auth-fetch.ts`). Historical Live baseline/counts are unchanged.
- New ordered migrations: `20260905130110_audit_reliability_guards.sql`, `20260905131151_print_completion_protocol.sql`, `20260905133211_idempotent_branch_commands.sql`.
- Changed Edge Function entry points: android-ui-config, branch-ops-api, call-companion-api, customer-admin-api, customer-api, device-health-api, legacy-app-api, live-api-v3, live-api, modifier-admin-api, order-api, self-password, session-persistence, user-delete (each prefixed `city-center-`). Deploy shared auth code with its 12 importers, not independently.

No new secret values are required. Existing server-side Supabase service credentials remain server-only. New command/results RPCs are revoked from public/anon/authenticated; authorization and actor/branch scope are established by the authenticated Edge handlers. The new command table has RLS and no client grants.

## Test results

Commands run from repository root unless noted. Node 24.19.0; Windows local PostgreSQL 17.6; Edge 152/Playwright 1.62.1; JDK 17, Gradle 8.9, Android SDK 35.

1. `node --test --test-isolation=none tests/call-center-submissions/caller.test.cjs tests/call-center-submissions/edge.test.cjs tests/call-center-submissions/outbox.test.cjs tests/reliability-hardening/local.test.cjs`: **61/61 PASS** (34 prior plus 27 new actual-function/behavioral tests).
2. `node staging-v10.73-v5.62/web/editable-source/VERIFY_STAGING_LOCAL.js`: **16/16 scripts PASS**: VERIFY_20260830_RELIABILITY; V10_66; V10_67; V10_68_I18N; V10_69_ORDER_STATE_MACHINE; V10_70_TERMINAL_RULES; V10_71_ORDER_ACTION_IDS; V10_72_MODIFIER_USABILITY; V10_73_REPEATABLE_MODIFIERS; V10_74_CUSTOMER_CHANNEL; V10_75_HOME_CARDS; V10_77_CUSTOMER_ADMIN_I18N; V10_78_CUSTOMER_THEME; V10_79_COMPACT_CUSTOMER_ADMIN; V10_80_ADMIN_DRAWER; V10_81_DURABLE_SUBMISSIONS. Most older scripts are static checks, not E2E tests. Their literal expected versions were updated, not their business assertions removed.
3. `npm run check --prefix staging-v10.73-v5.62/customer-web`: **PASS**, syntax and MVP contract.
4. `node tests/reliability-hardening/browser.cjs`: **6/6 PASS**: two-tab identity serialization; all-tabs-close/reopen recovery; durable confirmed response; account-scope separation; actual Call Center offline boot; actual Customer offline boot. Every non-localhost request is blocked. These page boots are not authenticated hosted journeys.
5. Android project: `gradlew testDebugUnitTest assembleDebug`: **BUILD SUCCESSFUL; 13 JUnit tests PASS**. PrintCompletionTest: 5; ExistingBehaviorTest: 5 (receipt text, approved snapshot selection, revision identities, version rules, action intents); OrderProjectionTest: 3 (stale list, late row, old bootstrap). The real printer is not simulated by claiming a successful hardware print.
6. `node staging-v10.73-v5.62/android/source/VERIFY_V5_62_REPEATABLE_MODIFIERS.js`: **PASS**, source-level identity/modifier check; its input paths now resolve from its own directory, including when called by CI from the repository root.
7. `node --test --test-isolation=none tests/reliability-hardening/database.test.cjs`: **10/10 groups PASS**, individually:
   - 7-second delayed COMMIT changes the checkpoint only after becoming visible.
   - Parallel +15 commands yield +30; replay does not increment; changed intent is refused.
   - Durable manual print identity, expired-lease uncertainty, paused paper queue, stale/null completion rejection and idempotent operator review.
   - Password change and session deletion commit/rollback together.
   - Last-admin removal blocked.
   - Simultaneous administrator deactivation has exactly one winner.
   - Existing customer order replay before changed profile/routing/promotion eligibility; changed payload rejected. This test constructs a synthetic already-committed customer row, not an end-to-end first customer checkout.
   - New internal RPCs unavailable to anon/authenticated.
   - **168 role/status/action cases** still match the original rules, including no terminal reopen.
   - **Two concurrent lanes, 50 orders, 200 create/accept/dispatch/deliver operations**, no lost/duplicate order IDs, all delivered. About 11.9 seconds locally, including psql process startup; **not hosted latency or 50 physical receipt tests**.

Local SQL uses only `127.0.0.1:55437/city_center_audit`, synthetic `audit-*` users and synthetic orders. It upgrades the previously repaired diagnostic fixture, not a clean 97-migration rebuild. Four earlier pg_net migrations could not run on the Windows distribution. SQL suite provisioning is not yet portable/CI-complete; see the original audit. Earlier test runs exposed stale version literals, test-harness JSON parsing and sandbox process restrictions; the results above are the corrected reruns, not claims those earlier attempts passed.

## Staging rollout gate — do not merge blindly

This PR must remain draft/unmerged until the incomplete items are reviewed. GitHub merging Staging may deploy web automatically; that must not outrun its backend dependencies.

For a later authorized **Staging-only** rollout: record backup/rollback artifacts and exact commit; pause Staging test traffic/receivers; apply only the three new migrations in order; deploy the 14 changed functions with their shared module; update **every Staging branch receiver** to the tested APK; merge the tested PR into Staging; verify both Staging sites and the physical device together. The printer protocol and ETA commands need the new RPCs. Legacy clients cannot provide the new completion guarantees. Existing Live clients remain untouched.

Test actual receipt contents/quantities, successive notes, accept/edit/cancel races, paper-out/mid-print failure, crash before/after output, offline response after commit, reboot/Doze, slow-network recovery, queued orders without blocking the next agent order, duplicate taps and a full-shift soak. Confirm complete-paper and reprint review choices with staff. Unknown print recovery is an operational decision, not an automatic retry.

Do not downgrade to an old printer consumer and let it automatically reclaim ambiguous jobs. On a Staging failure, pause its receiver and preserve print attempts/events and submission envelopes; reconcile them before any rollback. No destructive/down migrations are supplied. Never drop the durable queue to clear an error.

Still required before claiming restaurant-wide readiness: bounded active/history APIs and UI, verified legacy baseline/secure admin bootstrap/empty rebuild, SQL CI, representative hosted stress/latencies, hardware acceptance and backup/PITR restore evidence. Promotion to Live requires Mudar's separate approval of the exact tested release and an environment-specific Live bundle.

## Reference documentation used

- [Supabase changelog](https://supabase.com/changelog), [database functions](https://supabase.com/docs/guides/database/functions), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).
- [SUNMI transaction-print completion specification](https://cdn.sunmi.com/public/generalfile/mgt-document/841c6680d673447ba9c5d9b1e1131d01.pdf).
- [SheetJS standalone installation](https://docs.sheetjs.com/docs/getting-started/installation/standalone/) and [vendor advisory](https://cdn.sheetjs.com/advisories/CVE-2024-22363). Exact dependency hash/license in the vendor directory.
