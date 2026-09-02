# City Center v10.66 — Durable Order Pipeline

Orders are now stored and locked independently in `cc_orders`. Agent changes are append-only records in `cc_order_changes`, and every branch action is applied with an exact content-version check inside one database transaction.

Key guarantees:

- One busy order cannot block an unrelated order.
- Duplicate submissions reuse the same idempotency key.
- A branch approval/acknowledgement atomically applies the exact proposed snapshot.
- The branch UI and agent UI receive the same normalized order projection.
- Accepted orders and acknowledged changes create durable `cc_print_jobs` containing the exact receipt snapshot.
- Legacy `cc6_orders` remains a read-only compatibility projection; operational writes use the order API.

The staged migration backfills every legacy order and includes `cc_order_pipeline_check_v1()` for deployment verification.
