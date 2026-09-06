# Rider app — Staging implementation

Base: `4f92f83ae32fb80e5dbda41bd03285b532c8772b`, feature branch
`rider-app-staging-20260906-a71d4c`. Live and the historical baseline are out of scope.

## Contract

- Android and iPhone share a React Native app. No navigation or location tracking.
- Admin provisions separate rider accounts and allowed branches. Riders are not staff accounts.
- A receipt has a unique QR reference and a four-digit, branch-scoped fallback code.
  Code reuse is allowed only 24 hours after a terminal outcome. Old QR references never
  point to another order. Exhausting all 10,000 slots falls back to QR, not a failed print.
- Scanning previews the current order. Explicit confirmation claims it atomically.
  Assignment is separate from departure. Only one rider can own an order.
- Preview confirmation expires in two minutes. Late first-time claims are rejected;
  retries of a successful command still return the recorded result. Pickup orders
  do not receive rider tickets.
- The existing authoritative order state machine remains responsible for departure,
  delivery and failure. Riders cannot accept, reject, cancel, edit or reassign orders.
- Failed delivery uses the existing admin-configured reasons, never free text.
- Approved content is authoritative. Pending modifications are flagged, not displayed as approved.
- Offline claims are prohibited. Other actions are persisted before sending, retried with
  the same idempotency key, and visibly pending until acknowledged by the server.
  Version/assignment conflicts require review; they are not blindly retried.
- Cash collection and branch cash settlement are separate, auditable operations.
- Reassignment is staff-only, with an explicit expected assignment version.

## Rollout gates

The migration starts with rider receipts/claims disabled. Enable only on Staging after
backend, mobile and branch-app tests. Do not apply this migration or any bundle to Live.
Never deploy Staging identifiers to Live.

Local automated tests are not a replacement for physical Sunmi QR printing/scanning,
Android airplane-mode/restart testing or iPhone testing. iPhone signed installation
requires an Apple Developer account (not yet available) and Apple build tooling.
Foreground synchronization must not be described as background push notifications.

## Included source

All paths below are relative to the repository.

- `staging-v10.73-v5.62/rider-app`: editable Expo/React Native source, config, lockfile,
  Arabic mobile UI, QR camera/manual code, encrypted cache and durable command queue.
- `staging-v10.73-v5.62/backend-supabase/migrations/20260906203247_rider_delivery_workflow.sql`:
  the only new migration. Historical migration SQL is unchanged. Total: 99 migrations.
- `staging-v10.73-v5.62/backend-supabase/functions/city-center-rider-api`:
  one new function, `index.ts` plus testable `handler.ts`. Total: 17 function entrypoints.
- `staging-v10.73-v5.62/web/editable-source/rider_admin.js`: bilingual staff panel.
  The existing operational cards show the assigned rider.
- `staging-v10.73-v5.62/android/source`: branch app v5.65, code 100,
  `com.citycentercallcenter.staging`, QR receipt support inside the existing
  completion-tracked print buffer; assignment changes invalidate displayed cards.
- `tests/rider-app` and the rider app's `test` directory: synthetic local regression tests.
- `.github/workflows/call-center-submissions.yml`: Staging PR checks, including
  both platform JS bundles and a standalone Linux-built Android test APK.

No Customer Web source or Live baseline source was changed.

## Permission and retry rules

| Operation | Rider | Staff |
| --- | --- | --- |
| Create/accept/reject/cancel/edit order | Never | Existing state-machine rules unchanged |
| Preview/claim receipt | Active account, allowed branch, current accepted/dispatched order, unexpired preview | Not used for staff assignment |
| Depart | Assigned rider, current assignment/content version, accepted, no pending modification | Existing rules |
| Deliver/fail | Assigned rider, dispatched, current assignment/content version | Existing rules |
| Fail reason | Active admin-defined option only | Existing configuration controls |
| Cash delivery | Explicit confirmation of exact current total | Settlement is a different action |
| Reassign active order | Never | Admin or that branch's manager, expected assignment version |
| Confirm cash returned | Never | Admin or that branch's manager, explicit physical-receipt confirmation |
| Create/edit/disable riders; enable pilot | Never | Admin only |

The new API authenticates opaque session hashes in the database; it never accepts
client-supplied actor roles. Three service-only entrypoints use SECURITY DEFINER
with an empty search path and explicit authentication/rate-limit checks, because
normalized order tables deliberately deny direct service-role access. Helpers are
SECURITY INVOKER. All rider tables have RLS; anon/authenticated cannot read or write
them or execute rider RPCs. No new public database grants were introduced.

Successful and rejected stateful commands retain their UUID, fingerprint and result.
Network failure is not a version conflict. Unknown outcomes retain the same pending
command. Version/assignment conflicts require review. Cache updates and queue writes
share one serialized persistence lane; a failed acknowledgement write retains the
original command for idempotent recovery. Unchanged polls do not rewrite SecureStore.

Every active assignment remains in the rider working list, alongside the latest 50
terminal orders from the previous 24 hours. Cash outstanding includes unsettled older
orders. Staff assignment/cash lists use 100-row keyset pages. Login is rate-limited
by global, peer and username buckets; receipt lookup is also rate-limited.

## Local verification

The local rebuild uses the repository's documented synthetic PostgreSQL-platform
recipe: all 99 migrations are replayed, but platform roles/storage/auth are stubbed,
pg_net is unavailable, sanitized historical credential seeds are omitted, and reviewed
historical prerequisites are supplied by the existing recipe. This is **not** proof
of a hosted Supabase deployment or remote parity.

Confirmed local results:

- Rider type checking: PASS.
- Offline persistence/recovery tests: 12/12 PASS.
- Edge handler security/error tests: 7/7 PASS, without Deno network permission.
- Rider admin headless browser: PASS (visibility, escaping, account save,
  agent read-only controls, asynchronous logout cleanup; external requests intercepted).
- Existing safe web verifiers: 16/16 PASS, including 34 submission-behaviour cases.
- Existing local/history unit regression cases: 38/38 PASS.
- Existing browser storage/offline/history regressions: PASS.
- Android and iOS Hermes JavaScript bundles: PASS. Not a native iOS build.
- Sunmi branch app: `testDebugUnitTest` 17/17 PASS; `assembleDebug` PASS;
  repeatable-modifier source verifier PASS.
- Rider dependency audit: zero reported npm vulnerabilities with the committed
  `xcode → uuid` override (point-in-time result, not a security guarantee).

Final database verification:

- Fresh replay `city_center_rebuild_rider_a71d4c_verified`: PASS with the platform
  limitations above; no migration failures.
- Rider scenarios through the actual `service_role`: 19/19 PASS.
- Service-role/anonymous/authenticated privilege probe: 1/1 PASS.
- Existing database/history regressions after the rider migration: 16/16 PASS,
  including 168 role/state/action cases, two concurrent agent lanes creating and
  completing 50 orders / 200 transitions without losses, late commits, immutable
  print recovery, and 50,000 historical orders without an enlarged working response.
- Earlier attempts found direct-table/extension privilege errors when testing as
  `service_role`, a queued-cache write race, and pickup-ticket leakage. These were
  corrected and covered by the final reruns above. No failed attempt was deployed.

Native rider APK build and physical installation remain distinct verification gates.

## Deployment and physical acceptance checklist

1. Review this feature PR into `staging`; do not merge or deploy to `main`.
2. Verify the target is Supabase `crtaidddnnybksaupidx`; apply only this reviewed
   feature migration and deploy `city-center-rider-api`. Its URL guard rejects Live.
3. Verify the admin Staging deployment, install the branch Staging app and rider
   Staging test APK. The rider package is `com.citycentercallcenter.rider.staging`,
   version 0.1.0/code 1, separate from the Sunmi branch app.
4. Create synthetic pilot riders through the Admin panel. Enable the pilot only
   with the new branch app installed. New accepted receipts receive the ticket;
   existing receipts require a manual reprint, never a silent historical rewrite.
5. Physically test QR sizing/scanning, leading-zero codes, two-phone claim races,
   modification/reassignment/cancellation, cash and failed delivery, interrupted
   responses, airplane mode, force-close/reopen, and screen-off/wake.
6. Repeat on a signed iPhone build after Apple tooling/account setup.
7. Pausing new claims is a containment switch, not a schema rollback; existing
   assigned deliveries can still complete. Preserve assignment/command/cash history.
   Restoring the old branch APK alone is insufficient for full backend rollback.

This pilot deliberately has no maps, GPS or background push service. Keep it open
while working. Physical printer/device behaviour, hosted Staging authorization/RLS,
and foreground-to-background transitions are not established by local unit tests.
Production use requires a separate reviewed and explicitly authorized release.
