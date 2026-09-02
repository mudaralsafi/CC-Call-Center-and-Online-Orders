-- Exported from the LIVE Supabase migration history.
-- Version: 20260825100632
-- Name: order_terminal_reliability

begin;

-- Preserve branch-scoped area assignments and overrides when the Busy/ETA controls change.
-- The previous implementation rebuilt the branch JSON from five known fields and silently
-- discarded every newer field. That is the direct cause of Area Management appearing blank.
create or replace function public.cc_update_branch_load_atomic_v2(
  p_branch text,
  p_manual_busy boolean default null,
  p_delay_minutes integer default null,
  p_auto_busy boolean default null,
  p_max_active integer default null,
  p_actor_user_id uuid default null,
  p_actor_label text default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $function$
declare
  v_state jsonb;
  v_branch jsonb;
  v_now timestamptz := clock_timestamp();
  v_manual_busy boolean;
  v_auto_busy boolean;
  v_max_active integer;
  v_delay_minutes integer;
  v_accepting_orders boolean;
begin
  perform set_config('statement_timeout', '5s', true);
  if coalesce(trim(p_branch), '') = '' then raise exception 'branch is required'; end if;
  if not private.cc_is_configured_branch(p_branch) then raise exception 'invalid branch'; end if;
  if p_delay_minutes is not null and (p_delay_minutes < 0 or p_delay_minutes > 180) then raise exception 'delay must be between 0 and 180 minutes'; end if;
  if p_max_active is not null and (p_max_active < 1 or p_max_active > 99) then raise exception 'max active must be between 1 and 99'; end if;

  select value into v_state from public.cc_live_state where key = 'cc6_branch_load' for update;
  if v_state is null or jsonb_typeof(v_state) <> 'object' then v_state := '{}'::jsonb; end if;
  v_branch := coalesce(v_state -> p_branch, '{}'::jsonb);
  if jsonb_typeof(v_branch) <> 'object' then v_branch := '{}'::jsonb; end if;

  v_manual_busy := coalesce(p_manual_busy, case when jsonb_typeof(v_branch -> 'manualBusy') = 'boolean' then (v_branch ->> 'manualBusy')::boolean else false end);
  v_auto_busy := coalesce(p_auto_busy, case when jsonb_typeof(v_branch -> 'autoBusy') = 'boolean' then (v_branch ->> 'autoBusy')::boolean else true end);
  v_max_active := coalesce(p_max_active, case when coalesce(v_branch ->> 'maxActive', '') ~ '^[0-9]+$' then (v_branch ->> 'maxActive')::integer else 8 end);
  v_delay_minutes := coalesce(p_delay_minutes, case when coalesce(v_branch ->> 'delayMinutes', '') ~ '^[0-9]+$' then (v_branch ->> 'delayMinutes')::integer else 0 end);
  v_accepting_orders := case when jsonb_typeof(v_branch -> 'acceptingOrders') = 'boolean' then (v_branch ->> 'acceptingOrders')::boolean else true end;

  -- JSONB concatenation overwrites only these operational keys and retains areaAssignments,
  -- areaOverrides, and any future branch fields.
  v_branch := v_branch || jsonb_build_object(
    'manualBusy', v_manual_busy,
    'autoBusy', v_auto_busy,
    'maxActive', greatest(1, least(99, v_max_active)),
    'delayMinutes', greatest(0, least(180, v_delay_minutes)),
    'acceptingOrders', v_accepting_orders
  );
  v_state := jsonb_set(v_state, array[p_branch], v_branch, true);

  update public.cc_live_state
     set value = v_state,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor_label,
         updated_by_role = p_actor_role
   where key = 'cc6_branch_load';
  if not found then
    insert into public.cc_live_state(key, value, updated_at, updated_by_user_id, updated_by_label, updated_by_role)
    values ('cc6_branch_load', v_state, v_now, p_actor_user_id, p_actor_label, p_actor_role);
  end if;

  return jsonb_build_object('branch', p_branch, 'settings', v_branch, 'state', v_state, 'updatedAt', v_now);
end
$function$;

create or replace function public.cc_set_availability_atomic_v1(
  p_branch text,
  p_sku text,
  p_available boolean,
  p_actor_user_id uuid default null,
  p_actor_label text default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $function$
declare
  v_state jsonb;
  v_branch jsonb;
  v_now timestamptz := clock_timestamp();
begin
  perform set_config('statement_timeout', '5s', true);
  if not private.cc_is_configured_branch(p_branch) then raise exception 'invalid branch'; end if;
  if coalesce(trim(p_sku), '') = '' then raise exception 'sku is required'; end if;
  if not exists (select 1 from public.cc_menu_items_core where sku = p_sku and is_active = true) then raise exception 'unknown or inactive sku'; end if;

  select value into v_state from public.cc_live_state where key = 'cc6_avail' for update;
  if v_state is null or jsonb_typeof(v_state) <> 'object' then v_state := '{}'::jsonb; end if;
  v_branch := coalesce(v_state -> p_branch, '{}'::jsonb);
  if jsonb_typeof(v_branch) <> 'object' then v_branch := '{}'::jsonb; end if;
  v_branch := jsonb_set(v_branch, array[p_sku], to_jsonb(p_available), true);
  v_state := jsonb_set(v_state, array[p_branch], v_branch, true);

  update public.cc_live_state
     set value = v_state,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor_label,
         updated_by_role = p_actor_role
   where key = 'cc6_avail';
  if not found then
    insert into public.cc_live_state(key, value, updated_at, updated_by_user_id, updated_by_label, updated_by_role)
    values ('cc6_avail', v_state, v_now, p_actor_user_id, p_actor_label, p_actor_role);
  end if;

  return jsonb_build_object('branch', p_branch, 'sku', p_sku, 'available', p_available, 'state', v_state, 'updatedAt', v_now);
end
$function$;

create or replace function public.cc_update_area_override_atomic_v1(
  p_branch text,
  p_area_key text,
  p_closed boolean,
  p_extra_minutes integer,
  p_actor_user_id uuid default null,
  p_actor_label text default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $function$
declare
  v_state jsonb;
  v_branch jsonb;
  v_assignments jsonb;
  v_overrides jsonb;
  v_override jsonb;
  v_now timestamptz := clock_timestamp();
begin
  perform set_config('statement_timeout', '5s', true);
  if not private.cc_is_configured_branch(p_branch) then raise exception 'invalid branch'; end if;
  if coalesce(trim(p_area_key), '') = '' then raise exception 'area key is required'; end if;
  if p_extra_minutes < 0 or p_extra_minutes > 180 then raise exception 'extra minutes must be between 0 and 180'; end if;

  select value into v_state from public.cc_live_state where key = 'cc6_branch_load' for update;
  if v_state is null or jsonb_typeof(v_state) <> 'object' then raise exception 'branch settings are unavailable'; end if;
  v_branch := coalesce(v_state -> p_branch, '{}'::jsonb);
  v_assignments := coalesce(v_branch -> 'areaAssignments', '[]'::jsonb);
  if jsonb_typeof(v_assignments) <> 'array' or not exists (
    select 1 from jsonb_array_elements(v_assignments) a
     where coalesce(a ->> 'key', a ->> 'id', '') = p_area_key
  ) then raise exception 'area is not assigned to this branch'; end if;

  v_overrides := coalesce(v_branch -> 'areaOverrides', '{}'::jsonb);
  if jsonb_typeof(v_overrides) <> 'object' then v_overrides := '{}'::jsonb; end if;
  v_override := jsonb_build_object(
    'closed', p_closed,
    'extraMinutes', p_extra_minutes,
    'updatedAt', v_now,
    'updatedBy', coalesce(p_actor_label, p_actor_role, 'Branch Manager')
  );
  v_overrides := jsonb_set(v_overrides, array[p_area_key], v_override, true);
  v_branch := jsonb_set(v_branch, '{areaOverrides}', v_overrides, true);
  v_state := jsonb_set(v_state, array[p_branch], v_branch, true);

  update public.cc_live_state
     set value = v_state,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor_label,
         updated_by_role = p_actor_role
   where key = 'cc6_branch_load';

  return jsonb_build_object('branch', p_branch, 'areaKey', p_area_key, 'override', v_override, 'state', v_state, 'updatedAt', v_now);
end
$function$;

create table if not exists public.cc_order_event_acks (
  event_id text not null,
  order_id text not null,
  branch text not null,
  event_kind text not null check (event_kind in ('revision', 'note', 'cancel')),
  acknowledged_at timestamptz not null default now(),
  acknowledged_by_user_id uuid null references public.cc_users(id) on delete set null,
  acknowledged_by_label text null,
  primary key (event_id, branch, event_kind)
);
alter table public.cc_order_event_acks enable row level security;
revoke all on public.cc_order_event_acks from anon, authenticated;
create index if not exists cc_order_event_acks_order_id_idx on public.cc_order_event_acks(order_id, acknowledged_at desc);

create or replace function public.cc_ack_order_event_atomic_v1(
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
set search_path = public, private, pg_catalog
as $function$
declare
  v_orders jsonb;
  v_order jsonb;
  v_idx integer;
  v_current_event_id text;
  v_now timestamptz := clock_timestamp();
  v_history jsonb;
  v_revision jsonb;
  v_snapshot jsonb;
  v_key text;
  v_changed boolean := true;
begin
  perform set_config('statement_timeout', '5s', true);
  perform set_config('city_center.secure_order_write', '1', true);
  if p_event_kind not in ('revision', 'note', 'cancel') then raise exception 'invalid event kind'; end if;
  if coalesce(trim(p_event_id), '') = '' then raise exception 'event id is required'; end if;

  select value into v_orders from public.cc_live_state where key = 'cc6_orders' for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id limit 1;
  if v_order is null then raise exception 'order not found'; end if;
  if coalesce(v_order ->> 'branch', '') <> coalesce(p_actor_branch, '') then raise exception 'order belongs to another branch'; end if;

  if p_event_kind = 'revision' then
    v_current_event_id := coalesce(v_order #>> '{revision,eventId}', v_order #>> '{revision,id}', v_order #>> '{revision,at}', '');
  elsif p_event_kind = 'note' then
    v_current_event_id := coalesce(v_order #>> '{noteNotice,id}', v_order #>> '{noteNotice,at}', '');
  else
    v_current_event_id := coalesce(v_order ->> 'cancelNoticeAt', '');
  end if;
  if v_current_event_id <> p_event_id then raise exception 'a newer order event is available'; end if;

  if exists (select 1 from public.cc_order_event_acks where event_id = p_event_id and branch = p_actor_branch and event_kind = p_event_kind) then
    return jsonb_build_object('changed', false, 'order', v_order, 'updatedAt', (select updated_at from public.cc_live_state where key = 'cc6_orders'));
  end if;

  v_history := case when jsonb_typeof(v_order -> 'statusHistory') = 'array' then v_order -> 'statusHistory' else '[]'::jsonb end;
  if p_event_kind = 'revision' then
    if jsonb_typeof(v_order -> 'revisionAck') = 'boolean'
       and (v_order ->> 'revisionAck')::boolean then
      v_changed := false;
    end if;
    v_revision := coalesce(v_order -> 'revision', '{}'::jsonb);
    v_snapshot := v_revision -> 'snapshot';
    v_order := jsonb_set(v_order, '{revisionAck}', 'true'::jsonb, true);
    v_order := jsonb_set(v_order, '{revisionAckAt}', to_jsonb(v_now), true);
    if jsonb_typeof(v_snapshot) = 'object' then
      foreach v_key in array array['address','items','generalNotes','zoneId','primaryBranch','autoBranch','branch','deviceHealthAware','rerouteReason','overrideReason','branchOverride','deliveryFee','subtotal','discount','discountType','manualDiscountPct','finalTotal','payment','cashChange','deliveryWhen','scheduledAt','etaBase','branchDelayMinutes','eta'] loop
        if v_snapshot ? v_key then v_order := jsonb_set(v_order, array[v_key], v_snapshot -> v_key, true);
        else v_order := v_order - v_key;
        end if;
      end loop;
      v_revision := v_revision || jsonb_build_object('materializedAt', v_now, 'materializedBy', coalesce(p_actor_label, p_actor_role, 'Branch Manager'));
      v_order := jsonb_set(v_order, '{revision}', v_revision, true);
    end if;
    if v_changed then v_history := v_history || jsonb_build_array(jsonb_build_object('status', 'revision approved by branch', 'at', v_now, 'by', coalesce(p_actor_label, p_actor_role, 'Branch Manager'), 'eventId', p_event_id)); end if;
  elsif p_event_kind = 'note' then
    v_history := v_history || jsonb_build_array(jsonb_build_object('status', 'note acknowledged:' || p_event_id, 'at', v_now, 'by', coalesce(p_actor_label, p_actor_role, 'Branch Manager'), 'eventId', p_event_id));
  else
    v_history := v_history || jsonb_build_array(jsonb_build_object('status', 'cancellation notification acknowledged', 'at', v_now, 'by', coalesce(p_actor_label, p_actor_role, 'Branch Manager'), 'eventId', p_event_id));
  end if;
  v_order := jsonb_set(v_order, '{statusHistory}', v_history, true);
  v_orders := jsonb_set(v_orders, array[v_idx::text], v_order, false);

  update public.cc_live_state
     set value = v_orders,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor_label,
         updated_by_role = p_actor_role
   where key = 'cc6_orders';
  insert into public.cc_order_event_acks(event_id, order_id, branch, event_kind, acknowledged_at, acknowledged_by_user_id, acknowledged_by_label)
  values (p_event_id, p_order_id, p_actor_branch, p_event_kind, v_now, p_actor_user_id, p_actor_label)
  on conflict (event_id, branch, event_kind) do nothing;

  return jsonb_build_object('changed', v_changed, 'order', v_order, 'updatedAt', v_now);
end
$function$;

revoke all on function public.cc_set_availability_atomic_v1(text, text, boolean, uuid, text, text) from public, anon, authenticated;
revoke all on function public.cc_update_area_override_atomic_v1(text, text, boolean, integer, uuid, text, text) from public, anon, authenticated;
revoke all on function public.cc_ack_order_event_atomic_v1(text, text, text, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.cc_set_availability_atomic_v1(text, text, boolean, uuid, text, text) to service_role;
grant execute on function public.cc_update_area_override_atomic_v1(text, text, boolean, integer, uuid, text, text) to service_role;
grant execute on function public.cc_ack_order_event_atomic_v1(text, text, text, text, uuid, text, text) to service_role;

-- Repair staging area assignments from the authoritative route state without replacing any
-- routes, promotions, customers, or orders. Existing per-area overrides remain intact.
do $repair$
declare
  v_load jsonb;
  v_routes jsonb;
  v_branches jsonb;
  v_branch text;
  v_settings jsonb;
  v_assignments jsonb;
  v_now timestamptz := clock_timestamp();
begin
  select value into v_load from public.cc_live_state where key = 'cc6_branch_load' for update;
  select value into v_routes from public.cc_live_state where key = 'cc6_area_routes';
  select value into v_branches from public.cc_live_state where key = 'cc6_branches';
  if jsonb_typeof(v_load) <> 'object' then v_load := '{}'::jsonb; end if;
  if jsonb_typeof(v_routes) <> 'array' then v_routes := '[]'::jsonb; end if;
  if jsonb_typeof(v_branches) <> 'array' then v_branches := '[]'::jsonb; end if;

  for v_branch in select value from jsonb_array_elements_text(v_branches) loop
    select coalesce(jsonb_agg(assignment order by assignment ->> 'area'), '[]'::jsonb)
      into v_assignments
      from (
        select jsonb_build_object(
          'key', coalesce(nullif(route ->> 'id', ''), nullif(route ->> 'area', ''), route ->> 'name'),
          'id', coalesce(nullif(route ->> 'id', ''), nullif(route ->> 'area', ''), route ->> 'name'),
          'area', coalesce(route ->> 'area', route ->> 'name', ''),
          'primaryBranch', coalesce(route ->> 'branch', ''),
          'role', case when route ->> 'branch' = v_branch then 'primary' else 'backup' end,
          'backupRank', case when route ->> 'branch' = v_branch then null else (
            select coalesce(nullif(b.elem ->> 'rank', '')::integer, b.ord::integer)
              from jsonb_array_elements(coalesce(route -> 'backups', '[]'::jsonb)) with ordinality b(elem, ord)
             where case when jsonb_typeof(b.elem) = 'string' then b.elem #>> '{}' else b.elem ->> 'branch' end = v_branch
             limit 1
          ) end,
          'fee', coalesce(route -> 'fee', '0'::jsonb),
          'eta', coalesce(route -> 'eta', '45'::jsonb)
        ) as assignment
        from jsonb_array_elements(v_routes) route
        where route ->> 'branch' = v_branch
           or exists (
             select 1 from jsonb_array_elements(coalesce(route -> 'backups', '[]'::jsonb)) b(elem)
              where case when jsonb_typeof(b.elem) = 'string' then b.elem #>> '{}' else b.elem ->> 'branch' end = v_branch
           )
      ) q;
    v_settings := coalesce(v_load -> v_branch, '{}'::jsonb);
    if jsonb_typeof(v_settings) <> 'object' then v_settings := '{}'::jsonb; end if;
    v_settings := jsonb_set(v_settings, '{areaAssignments}', v_assignments, true);
    v_load := jsonb_set(v_load, array[v_branch], v_settings, true);
  end loop;

  update public.cc_live_state
     set value = v_load, updated_at = v_now, updated_by_label = 'Reliability migration', updated_by_role = 'System'
   where key = 'cc6_branch_load' and value is distinct from v_load;
end
$repair$;

commit;



