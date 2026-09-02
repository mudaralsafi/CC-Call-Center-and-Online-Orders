-- Exported from the LIVE Supabase migration history.
-- Version: 20260828230850
-- Name: order_sync_convergence_v10_64

-- City Center v10.64: authoritative revision convergence and safe transition retry support.
--
-- Older clients sometimes persisted `"revision": null`. PostgreSQL's `?` operator
-- only checks that a key exists, so the v1/v4 functions interpreted that JSON null
-- as a pending branch approval. These wrappers normalize malformed revision values
-- under the same row lock before delegating to the established atomic functions.

begin;

create or replace function public.cc_edit_order_atomic_v3(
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

  -- JSON null, arrays, strings, and other malformed legacy values are not revisions.
  if v_order ? 'revision' and pg_catalog.jsonb_typeof(v_order -> 'revision') <> 'object' then
    v_order := v_order - 'revision' - 'revisionAckAt';
    v_changed := true;
  end if;

  -- A durable branch acknowledgement wins over a stale pre-ack order snapshot.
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

create or replace function public.cc_transition_order_atomic_v5(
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
  v_now timestamptz := pg_catalog.clock_timestamp();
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
    v_orders := pg_catalog.jsonb_set(v_orders, array[v_idx::text], v_order, false);
    update public.cc_live_state
       set value = v_orders,
           updated_at = v_now,
           updated_by_user_id = p_actor_user_id,
           updated_by_label = p_actor,
           updated_by_role = p_actor_role
     where key = 'cc6_orders';
  end if;

  return public.cc_transition_order_atomic_v4(
    p_order_id,
    p_expected_status,
    p_expected_content_version,
    p_new_status,
    p_actor,
    p_actor_branch,
    p_cancel_reason,
    p_cancel_details,
    p_actor_user_id,
    p_actor_role
  );
end
$function$;

-- Repair existing malformed legacy revision values. This is a normalization,
-- not a business-state change: genuine revision objects remain untouched.
select pg_catalog.set_config('city_center.secure_order_write', '1', true);

with repaired as (
  select pg_catalog.jsonb_agg(
           case
             when elem ? 'revision' and pg_catalog.jsonb_typeof(elem -> 'revision') <> 'object'
               then elem - 'revision' - 'revisionAckAt'
             else elem
           end
           order by ord
         ) as value
    from public.cc_live_state s
    cross join lateral pg_catalog.jsonb_array_elements(coalesce(s.value, '[]'::jsonb)) with ordinality t(elem, ord)
   where s.key = 'cc6_orders'
)
update public.cc_live_state s
   set value = repaired.value,
       updated_at = pg_catalog.clock_timestamp(),
       updated_by_label = 'System v10.64 revision normalization',
       updated_by_role = 'System'
  from repaired
 where s.key = 'cc6_orders'
   and repaired.value is distinct from s.value;

revoke all on function public.cc_edit_order_atomic_v3(text,text,integer,text,jsonb,jsonb,text,uuid,text) from public, anon, authenticated;
revoke all on function public.cc_transition_order_atomic_v5(text,text,integer,text,text,text,text,text,uuid,text) from public, anon, authenticated;
grant execute on function public.cc_edit_order_atomic_v3(text,text,integer,text,jsonb,jsonb,text,uuid,text) to service_role;
grant execute on function public.cc_transition_order_atomic_v5(text,text,integer,text,text,text,text,text,uuid,text) to service_role;

commit;



