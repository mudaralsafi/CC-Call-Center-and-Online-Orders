-- Make creation timestamps server-owned and reject idempotency-key collisions.

begin;

alter table public.cc_orders
  add column if not exists create_request_fingerprint text;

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
  v_snapshot jsonb;
  v_fingerprint text;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if coalesce(p_actor_role, '') not in ('Call Center Agent','Admin') then
    raise exception 'Call Center permission required';
  end if;
  if coalesce(pg_catalog.btrim(p_client_request_id), '') = '' then
    raise exception 'client request id is required';
  end if;

  v_fingerprint := pg_catalog.md5(pg_catalog.jsonb_build_object(
    'order', p_order,
    'actor', coalesce(p_actor, ''),
    'actorUserId', p_actor_user_id,
    'actorRole', coalesce(p_actor_role, '')
  )::text);

  select * into v_existing
  from public.cc_orders
  where create_idempotency_key = p_client_request_id;
  if found then
    if v_existing.create_request_fingerprint is not null
       and v_existing.create_request_fingerprint <> v_fingerprint then
      raise exception 'client request id was already used for a different order';
    end if;
    return pg_catalog.jsonb_build_object(
      'changed', false,
      'order', public.cc_order_projection_one_v1(v_existing.order_id),
      'updatedAt', v_existing.updated_at
    );
  end if;

  v_snapshot := public.cc_canonicalize_order_snapshot_v1(p_order, null, 'create');
  v_order_id := public.cc_next_counter('order_no')::text;
  if coalesce(v_order_id, '') = '' then raise exception 'order counter is not configured'; end if;
  v_snapshot := public.cc_normalize_order_snapshot_v1(
    v_snapshot || pg_catalog.jsonb_build_object(
      'id', v_order_id,
      'orderNo', v_order_id,
      'clientRequestId', p_client_request_id,
      'createdAt', v_now,
      'statusHistory', pg_catalog.jsonb_build_array(
        pg_catalog.jsonb_build_object('status', 'waiting', 'at', v_now, 'by', p_actor)
      )
    ),
    'waiting',
    1
  );

  insert into public.cc_orders(
    order_id, create_idempotency_key, order_no, branch, status,
    content_version, snapshot, created_at, updated_at, create_request_fingerprint,
    updated_by_user_id, updated_by_label, updated_by_role
  ) values (
    v_order_id, p_client_request_id, v_order_id, v_snapshot ->> 'branch', 'waiting',
    1, v_snapshot, v_now, v_now, v_fingerprint,
    p_actor_user_id, p_actor, p_actor_role
  );

  insert into public.cc_order_events(
    event_key, order_id, event_type, actor_user_id, actor_label, actor_role, payload, created_at
  ) values (
    'create:' || p_client_request_id, v_order_id, 'order_created',
    p_actor_user_id, p_actor, p_actor_role,
    pg_catalog.jsonb_build_object('contentVersion', 1, 'status', 'waiting'),
    v_now
  ) on conflict (event_key) do nothing;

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
      if v_existing.create_request_fingerprint is not null
         and v_existing.create_request_fingerprint <> v_fingerprint then
        raise exception 'client request id was already used for a different order';
      end if;
      return pg_catalog.jsonb_build_object(
        'changed', false,
        'order', public.cc_order_projection_one_v1(v_existing.order_id),
        'updatedAt', v_existing.updated_at
      );
    end if;
    raise;
end
$function$;

grant execute on function public.cc_create_order_v1(text,jsonb,text,uuid,text)
  to service_role;

commit;
