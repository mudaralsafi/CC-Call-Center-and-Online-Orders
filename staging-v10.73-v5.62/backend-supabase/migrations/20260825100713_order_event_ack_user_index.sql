-- Exported from the LIVE Supabase migration history.
-- Version: 20260825100713
-- Name: order_event_ack_user_index

begin;

-- Cover the acknowledgement actor foreign key so user maintenance does not need
-- a full acknowledgement-ledger scan.
create index if not exists cc_order_event_acks_acknowledged_by_user_idx
  on public.cc_order_event_acks(acknowledged_by_user_id)
  where acknowledged_by_user_id is not null;

commit;



