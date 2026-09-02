-- City Center: persist administrator-managed outcome reasons without free text.
-- This wrapper keeps the existing transition rules/idempotency, then enriches
-- the same atomic transaction with the stable reason id and actor metadata.

begin;

create or replace function public.cc_transition_order_atomic_v6(
  p_order_id text,
  p_expected_status text,
  p_expected_content_version integer,
  p_new_status text,
  p_reason_id text,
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
  v_result jsonb;
  v_orders jsonb;
  v_order jsonb;
  v_idx integer;
  v_history jsonb;
  v_history_idx integer;
  v_history_entry jsonb;
  v_reason_id text := pg_catalog.left(pg_catalog.btrim(coalesce(p_reason_id, '')), 120);
  v_reason text := pg_catalog.left(pg_catalog.btrim(coalesce(p_cancel_reason, '')), 200);
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  perform pg_catalog.set_config('statement_timeout', '5s', true);
  perform pg_catalog.set_config('city_center.secure_order_write', '1', true);

  -- v5 retains all permitted-transition, stale-version, and duplicate-action
  -- protections. Failed delivery receives the selected reason as its internal
  -- legacy detail only; that duplicate is removed below before commit/return.
  v_result := public.cc_transition_order_atomic_v5(
    p_order_id,
    p_expected_status,
    p_expected_content_version,
    p_new_status,
    p_actor,
    p_actor_branch,
    p_cancel_reason,
    case when pg_catalog.lower(p_new_status) = 'failed'
      then coalesce(nullif(p_cancel_details, ''), p_cancel_reason)
      else p_cancel_details end,
    p_actor_user_id,
    p_actor_role
  );

  if not coalesce((v_result ->> 'changed')::boolean, false)
     or pg_catalog.lower(p_new_status) not in ('cancelled', 'failed') then
    return v_result;
  end if;

  select value into v_orders
    from public.cc_live_state
   where key = 'cc6_orders'
   for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from pg_catalog.jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id
   limit 1;
  if v_order is null then raise exception 'order not found'; end if;

  v_history := case when pg_catalog.jsonb_typeof(v_order -> 'statusHistory') = 'array'
    then v_order -> 'statusHistory' else '[]'::jsonb end;
  v_history_idx := pg_catalog.jsonb_array_length(v_history) - 1;
  if v_history_idx >= 0 then
    v_history_entry := coalesce(v_history -> v_history_idx, '{}'::jsonb)
      || pg_catalog.jsonb_build_object(
        'reasonId', v_reason_id,
        'reason', v_reason,
        'branch', coalesce(v_order ->> 'branch', p_actor_branch, ''),
        'byRole', coalesce(p_actor_role, ''),
        'byUserId', p_actor_user_id
      );
    v_history := pg_catalog.jsonb_set(v_history, array[v_history_idx::text], v_history_entry, false);
    v_order := pg_catalog.jsonb_set(v_order, '{statusHistory}', v_history, true);
  end if;

  if pg_catalog.lower(p_new_status) = 'failed' then
    v_order := pg_catalog.jsonb_set(
      pg_catalog.jsonb_set(
        pg_catalog.jsonb_set(
          pg_catalog.jsonb_set(v_order, '{failedReasonId}', pg_catalog.to_jsonb(v_reason_id), true),
          '{failedReason}', pg_catalog.to_jsonb(v_reason), true
        ),
        '{failedDetails}', '""'::jsonb, true
      ),
      '{deliveryIssue}', pg_catalog.to_jsonb(v_reason), true
    );
  else
    v_order := pg_catalog.jsonb_set(
      pg_catalog.jsonb_set(
        pg_catalog.jsonb_set(v_order, '{cancelReasonId}', pg_catalog.to_jsonb(v_reason_id), true),
        '{cancelReason}', pg_catalog.to_jsonb(v_reason), true
      ),
      '{cancelDetails}', '""'::jsonb, true
    );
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

revoke all on function public.cc_transition_order_atomic_v6(text,text,integer,text,text,text,text,text,text,uuid,text) from public, anon, authenticated;
grant execute on function public.cc_transition_order_atomic_v6(text,text,integer,text,text,text,text,text,text,uuid,text) to service_role;

commit;
