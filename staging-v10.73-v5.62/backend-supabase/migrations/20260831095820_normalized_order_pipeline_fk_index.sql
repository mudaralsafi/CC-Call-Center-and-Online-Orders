-- Cover the nullable change-history foreign key reported by the database advisor.
create index if not exists cc_order_events_change_idx
  on public.cc_order_events(change_id)
  where change_id is not null;
