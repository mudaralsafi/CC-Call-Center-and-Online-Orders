# Call Center v10.81 — durable submissions, first audit-fix batch

Scope: Call Center web creates and edits, plus the shared order API's submission
resolution endpoint. No Android, Customer Web, SQL migration, price calculation,
order-state-machine rule, or printer change is included. Live is not a target.

## Operator behavior

1. Existing customer/cart/routing/branch checks still run. Editing still requires
   a current-order read before handoff; this check can wait on a slow connection.
2. Confirm freezes the exact request, including timestamps and identity, and waits
   for an IndexedDB transaction to **commit**. Storage failure leaves the draft open.
3. Only after local persistence, the cart clears and the dashboard becomes available
   for another order. A separate bilingual panel says the server has NOT confirmed it.
4. Background delivery first asks whether that exact submission already exists for
   the authenticated submitter. If yes, it loads the canonical current order. If not,
   it sends the original frozen payload with the original idempotency key.
5. Server confirmation is persisted before updating the display/cache. A display
   exception cannot turn an acknowledged success into another create request.
6. Version/business conflicts require review, never automatic rebasing or replacement.
   The saved copy is readable in the panel. Retry checks/resends the SAME copy and key.
   Unconfirmed entries cannot be dismissed. Confirmed entries may be dismissed.

“Saved locally” does not mean “received by branch”, “accepted”, or “printed”.
The panel is a submission tracker, not a replacement for the canonical order status.
For edits, branch approval/acknowledgement rules are unchanged.

## Retry and retention limits

- At most two active submissions per tab; atomic 60-second leases coordinate tabs.
  Database idempotency remains necessary if a browser/network replays a request.
- Each HTTP operation has a 15-second deadline, including reading the JSON response.
- Exponential jittered retry; at most five automatic attempts and a two-minute window.
  Old entries are checked for a previous commit but are not newly sent after the window
  without explicit operator retry. Retries never mint a different identity.
- HTTP 401 pauses the job; sign in as the same user and retry. A database outage in
  the order API authentication lookup returns 503, not a false invalid-session 401.
- Queues are scoped to API environment and submitting user, on the same browser
  profile/device. Logging out hides and clears the panel immediately, not the queue.
- A closed browser does not keep sending. Reopening resumes eligible entries after
  stale leases expire. OS suspension, power loss, cleared browser data, private browsing,
  eviction, or hardware failure are not eliminated by IndexedDB. Do not clear site data
  while submissions are unconfirmed. This is not a server-backed offline queue.
- Maximum 100 unconfirmed entries per account/environment (enqueue admission guard).
  Confirmed history is pruned to the newest 50 and 24 hours on that account's next tick.
  Unconfirmed entries are never automatically pruned.
- Review entries are immutable/read-only. This batch intentionally does not provide
  “edit/recreate/discard” for an ambiguous submission; that needs a server-side fence
  to prove an earlier in-flight request cannot still commit.
- Existing branch health and menu validation remain authoritative. Offline operation
  does not override a closed/offline branch or unavailable items.

## Source map

- `staging-v10.73-v5.62/web/editable-source/durable_outbox.js`: IndexedDB adapter,
  immutable envelopes, leases, retry/reconciliation, bounded confirmed retention.
- `order_submission_ui.js` / `.css` in the same directory: bilingual status panel,
  local-copy display, same-identity retry, actual 15-second HTTP transport.
- `app.js`: create/edit handoff, whole-confirm double-click guard, stale per-order
  response protection. A single order response no longer advances the collection cursor.
- `backend-supabase/functions/city-center-order-api/index.ts`: authenticated POST
  `submission` with `{kind: "create" | "edit", requestId}`; immutable event/change
  ownership lookup; replay of committed create despite later device-health changes;
  transient create/edit/auth error classification. Existing write RPCs are unchanged.

No new secrets or environment variables. `submission` is a read-only operation but
uses POST, consistent with this API. It requires the existing custom user session.
The function's existing `verify_jwt=false` setting must remain, because those sessions
are validated against `cc_sessions`/`cc_users`, not Supabase Auth JWTs.

## Verification commands and results (2026-09-05)

From the repository root, using Node 24 or newer:

```sh
node staging-v10.73-v5.62/web/editable-source/VERIFY_STAGING_LOCAL.js
node --test --test-isolation=none tests/call-center-submissions/*.test.cjs
```

- Existing 15 safe local verification scripts: PASS individually.
- New v10.81 gate: PASS, running 34 behavioral tests from the actual caller, actual
  Edge Function handler (synthetic REST boundary), and queue engine.
- Included cases: commit-response loss, timeout-before-commit, immutable timestamps,
  double press, second order during first-order delay, conflicting versions, auth outage,
  expired sessions, submitter isolation, malformed identities, crash lease recovery,
  storage transaction failure, cache failure, retention, and a 100-order/two-worker burst.
- Browser suite: 7 checks PASS, real Edge/Chromium 152.0.4191.53 with Playwright 1.62.1, synthetic
  localhost server only. Checks real IndexedDB transaction abort, two-tab leases,
  reload recovery, lost response, unblocked second order, Arabic/English panel,
  quantities, escaping, credential non-persistence, logout privacy, and full index boot.
- GitHub Actions adds a read-only Node 24 offline gate on PRs into Staging and relevant
  Staging pushes. It does not deploy anything or carry cloud credentials.

For the browser suite, install Playwright 1.62.1 in an external tools directory or
make it available via `NODE_PATH`, then install its Chromium browser. Alternatively
set `CC_TEST_BROWSER` to an existing Chromium/Edge executable:

```sh
node tests/call-center-submissions/browser.cjs
```

Optional `CC_TEST_SCREENSHOT` writes an Arabic panel screenshot to that path.
These tests are not a hosted throughput benchmark or a physical Sunmi/printing test.

## Staging release ordering and rollback

Base fetched before editing:

- main: `dcdaeceaa6f815416af7aaf2897b033a894569bb`
- staging: `10e42609594067854bdb1989649ca17761fe8eb0`
- Their trees were identical; changes were made only on the unique feature branch
  `call-center-durable-submissions-20260905-a91d6c`.

Read-only Staging verification confirmed the pre-change order API v1 source matches
the base source (normalized line endings), and all required identity/ownership columns
exist. Project: `crtaidddnnybksaupidx`.

1. Commit and review the feature PR into Staging. Never target main.
2. Deploy ONLY `city-center-order-api` from the reviewed commit to that Staging project.
   No migration and no other function deployment is needed.
3. Verify the deployed function source and custom auth behavior.
4. Merge the reviewed feature PR into Staging; let the existing Git-based Netlify
   workflow publish the Call Center Staging site `0cb73b3b-6426-4223-a8ec-66f6f6dd92b8`.
5. Verify the Staging page/version and exact changed runtime files against the commit.
   Do not claim full hosted order/branch end-to-end success from static/hash checks.

The new frontend fails closed if the resolver endpoint is missing; therefore do not
publish it before the backend. The new backend is compatible with the previous client.
Rollback should keep the updated resolver available. Do not clear IndexedDB or roll a
browser back to the old UI with unresolved submissions: they would become invisible.
First reconcile pending jobs or retain a queue-capable recovery UI. There is no schema
rollback in this batch. A Live release requires separate explicit authorization and
the environment-specific bundle; Staging URLs must never be deployed as Live.

## Audit findings still outside this batch

Physical print completion/receipt delivery guarantees; Customer Web submission identity;
late-commit incremental sync/reconciliation; history growth outside this queue; other API
authentication helpers; clean rebuild of the full migration chain; hosted stress tests;
device sleep/reconnect/physical printer tests; backup/restore verification. This first
batch is not a claim that the entire production-readiness audit is resolved.
