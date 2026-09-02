-- City Center: prevent a second agent change while a branch event is pending.
-- Durable acknowledgements are reconciled under the same row lock before the
-- decision, so an acknowledged note never leaves the order permanently locked.

begin;

create or replace function public.cc_edit_order_atomic_v4(
  p_order_id text,
  p_expected_status text,
  p_expected_content_version integer,
  p_change_mode text,
  p_snapshot jsonb,
  p_revision jsonb,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_orders jsonb;
  v_order jsonb;
  v_idx integer;
  v_event_id text;
  v_ack_at timestamptz;
  v_revision jsonb;
  v_snapshot jsonb;
  v_key text;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_changed boolean := false;
begin
  perform pg_catalog.set_config('statement_timeout', '5s', true);
  perform pg_catalog.set_config('city_center.secure_order_write', '1', true);

  select value into v_orders
    from public.cc_live_state
   where key = 'cc6_orders'
   for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from pg_catalog.jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id
   limit 1;
  if v_order is null then raise exception 'order not found'; end if;

  if v_order ? 'revision' and pg_catalog.jsonb_typeof(v_order -> 'revision') <> 'object' then
    v_order := v_order - 'revision' - 'revisionAckAt';
    v_changed := true;
  end if;

  if pg_catalog.jsonb_typeof(v_order -> 'revision') = 'object'
     and coalesce((v_order ->> 'revisionAck')::boolean, false) = false then
    v_event_id := coalesce(v_order #>> '{revision,eventId}', v_order #>> '{revision,id}', v_order #>> '{revision,at}', '');
    if v_event_id <> '' then
      select acknowledged_at into v_ack_at
        from public.cc_order_event_acks
       where event_id = v_event_id
         and order_id = p_order_id
         and branch = coalesce(v_order ->> 'branch', '')
         and event_kind = 'revision'
      order by acknowledged_at desc
      limit 1;
      if v_ack_at is not null then
        -- The durable acknowledgement is authoritative. If an older client
        -- restored the pre-ack order JSON, restore the approved snapshot as
        -- well as the acknowledgement flag so the next edit starts from the
        -- branch-approved contents.
        v_revision := coalesce(v_order -> 'revision', '{}'::jsonb);
        v_snapshot := v_revision -> 'snapshot';
        if pg_catalog.jsonb_typeof(v_snapshot) = 'object' then
          foreach v_key in array array[
            'address','items','generalNotes','zoneId','primaryBranch','autoBranch','branch',
            'deviceHealthAware','rerouteReason','overrideReason','branchOverride','deliveryFee',
            'subtotal','discount','discountType','manualDiscountPct','finalTotal','payment',
            'cashChange','deliveryWhen','scheduledAt','etaBase','branchDelayMinutes','eta'
          ] loop
            if v_snapshot ? v_key then
              v_order := pg_catalog.jsonb_set(v_order, array[v_key], v_snapshot -> v_key, true);
            else
              v_order := v_order - v_key;
            end if;
          end loop;
          v_revision := v_revision || pg_catalog.jsonb_build_object(
            'materializedAt', v_ack_at,
            'materializedBy', 'durable acknowledgement recovery'
          );
          v_order := pg_catalog.jsonb_set(v_order, '{revision}', v_revision, true);
        end if;
        v_order := pg_catalog.jsonb_set(v_order, '{revisionAck}', 'true'::jsonb, true);
        v_order := pg_catalog.jsonb_set(v_order, '{revisionAckAt}', pg_catalog.to_jsonb(v_ack_at), true);
        v_changed := true;
      end if;
    end if;
  end if;

  if pg_catalog.jsonb_typeof(v_order -> 'noteNotice') = 'object' then
    v_event_id := coalesce(v_order #>> '{noteNotice,id}', v_order #>> '{noteNotice,eventId}', v_order #>> '{noteNotice,at}', '');
    if v_event_id <> '' and exists (
      select 1 from public.cc_order_event_acks
       where event_id = v_event_id
         and order_id = p_order_id
         and branch = coalesce(v_order ->> 'branch', '')
         and event_kind = 'note'
    ) then
      v_order := v_order - 'noteNotice';
      v_changed := true;
    end if;
  end if;

  if pg_catalog.jsonb_typeof(v_order -> 'noteNotice') = 'object' then
    raise exception 'a previous note is waiting for branch acknowledgement';
  end if;

  if v_changed then
    v_orders := pg_catalog.jsonb_set(v_orders, array[v_idx::text], v_order, false);
    update public.cc_live_state
       set value = v_orders,
           updated_at = v_now,
           updated_by_user_id = p_actor_user_id,
           updated_by_label = p_actor,
           updated_by_role = p_actor_role
     where key = 'cc6_orders';
  end if;

  return public.cc_edit_order_atomic_v1(
    p_order_id,
    p_expected_status,
    p_expected_content_version,
    p_change_mode,
    p_snapshot,
    p_revision,
    p_actor,
    p_actor_user_id,
    p_actor_role
  );
end
$function$;

revoke all on function public.cc_edit_order_atomic_v4(text,text,integer,text,jsonb,jsonb,text,uuid,text) from public, anon, authenticated;
grant execute on function public.cc_edit_order_atomic_v4(text,text,integer,text,jsonb,jsonb,text,uuid,text) to service_role;

commit;
