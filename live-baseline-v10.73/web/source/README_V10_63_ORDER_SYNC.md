# City Center LIVE v10.63 / Android v5.54

This candidate fixes the customer-profile card layout and the complete order-modification acknowledgement path.

- Server-approved revisions replace stale local pending state.
- An agent can start the next modification after branch approval without waiting for another order event.
- Waiting-order edit versus branch acceptance is resolved atomically; only one operation wins and the other refreshes.
- Status transitions carry the exact order content version.
- Android dispatch shows an actionable refresh/retry message on a genuine conflict.
- The Android dispatch action and status use `خرج للتوصيل`.
- Customer VIP, blacklist, last-order and spend cards respond to the profile card width without overlap or truncation.

This folder is a local release candidate. Deployment is intentionally separate.
