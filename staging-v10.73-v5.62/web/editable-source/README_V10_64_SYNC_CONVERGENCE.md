# City Center LIVE v10.64 / Android v5.55

This release fixes the agent/branch order-state convergence path.

- JSON `revision: null` is normalized and never treated as a pending branch approval.
- Agent edits load the authoritative order before saving and preserve the draft on a genuine pending approval.
- Waiting-order edits automatically become accepted-order revisions if branch acceptance wins the race.
- Android status transitions automatically refresh and retry once after a safe content-version conflict.
- Android shows the actual new order status when another actor changed it instead of asking for a blind second press.
