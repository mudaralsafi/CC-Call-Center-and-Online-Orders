# City Center LIVE v10.62 local candidate

This candidate contains the four approved fixes and has not been deployed.

## Included

- Waiting orders are included in `الطلبات النشطة`; `بانتظار قبول الفرع` remains the waiting-only subset.
- Customer last-order, VIP, and blacklist cards keep their Arabic labels, date, time, icons, and switches aligned without vertical word splitting.
- Accepted orders can be fully revised in the POS. Item, quantity, modifier, and price changes require branch approval; notes-only changes require acknowledgement.
- Approved revisions and acknowledged notes automatically reprint the receipt.
- Waiting-order edits are saved atomically. A simultaneous branch acceptance cannot overwrite or lose the agent's draft.

## Required backend release order

1. Apply `../supabase-v10.62-order-edit/migrations/20260827_atomic_order_edits.sql`.
2. Deploy `../supabase-v10.62-order-edit/functions/city-center-order-api/index.ts`.
3. Deploy this Netlify desktop candidate.
4. Test both concurrency outcomes with one waiting order before normal use.

The desktop must not be deployed without the matching database and order API changes because the new edit workflow depends on the atomic backend contract.
