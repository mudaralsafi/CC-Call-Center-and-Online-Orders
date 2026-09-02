-- Exported from the LIVE Supabase migration history.
-- Version: 20260828194036
-- Name: order_sync_and_dispatch_v10_63

-- City Center v10.63: acknowledgement convergence and race-safe dispatch.
--
-- These functions remain service-role-only. The Edge Function authenticates the
-- City Center session and supplies the actor identity/branch.
create or replace function public.cc_edit_order_atomic_v2(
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
  v_healed boolean := false;
begin
  perform pg_catalog.set_config('statement_timeout', '5s', true);
  perform pg_catalog.set_config('city_center.secure_order_write', '1', true);

  -- Repair an acknowledged event if an older client cached and later restored
  -- the pre-ack JSON. The durable acknowledgement table is authoritative.
  select value into v_orders
    from public.cc_live_state
   where key = 'cc6_orders'
   for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from pg_catalog.jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id
   limit 1;
  if v_order is null then raise exception 'order not found'; end if;

  if v_order ? 'revision' and coalesce((v_order ->> 'revisionAck')::boolean, false) = false then
    v_event_id := coalesce(v_order #>> '{revision,eventId}', v_order #>> '{revision,id}', v_order #>> '{revision,at}', '');
    select acknowledged_at into v_ack_at
      from public.cc_order_event_acks
     where event_id = v_event_id
       and order_id = p_order_id
       and branch = coalesce(v_order ->> 'branch', '')
       and event_kind = 'revision'
     limit 1;
    if v_ack_at is not null then
      v_order := pg_catalog.jsonb_set(v_order, '{revisionAck}', 'true'::jsonb, true);
      v_order := pg_catalog.jsonb_set(v_order, '{revisionAckAt}', to_jsonb(v_ack_at), true);
      v_healed := true;
    end if;
  end if;

  if v_order ? 'noteNotice' then
    v_event_id := coalesce(v_order #>> '{noteNotice,id}', v_order #>> '{noteNotice,eventId}', v_order #>> '{noteNotice,at}', '');
    if exists (
      select 1 from public.cc_order_event_acks
       where event_id = v_event_id
         and order_id = p_order_id
         and branch = coalesce(v_order ->> 'branch', '')
         and event_kind = 'note'
    ) then
      v_order := v_order - 'noteNotice';
      v_healed := true;
    end if;
  end if;

  if v_healed then
    v_orders := pg_catalog.jsonb_set(v_orders, array[v_idx::text], v_order, false);
    update public.cc_live_state
       set value = v_orders,
           updated_at = pg_catalog.clock_timestamp(),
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

create or replace function public.cc_ack_order_event_atomic_v2(
  p_order_id text,
  p_event_kind text,
  p_event_id text,
  p_actor_branch text,
  p_actor_user_id uuid default null,
  p_actor_label text default null,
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
  v_current_event_id text;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_history jsonb;
  v_revision jsonb;
  v_snapshot jsonb;
  v_key text;
  v_already_acknowledged boolean := false;
  v_changed boolean := true;
begin
  perform pg_catalog.set_config('statement_timeout', '5s', true);
  perform pg_catalog.set_config('city_center.secure_order_write', '1', true);
  if coalesce(p_actor_role, '') not in ('Branch Manager', 'Admin') then
    raise exception 'branch permission required';
  end if;
  if p_event_kind not in ('revision', 'note', 'cancel') then raise exception 'invalid event kind'; end if;
  if coalesce(pg_catalog.btrim(p_event_id), '') = '' then raise exception 'event id is required'; end if;

  select value into v_orders
    from public.cc_live_state
   where key = 'cc6_orders'
   for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from pg_catalog.jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id
   limit 1;
  if v_order is null then raise exception 'order not found'; end if;
  if coalesce(v_order ->> 'branch', '') <> coalesce(p_actor_branch, '') then raise exception 'order belongs to another branch'; end if;

  select exists (
    select 1 from public.cc_order_event_acks
     where event_id = p_event_id and order_id = p_order_id
       and branch = p_actor_branch and event_kind = p_event_kind
  ) into v_already_acknowledged;

  if p_event_kind = 'revision' then
    v_current_event_id := coalesce(v_order #>> '{revision,eventId}', v_order #>> '{revision,id}', v_order #>> '{revision,at}', '');
  elsif p_event_kind = 'note' then
    v_current_event_id := coalesce(v_order #>> '{noteNotice,id}', v_order #>> '{noteNotice,eventId}', v_order #>> '{noteNotice,at}', '');
  else
    v_current_event_id := coalesce(v_order ->> 'cancelNoticeAt', '');
  end if;

  if v_current_event_id <> p_event_id then
    if v_already_acknowledged then
      return pg_catalog.jsonb_build_object(
        'changed', false,
        'order', v_order,
        'updatedAt', (select updated_at from public.cc_live_state where key = 'cc6_orders')
      );
    end if;
    raise exception 'a newer order event is available';
  end if;

  v_history := case when pg_catalog.jsonb_typeof(v_order -> 'statusHistory') = 'array'
    then v_order -> 'statusHistory' else '[]'::jsonb end;

  if p_event_kind = 'revision' then
    v_changed := not v_already_acknowledged or coalesce((v_order ->> 'revisionAck')::boolean, false) = false;
    v_revision := coalesce(v_order -> 'revision', '{}'::jsonb);
    v_snapshot := v_revision -> 'snapshot';
    v_order := pg_catalog.jsonb_set(v_order, '{revisionAck}', 'true'::jsonb, true);
    v_order := pg_catalog.jsonb_set(v_order, '{revisionAckAt}', to_jsonb(v_now), true);
    if pg_catalog.jsonb_typeof(v_snapshot) = 'object' then
      foreach v_key in array array[
        'address','items','generalNotes','zoneId','primaryBranch','autoBranch','branch',
        'deviceHealthAware','rerouteReason','overrideReason','branchOverride','deliveryFee',
        'subtotal','discount','discountType','manualDiscountPct','finalTotal','payment',
        'cashChange','deliveryWhen','scheduledAt','etaBase','branchDelayMinutes','eta'
      ] loop
        if v_snapshot ? v_key then v_order := pg_catalog.jsonb_set(v_order, array[v_key], v_snapshot -> v_key, true);
        else v_order := v_order - v_key;
        end if;
      end loop;
      v_revision := v_revision || pg_catalog.jsonb_build_object(
        'materializedAt', v_now,
        'materializedBy', coalesce(p_actor_label, p_actor_role, 'Branch Manager')
      );
      v_order := pg_catalog.jsonb_set(v_order, '{revision}', v_revision, true);
    end if;
    if not v_already_acknowledged then
      v_history := v_history || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
        'status', 'revision approved by branch', 'at', v_now,
        'by', coalesce(p_actor_label, p_actor_role, 'Branch Manager'), 'eventId', p_event_id
      ));
    end if;
  elsif p_event_kind = 'note' then
    v_changed := not v_already_acknowledged or v_order ? 'noteNotice';
    v_order := v_order - 'noteNotice';
    if not v_already_acknowledged then
      v_history := v_history || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
        'status', 'note acknowledged:' || p_event_id, 'at', v_now,
        'by', coalesce(p_actor_label, p_actor_role, 'Branch Manager'), 'eventId', p_event_id
      ));
    end if;
  else
    v_changed := not v_already_acknowledged;
    if not v_already_acknowledged then
      v_history := v_history || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
        'status', 'cancellation notification acknowledged', 'at', v_now,
        'by', coalesce(p_actor_label, p_actor_role, 'Branch Manager'), 'eventId', p_event_id
      ));
    end if;
  end if;

  if not v_changed then
    return pg_catalog.jsonb_build_object(
      'changed', false,
      'order', v_order,
      'updatedAt', (select updated_at from public.cc_live_state where key = 'cc6_orders')
    );
  end if;

  v_order := pg_catalog.jsonb_set(v_order, '{statusHistory}', v_history, true);
  v_orders := pg_catalog.jsonb_set(v_orders, array[v_idx::text], v_order, false);
  update public.cc_live_state
     set value = v_orders,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor_label,
         updated_by_role = p_actor_role
   where key = 'cc6_orders';
  insert into public.cc_order_event_acks(
    event_id, order_id, branch, event_kind, acknowledged_at,
    acknowledged_by_user_id, acknowledged_by_label
  ) values (
    p_event_id, p_order_id, p_actor_branch, p_event_kind, v_now,
    p_actor_user_id, p_actor_label
  ) on conflict (event_id, branch, event_kind) do nothing;

  return pg_catalog.jsonb_build_object('changed', true, 'order', v_order, 'updatedAt', v_now);
end
$function$;

create or replace function public.cc_transition_order_atomic_v4(
  p_order_id text,
  p_expected_status text,
  p_expected_content_version integer,
  p_new_status text,
  p_actor text,
  p_actor_branch text default null,
  p_cancel_reason text default null,
  p_cancel_details text default null,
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
  v_current text;
  v_role text := coalesce(p_actor_role, '');
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_history jsonb;
  v_reason text := pg_catalog.left(pg_catalog.btrim(coalesce(p_cancel_reason, '')), 200);
  v_details text := pg_catalog.left(pg_catalog.btrim(coalesce(p_cancel_details, '')), 500);
  v_revision jsonb;
  v_content_version integer;
begin
  perform pg_catalog.set_config('statement_timeout', '5s', true);
  perform pg_catalog.set_config('city_center.secure_order_write', '1', true);
  p_new_status := pg_catalog.lower(pg_catalog.btrim(coalesce(p_new_status, '')));
  if p_new_status not in ('accepted','dispatched','delivered','failed','cancelled') then raise exception 'invalid target status'; end if;
  if v_role not in ('Branch Manager','Call Center Agent','Admin') then raise exception 'role is not allowed to update orders'; end if;

  select value into v_orders from public.cc_live_state where key = 'cc6_orders' for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from pg_catalog.jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id limit 1;
  if v_order is null then raise exception 'order not found'; end if;
  if p_actor_branch is not null and coalesce(v_order ->> 'branch', '') <> p_actor_branch then raise exception 'order belongs to another branch'; end if;

  v_current := pg_catalog.lower(coalesce(v_order ->> 'status', 'waiting'));
  v_content_version := greatest(1, coalesce(nullif(v_order ->> 'contentVersion', '')::integer, 1));
  if v_current = p_new_status then
    return pg_catalog.jsonb_build_object(
      'changed', false, 'order', v_order,
      'updatedAt', (select updated_at from public.cc_live_state where key = 'cc6_orders')
    );
  end if;
  if coalesce(p_expected_status, '') <> '' and v_current <> pg_catalog.lower(p_expected_status) then
    raise exception 'status conflict: expected %, current %', p_expected_status, v_current;
  end if;
  if v_content_version <> greatest(1, coalesce(p_expected_content_version, 1)) then
    raise exception 'order contents changed: refresh and retry the action';
  end if;
  if v_current = 'accepted' and p_new_status = 'dispatched' then
    if (v_order ? 'revision' and coalesce((v_order ->> 'revisionAck')::boolean, false) = false)
       or v_order ? 'noteNotice' then
      raise exception 'acknowledge the pending order change before dispatch';
    end if;
  end if;

  if v_role = 'Branch Manager' then
    if not (
      (v_current='waiting' and p_new_status in ('accepted','cancelled')) or
      (v_current='accepted' and p_new_status='dispatched') or
      (v_current='dispatched' and p_new_status in ('delivered','failed'))
    ) then raise exception 'branch is not allowed to perform this transition'; end if;
  elsif v_role = 'Call Center Agent' then
    if p_new_status <> 'cancelled' or v_current not in ('waiting','accepted') then
      raise exception 'call center may only cancel waiting or accepted orders';
    end if;
  else
    if not (
      (v_current='waiting' and p_new_status in ('accepted','cancelled')) or
      (v_current='accepted' and p_new_status in ('dispatched','cancelled')) or
      (v_current='dispatched' and p_new_status in ('delivered','failed','cancelled')) or
      (v_current in ('failed','delivered') and p_new_status='cancelled')
    ) then raise exception 'invalid admin status transition: % -> %', v_current, p_new_status; end if;
  end if;
  if p_new_status='cancelled' and v_reason='' then raise exception 'cancellation reason is required'; end if;
  if p_new_status='failed' and (v_reason='' or v_details='') then raise exception 'failed delivery reason and details are required'; end if;

  v_history := case when pg_catalog.jsonb_typeof(v_order -> 'statusHistory')='array'
    then v_order -> 'statusHistory' else '[]'::jsonb end;
  v_history := v_history || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'status', case
      when p_new_status='cancelled' then 'cancelled: '||v_reason
      when p_new_status='failed' then 'failed delivery: '||v_reason
      else p_new_status end,
    'at', v_now, 'by', p_actor, 'contentVersion', v_content_version
  ));
  v_order := pg_catalog.jsonb_set(v_order, '{status}', to_jsonb(p_new_status), true);
  v_order := pg_catalog.jsonb_set(v_order, '{statusHistory}', v_history, true);

  if p_new_status='accepted' then
    v_order := pg_catalog.jsonb_set(v_order, '{acceptedAt}', to_jsonb(v_now), true);
  elsif p_new_status='dispatched' then
    v_order := pg_catalog.jsonb_set(v_order, '{dispatchedAt}', to_jsonb(v_now), true);
  elsif p_new_status='delivered' then
    v_order := pg_catalog.jsonb_set(v_order, '{deliveredAt}', to_jsonb(v_now), true);
  elsif p_new_status='failed' then
    v_order := pg_catalog.jsonb_set(pg_catalog.jsonb_set(pg_catalog.jsonb_set(pg_catalog.jsonb_set(
      v_order, '{failedAt}', to_jsonb(v_now), true),
      '{failedReason}', to_jsonb(v_reason), true),
      '{failedDetails}', to_jsonb(v_details), true),
      '{deliveryIssue}', to_jsonb(v_reason||': '||v_details), true);
  else
    v_order := pg_catalog.jsonb_set(pg_catalog.jsonb_set(pg_catalog.jsonb_set(pg_catalog.jsonb_set(
      v_order, '{cancelledAt}', to_jsonb(v_now), true),
      '{cancelNoticeAt}', to_jsonb(v_now), true),
      '{cancelReason}', to_jsonb(v_reason), true),
      '{cancelDetails}', to_jsonb(v_details), true) - 'noteNotice';
    if v_order ? 'revision' then
      v_revision := coalesce(v_order -> 'revision', '{}'::jsonb) || pg_catalog.jsonb_build_object(
        'closedAt', v_now, 'closedReason', 'order cancelled'
      );
      v_order := pg_catalog.jsonb_set(pg_catalog.jsonb_set(pg_catalog.jsonb_set(
        v_order, '{revision}', v_revision, true),
        '{revisionAck}', 'true'::jsonb, true),
        '{revisionAckAt}', to_jsonb(v_now), true);
    end if;
  end if;

  v_orders := pg_catalog.jsonb_set(v_orders, array[v_idx::text], v_order, false);
  update public.cc_live_state
     set value = v_orders,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor,
         updated_by_role = p_actor_role
   where key = 'cc6_orders';
  return pg_catalog.jsonb_build_object('changed', true, 'order', v_order, 'updatedAt', v_now);
end
$function$;

revoke all on function public.cc_edit_order_atomic_v2(text,text,integer,text,jsonb,jsonb,text,uuid,text) from public, anon, authenticated;
revoke all on function public.cc_ack_order_event_atomic_v2(text,text,text,text,uuid,text,text) from public, anon, authenticated;
revoke all on function public.cc_transition_order_atomic_v4(text,text,integer,text,text,text,text,text,uuid,text) from public, anon, authenticated;
grant execute on function public.cc_edit_order_atomic_v2(text,text,integer,text,jsonb,jsonb,text,uuid,text) to service_role;
grant execute on function public.cc_ack_order_event_atomic_v2(text,text,text,text,uuid,text,text) to service_role;
grant execute on function public.cc_transition_order_atomic_v4(text,text,integer,text,text,text,text,text,uuid,text) to service_role;

