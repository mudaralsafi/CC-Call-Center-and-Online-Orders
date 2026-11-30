begin;

alter table public.cc_orders add column delivery_estimate_started_at timestamptz;

do $migration$
declare
  definition text;
  snapshot_guard constant text := $anchor$  new.snapshot := new.snapshot - 'branchResponseTimedOutAt' - 'branchUnavailabilityReason';$anchor$;
  recover_order constant text := '      update public.cc_orders set branch_unavailability_reason = null, updated_at = action_time';
begin
  definition := pg_get_functiondef('private.cc_set_branch_response_deadline()'::regprocedure);
  if strpos(definition, snapshot_guard) = 0 then raise exception 'Unexpected order snapshot trigger'; end if;
  execute replace(definition, snapshot_guard, $change$  -- An arrival estimate can restart without changing the order or branch receipt time.
  if tg_op = 'UPDATE' then
    if new.branch is distinct from old.branch then new.delivery_estimate_started_at := null; end if;
  end if;
  new.snapshot := new.snapshot - 'deliveryEstimateStartedAt';
  if new.delivery_estimate_started_at is not null then
    new.snapshot := new.snapshot || jsonb_build_object('deliveryEstimateStartedAt', new.delivery_estimate_started_at);
  end if;
$change$ || snapshot_guard);

  definition := pg_get_functiondef('private.cc_reassign_unavailable_online_orders()'::regprocedure);
  if strpos(definition, recover_order) = 0 then raise exception 'Unexpected branch recovery query'; end if;
  execute replace(definition, recover_order, $change$      update public.cc_orders
      set branch_unavailability_reason = null, delivery_estimate_started_at = action_time,
          updated_at = action_time$change$);
end
$migration$;

commit;
