# City Center LIVE v10.67 / Android v5.59

This candidate replaces cached-status lifecycle transitions with durable,
intent-based order actions.

## Guarantees

- Every action has a persistent command ID and is safe to replay after a lost response.
- Web and Android retain that same ID for timeouts, throttling, and server errors; they do not create a second action after an ambiguous response.
- The server locks and evaluates the current order row before applying an action.
- Agent cancellation remains valid across the `waiting` to `accepted` approval race.
- Accept, reject, dispatch, deliver, and failed-delivery actions require the exact content version reviewed by the branch.
- Version conflicts are never automatically retried against unseen order contents.
- Reused modification IDs must have the same semantic payload.
- Notes-only changes can modify only `generalNotes` and existing item `note` fields.
- Android orders are merged using each order's own `stateUpdatedAt`; activity on another order can no longer hide a confirmed status update.
- Legacy `/status` remains available during the seven-device rollout, with stale-version responses shaped to prevent the old Android client's blind retry.

## Rollout order

1. Apply `../../backend-supabase/migrations/20260831191312_durable_order_actions_v10_67.sql`.
2. Deploy `../supabase-v10.63-order-sync/functions/city-center-order-api/index.ts`.
3. Deploy this web build.
4. Install Android v5.59 on one Sunmi and run the operational smoke tests.
5. Install the same APK on the remaining six devices after the pilot passes.

Do not remove `/status` until all seven devices are confirmed on v5.59 or newer.
