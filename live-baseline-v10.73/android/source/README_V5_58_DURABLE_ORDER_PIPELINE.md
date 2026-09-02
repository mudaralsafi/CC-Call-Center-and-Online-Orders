# City Center Branch v5.58 — Durable Printing

The foreground receiver now claims persisted receipt jobs from the order API and prints the snapshot saved at acceptance or acknowledgement time.

- Printing continues while the screen is off.
- Failed jobs return to the server queue with backoff.
- A local encrypted completed-job ledger prevents a server retry from printing the same job twice.
- Automatic printing is no longer coupled to an Activity button callback.
- Manual printing remains available and shares a process-wide physical-printer lock with the queue worker.

Build version: `5.58-durable-order-pipeline` (`versionCode 93`).
