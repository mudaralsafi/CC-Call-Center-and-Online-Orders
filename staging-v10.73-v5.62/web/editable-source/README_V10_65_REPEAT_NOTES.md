# City Center LIVE v10.65 / Android v5.56

This release fixes the repeated accepted-order note workflow without changing
order approval rules.

- Notes-only requests preserve the server's authoritative operational fields.
- A second note can be sent after the previous note is acknowledged.
- Materialized revision snapshots remain audit history and no longer replace
  newer order or item notes.
- Automatic note-acknowledgement reprints use the newest current order content.
