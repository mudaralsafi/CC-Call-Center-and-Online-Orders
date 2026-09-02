-- Allocate new order identifiers inside the same idempotent transaction that
-- creates the normalized order. Browser drafts intentionally do not invent an
-- order ID, so the server owns both numbering and duplicate-submit safety.

create or replace function public.cc_create_order_v1(
  p_client_request_id text,
  p_order jsonb,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_existing public.cc_orders%rowtype;
  v_order_id text;
  v_order_no text;
  v_status text;
  v_version integer;
  v_snapshot jsonb;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if coalesce(p_actor_role, '') not in ('Call Center Agent','Admin') then
    raise exception 'Call Center permission required';
  end if;
  if coalesce(pg_catalog.btrim(p_client_request_id), '') = '' then
    raise exception 'client request id is required';
  end if;
  if pg_catalog.jsonb_typeof(p_order) <> 'object' then
    raise exception 'invalid order';
  end if;

  select * into v_existing
  from public.cc_orders
  where create_idempotency_key = p_client_request_id;
  if found then
    return pg_catalog.jsonb_build_object(
      'changed', false,
      'order', public.cc_order_projection_one_v1(v_existing.order_id),
      'updatedAt', v_existing.updated_at
    );
  end if;

  v_order_id := nullif(pg_catalog.btrim(coalesce(p_order ->> 'id', '')), '');
  if v_order_id is null then
    v_order_id := public.cc_next_counter('order_no')::text;
  end if;
  v_order_no := coalesce(
    nullif(pg_catalog.btrim(coalesce(p_order ->> 'orderNo', '')), ''),
    v_order_id
  );
  v_status := pg_catalog.lower(coalesce(p_order ->> 'status', 'waiting'));
  if v_status <> 'waiting' then raise exception 'new order must be waiting'; end if;
  v_version := greatest(1, coalesce(nullif(p_order ->> 'contentVersion', '')::integer, 1));
  v_snapshot := public.cc_normalize_order_snapshot_v1(
    p_order || pg_catalog.jsonb_build_object('id', v_order_id, 'orderNo', v_order_no),
    v_status,
    v_version
  );

  insert into public.cc_orders(
    order_id, create_idempotency_key, order_no, branch, status,
    content_version, snapshot, created_at, updated_at,
    updated_by_user_id, updated_by_label, updated_by_role
  ) values (
    v_order_id, p_client_request_id, v_order_no,
    coalesce(p_order ->> 'branch', ''), v_status,
    v_version, v_snapshot, v_now, v_now,
    p_actor_user_id, p_actor, p_actor_role
  );

  insert into public.cc_order_events(
    event_key, order_id, event_type, actor_user_id, actor_label, actor_role, payload, created_at
  ) values (
    'create:' || p_client_request_id, v_order_id, 'order_created',
    p_actor_user_id, p_actor, p_actor_role,
    pg_catalog.jsonb_build_object('contentVersion', v_version, 'status', v_status),
    v_now
  );

  return pg_catalog.jsonb_build_object(
    'changed', true,
    'order', public.cc_order_projection_one_v1(v_order_id),
    'updatedAt', v_now
  );
exception
  when unique_violation then
    select * into v_existing
    from public.cc_orders
    where create_idempotency_key = p_client_request_id;
    if found then
      return pg_catalog.jsonb_build_object(
        'changed', false,
        'order', public.cc_order_projection_one_v1(v_existing.order_id),
        'updatedAt', v_existing.updated_at
      );
    end if;
    raise;
end
$function$;

revoke all on function public.cc_create_order_v1(text,jsonb,text,uuid,text)
  from public, anon, authenticated;
grant execute on function public.cc_create_order_v1(text,jsonb,text,uuid,text)
  to service_role;
