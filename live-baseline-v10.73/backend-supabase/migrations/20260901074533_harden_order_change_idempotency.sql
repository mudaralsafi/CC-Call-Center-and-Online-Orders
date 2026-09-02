-- Reject reuse of a modification idempotency key with different request content.

begin;

alter table public.cc_order_changes
  add column if not exists request_fingerprint text;

create or replace function public.cc_submit_order_change_v1(
  p_order_id text,
  p_expected_status text,
  p_expected_content_version integer,
  p_change_mode text,
  p_snapshot jsonb,
  p_revision jsonb,
  p_idempotency_key text,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_order public.cc_orders%rowtype;
  v_existing public.cc_order_changes%rowtype;
  v_mode text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_change_mode, '')));
  v_expected_status text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_expected_status, '')));
  v_expected_version integer := greatest(1, coalesce(p_expected_content_version, 1));
  v_key text := pg_catalog.btrim(coalesce(p_idempotency_key, ''));
  v_before jsonb;
  v_after jsonb;
  v_old_items_without_notes jsonb;
  v_new_items_without_notes jsonb;
  v_fingerprint text;
  v_result jsonb;
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if coalesce(p_actor_role, '') not in ('Call Center Agent','Admin') then
    raise exception 'Call Center permission required';
  end if;
  if v_mode not in ('waiting','revision','note') then raise exception 'invalid edit mode'; end if;
  if v_expected_status not in ('waiting','accepted') then raise exception 'invalid expected order status'; end if;
  if pg_catalog.jsonb_typeof(p_snapshot) <> 'object'
     or pg_catalog.jsonb_typeof(p_revision) <> 'object' then
    raise exception 'invalid order edit';
  end if;
  if v_key = '' or pg_catalog.length(v_key) > 200 then raise exception 'invalid idempotency key'; end if;

  v_fingerprint := pg_catalog.md5(pg_catalog.jsonb_build_object(
    'orderId', p_order_id,
    'expectedStatus', v_expected_status,
    'expectedVersion', v_expected_version,
    'mode', v_mode,
    'snapshot', p_snapshot,
    'revision', p_revision,
    'actor', coalesce(p_actor, ''),
    'actorUserId', p_actor_user_id,
    'actorRole', coalesce(p_actor_role, '')
  )::text);

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_key, 8102026));
  select * into v_existing from public.cc_order_changes where idempotency_key = v_key;
  if found then
    if v_existing.order_id <> p_order_id then
      raise exception 'idempotency key belongs to another order';
    end if;
    if v_existing.request_fingerprint is not null
       and v_existing.request_fingerprint <> v_fingerprint then
      raise exception 'idempotency key was already used for different order changes';
    end if;
    if v_existing.request_fingerprint is null
       and (v_existing.mode <> v_mode
         or v_existing.base_version <> v_expected_version
         or v_existing.revision is distinct from p_revision
         or v_existing.submitted_by_user_id is distinct from p_actor_user_id
         or coalesce(v_existing.submitted_by_role, '') <> coalesce(p_actor_role, '')) then
      raise exception 'idempotency key was already used for different order changes';
    end if;
    return pg_catalog.jsonb_build_object(
      'changed', false,
      'changeId', v_existing.change_id,
      'changeStatus', v_existing.status,
      'replayed', true,
      'order', public.cc_order_projection_one_v1(p_order_id),
      'updatedAt', v_existing.updated_at
    );
  end if;

  select * into v_order
  from public.cc_orders
  where order_id = p_order_id
  for update;
  if not found then raise exception 'order not found'; end if;
  if v_order.status <> v_expected_status then
    raise exception 'status conflict: expected %, current %', v_expected_status, v_order.status;
  end if;
  if v_order.content_version <> v_expected_version then
    raise exception 'content conflict: expected version %, current version %', v_expected_version, v_order.content_version;
  end if;
  if v_order.status not in ('waiting','accepted') then raise exception 'order is no longer editable'; end if;
  if exists(select 1 from public.cc_order_changes where order_id=p_order_id and status='pending') then
    raise exception 'a previous modification is waiting for branch action';
  end if;
  if (v_order.status = 'waiting' and v_mode <> 'waiting')
     or (v_order.status = 'accepted' and v_mode = 'waiting') then
    raise exception 'edit mode does not match the current order state';
  end if;

  v_before := public.cc_normalize_order_snapshot_v1(v_order.snapshot, v_order.status, v_order.content_version);
  v_after := public.cc_normalize_order_snapshot_v1(
    public.cc_canonicalize_order_snapshot_v1(p_snapshot, v_before, v_mode),
    v_order.status,
    case when v_mode = 'waiting' then v_order.content_version + 1 else v_order.content_version end
  );

  if v_mode = 'note' then
    if (v_before - 'items' - 'generalNotes') is distinct from
       (v_after - 'items' - 'generalNotes') then
      raise exception 'notes-only edit changed protected order fields';
    end if;
    select coalesce(pg_catalog.jsonb_agg(value - 'note' order by ord), '[]'::jsonb)
      into v_old_items_without_notes
      from pg_catalog.jsonb_array_elements(coalesce(v_before -> 'items', '[]'::jsonb))
        with ordinality t(value, ord);
    select coalesce(pg_catalog.jsonb_agg(value - 'note' order by ord), '[]'::jsonb)
      into v_new_items_without_notes
      from pg_catalog.jsonb_array_elements(coalesce(v_after -> 'items', '[]'::jsonb))
        with ordinality t(value, ord);
    if v_old_items_without_notes is distinct from v_new_items_without_notes then
      raise exception 'notes-only edit changed item contents';
    end if;
  end if;

  v_result := public.cc_submit_order_change_legacy_v1(
    p_order_id, v_expected_status, v_expected_version, v_mode,
    v_after, p_revision, v_key, p_actor, p_actor_user_id, p_actor_role
  );
  update public.cc_order_changes
  set request_fingerprint = v_fingerprint
  where idempotency_key = v_key
    and request_fingerprint is null;
  return v_result;
end
$function$;

grant execute on function public.cc_submit_order_change_v1(
  text,text,integer,text,jsonb,jsonb,text,text,uuid,text
) to service_role;

commit;
