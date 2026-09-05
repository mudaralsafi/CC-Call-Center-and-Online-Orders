# Reliability continuation — Staging-only draft

5 September 2026. **Not deployed; not production-readiness certification.**

## Source and safety

Fetched both branches before editing and again before publishing: main dcdaeceaa6f815416af7aaf2897b033a894569bb; staging 64753ad469a481649617476ed62cf2b18f302dd5. They differ because Staging includes the prior v10.81 submission release.

Feature branch audit-history-rebuild-20260905-c91e7b started from that Staging head, then fast-forwarded prior draft reliability work at 6d34ca122064491f6424aba1e5a01609e0cf631f. It includes and supersedes draft PR #9; do not merge both as independent releases.

Live baseline/main, hosted databases/functions, Netlify and devices were not modified. Only isolated localhost synthetic databases were written. Historical migrations are untouched; generated APKs/caches/test records/secrets are not committed.

## What improves

- Current screens receive the working list, not all archived orders. All waiting/accepted/dispatched orders, pending changes and unacknowledged cancellations remain visible regardless of age. Other records created/updated since yesterday midnight in Baghdad also remain. No orders are deleted.
- Web/Android history loads 50 orders per page, with server-side customer/date/search/status/branch filtering BEFORE pagination. Android uses a separate history worker so archive reads do not queue ahead of order actions/polling.
- Customer totals/last orders/favorite still include history through indexed server lookups. Unavailable statistics show unknown/loading, not false zero. A complaint retains its selected order snapshot even after cache eviction.
- History replies and caches are account-scoped; branch accounts cannot override their branch. Failed web refresh retains the previous page visibly labeled stale with retry. History never merges back into operational state.
- Working checkpoint and payload use one SQL statement snapshot; late commits appear on the next poll. Old clients keep their existing full-history protocol and do not gain this improvement until updated.
- A repeatable fresh local application-schema recipe and separate secure admin bootstrap replace dependence on the old manually repaired audit fixture. SQL regressions are now wired into CI.

All v10.82 work remains included: durable customer retries, temporary identity failures without forced logout, stale-response protection, physical print-completion and uncertain-output review, atomic/idempotent ETA, session/last-admin safeguards, patched local SheetJS. Their operator tradeoffs remain as described in the earlier report.

## Candidate inventory

- Web **STAGING v10.83.0**: staging-v10.73-v5.62/web/editable-source/index.html, new order_reads.js.
- Android **com.citycentercallcenter.staging**, code **99**, name **5.64-history-reliability-staging**, label **City Center Branch STAGING**.
- Local debug APK SHA-256: **e8912af2f039c43d16cf036644580cc99603bbb356acae659be208f8064664b6**. Generated app/build/outputs/apk/debug/app-debug.apk is not committed.
- Backend **98 migrations, 16 Edge Function entry points** plus shared modules. Fourth candidate migration: **20260905151908_bounded_order_reads.sql**. Core city-center-live-api adds opt-in working-v1 sync and paged reads. Internal service-only RPCs: cc_order_working_set_v1, cc_order_history_page_v1, cc_customer_order_stats_v1.
- Customer Web unchanged from the v10.82 candidate (JS asset version 5.15.0).
- Historical packaged deployment output/APKs/manifests are not this candidate or remote-parity evidence.

## Verified results

Local Node 24.19, PostgreSQL 17.6, Edge/Playwright 1.62.1, JDK 17, Gradle 8.9, SDK 35.

| Check | Result |
| --- | --- |
| Actual submission/client/handler behavior | **72/72 PASS** (34 submission + 27 reliability + 11 history/rebuild/complaint) |
| Safe Staging web verifiers | **16/16 PASS**, includes the 34 submission cases above; no Live/network verifier run |
| Customer syntax/MVP contract | **PASS** |
| Real local browser storage/offline boot | **6/6 PASS** |
| Real history DOM/navigation/search/offline/account switch/Arabic | **5/5 PASS** |
| Android unit tests | **13/13 PASS**, no failures/errors/skips |
| Android assembleDebug | **BUILD SUCCESSFUL**; package/version verified in output metadata |
| Android repeatable-modifier/source verifier | **PASS** |
| Fresh application DB rebuild | **98 migrations + foundation PASS_WITH_PLATFORM_LIMITATION**; zero staff/credentials/sessions/orders before separate test seed |
| Database regressions on fresh rebuild | **16/16 groups PASS**, including 168 permission/status/action cases and 2 lanes / 50 orders / 200 transitions |
| Archive stress | **50,000 old orders** do not increase working response; complete customer totals remain correct; page size 50 |
| Generic prepared working-query plans | No archive-sized sequential scan; final local sample **9.036 ms branch / 9.837 ms all branches** |
| Pagination | 125 tied timestamps traversed without missing/duplicate IDs; filter/cursor scope checks pass |
| Internal read RPC access | anon/authenticated execution prohibited |

The stronger query-plan test found an archive-wide join scan even after the response-size test passed. Per-visible-ID indexed lookup now prevents it; the generic-plan regression checks this. Timings exclude hosted network/Edge/auth and are **not response-time promises**. The 50-order SQL test does not print physical receipts.

All earlier failures (test-server Arabic charset and stale expected-version literals) were corrected and rerun. See tests/reliability-hardening/README.md for commands and each database group. The rebuild recipe documents provenance/adjustments in tools/database-rebuild/README.md; reports are generated locally and uploaded by CI as artifacts.

CI now has a fresh PostgreSQL rebuild/database job in addition to web/browser/Android jobs. Its actual remote result belongs on the PR; adding the workflow alone is not proof of a passed CI run or required branch protection.

## Remaining gates — do not claim everything resolved

1. **Full Supabase/restore:** minimal synthetic Auth/Storage prerequisites and four explicitly skipped pg_net extension-installation statements. Remaining SQL runs with reviewed seed/empty-data adjustments and the missing verified foundation. Not raw migration replay or full Supabase parity. Unverified full-platform execution is disabled. Backup/PITR restoration is untested.
2. **Real SUNMI:** new history UI, paper-out/partial print, crash before/after output, reboot/Doze and uncertain-output review still need physical Staging device acceptance. Compilation and callback tests cannot certify paper output.
3. **Hosted/slow network:** no authenticated hosted E2E, P95/P99, weak-Wi-Fi reconnect measurement, full-shift soak or remote artifact parity check for this candidate.
4. **Scale limits:** working data is bounded by current/recent workload, not an absolute row cap; active work is never hidden. Arbitrary-text archive search and very long individual customer histories still cost database work. Other shared configuration/customer lists are not fully paginated. No retention/deletion policy was invented.
5. **Pagination:** keyset paging handles stable records without offset drift but is not a long-lived MVCC export snapshot. Concurrent edits/late commits may require refresh. History pages are explicit refresh views, not instant streams.
6. Wider privacy review, mandatory CI branch protection, capacity margins and backup operations remain separate acceptance gates.

## Coordinated Staging rollout gate

Keep the PR draft/unmerged until reviewed. Merging Staging automatically deploys web, which must not outrun backend dependencies. The v10.82 printer/ETA protocol also requires coordinated rollout.

For a later authorized Staging rollout: record exact commit and backup/rollback artifacts; pause Staging test traffic/receivers; apply only the four candidate forward migrations (the three v10.82 migrations, then bounded_order_reads); deploy the 14 candidate changed functions and shared auth code; update every Staging receiver to the matching APK; merge the tested feature PR into Staging; verify both Staging websites plus device together.

Preserve submission envelopes and print attempts/events on failure. Pause receivers and reconcile ambiguous output before rollback; do not delete queues or blindly reprint. No Live release is authorized. Promotion requires Mudar's explicit approval of the exact tested release and environment-specific Live bundle.
