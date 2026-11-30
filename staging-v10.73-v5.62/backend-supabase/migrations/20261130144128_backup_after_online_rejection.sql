-- Reuse the normal online planner, with the option to exclude branches for an
-- already-submitted order. Existing quote and address checks take the same path.
do $migration$
declare
  definition text;
  signature constant text := 'p_now timestamp with time zone, p_items jsonb)';
  primary_lookup constant text :=
    '  select legacy_name into primary_name from public.cc_branches_core where id = route_row.primary_branch_id;';
  backup_lookup constant text := '          and b.id <> route_row.primary_branch_id';
begin
  definition := pg_get_functiondef(
    'private.cc_plan_customer_delivery(text,text,text,timestamptz,timestamptz,jsonb)'::regprocedure
  );
  if strpos(definition, signature) = 0 or strpos(definition, primary_lookup) = 0
     or strpos(definition, backup_lookup) = 0 then
    raise exception 'Unexpected customer delivery planner definition';
  end if;
  definition := replace(definition, signature, 'p_now timestamp with time zone, p_items jsonb, p_excluded text[])');
  definition := replace(definition, primary_lookup, primary_lookup || $change$
  if cardinality(p_excluded) > 0 then
    primary_state := jsonb_build_object('ok', false, 'reason', 'unavailable for this order');
  end if;$change$);
  definition := replace(definition, backup_lookup, backup_lookup || $change$
          and not (b.legacy_name = any(p_excluded))$change$);
  execute definition;
end
$migration$;

create or replace function private.cc_plan_customer_delivery(
  p_channel_code text, p_area text, p_delivery_when text,
  p_scheduled_at timestamptz, p_now timestamptz, p_items jsonb
)
returns jsonb language sql stable set search_path = ''
as $function$
  select private.cc_plan_customer_delivery(p_channel_code, p_area, p_delivery_when,
    p_scheduled_at, p_now, p_items, array[]::text[]);
$function$;

create function private.cc_try_backup_after_online_rejection(
  p_order public.cc_orders, p_reason_id text, p_reason text,
  p_actor_user_id uuid, p_actor text, p_now timestamptz
) returns jsonb
language plpgsql set search_path = ''
as $function$
declare
  current_snapshot jsonb := p_order.snapshot;
  history jsonb := case when jsonb_typeof(p_order.snapshot->'rerouteHistory') = 'array'
    then p_order.snapshot->'rerouteHistory' else '[]'::jsonb end;
  excluded text[];
  requested_items jsonb;
  route jsonb;
  destination text;
  reroute_reason text;
  next_version integer := p_order.content_version + 1;
begin
  -- Called only after the durable action has locked and authorized the order.
  if p_order.source_code is distinct from 'customer_web' or p_order.status <> 'waiting'
     or current_snapshot->>'serviceType' is distinct from 'delivery'
     or current_snapshot->>'deliveryWhen' is distinct from 'now'
     or nullif(current_snapshot#>>'{address,area}', '') is null
     or jsonb_typeof(current_snapshot->'items') is distinct from 'array'
     or exists (select 1 from public.cc_order_changes
                where order_id = p_order.order_id and status = 'pending') then
    return null;
  end if;

  select array_remove(array_agg(branch), null) into excluded from (
    select p_order.branch as branch
    union
    select current_snapshot->>'primaryBranch'
    union
    select attempt->>'from' from jsonb_array_elements(history) attempt
    where attempt->>'kind' = 'branch-rejection'
  ) branches;

  begin
    select jsonb_agg(jsonb_build_object(
      'sku', line.value->>'sku', 'qty', line.value->'qty',
      'optionIds', coalesce((
        select jsonb_agg(choice.value->>'optionId' order by choice.position, portion.n)
        from jsonb_array_elements(case when jsonb_typeof(line.value->'modifiers') = 'array'
          then line.value->'modifiers' else '[]'::jsonb end) with ordinality choice(value, position)
        cross join lateral generate_series(1, least(99, coalesce((choice.value->>'quantity')::integer, 1))) portion(n)
      ), '[]'::jsonb)
    ) order by line.position) into requested_items
    from jsonb_array_elements(current_snapshot->'items') with ordinality line(value, position);
  exception when invalid_text_representation or numeric_value_out_of_range then
    return null;
  end;

  if requested_items is null then return null; end if;
  begin
    route := private.cc_plan_customer_delivery(
      'customer_web', current_snapshot#>>'{address,area}', 'now', null, p_now, requested_items, excluded
    );
  exception when raise_exception then
    -- A removed item, invalid choices or a stock rejection cannot be fulfilled.
    return null;
  end;

  if route->>'ok' is distinct from 'true'
     or route->>'rerouted' is distinct from 'true'
     or route#>'{itemQuote,subtotal}' is distinct from current_snapshot->'subtotal'
     or route->'deliveryFee' is distinct from current_snapshot->'deliveryFee'
     or (route#>>'{itemQuote,subtotal}')::numeric < (route->>'minimumOrder')::numeric
     or not exists (
       select 1 from public.cc_effective_channel_delivery_areas area
       left join public.cc_area_routes_core core on core.id = area.source_route_id
       where area.channel_code = 'customer_web' and area.id::text = route->>'routeId'
         and (current_snapshot->>'zoneId') in (area.id::text, area.shared_area_key, core.id::text)
     ) then
    return null;
  end if;

  destination := route->>'branch';
  reroute_reason := p_order.branch || ' → ' || destination || ' · ' || p_reason;
  update public.cc_orders
  set branch = destination,
      content_version = next_version,
      snapshot = public.cc_normalize_order_snapshot_v1(current_snapshot || jsonb_build_object(
        'branch', destination,
        'autoBranch', destination,
        'branchReceivedAt', p_now,
        'deliveryProviderId', route->'providerId',
        'deliveryProviderCode', route->'providerCode',
        'deliveryProvider', route->'provider',
        'etaBase', route->'etaBase',
        'branchDelayMinutes', route->'delayMinutes',
        'eta', route->'eta',
        'rerouteReason', reroute_reason,
        'rerouteHistory', history || jsonb_build_array(jsonb_build_object(
          'kind', 'branch-rejection', 'from', p_order.branch, 'to', destination,
          'at', p_now, 'reason', p_reason, 'reasonId', p_reason_id
        )),
        'statusHistory', coalesce(current_snapshot->'statusHistory', '[]'::jsonb) ||
          jsonb_build_array(jsonb_build_object('status', 'sent to backup branch', 'at', p_now, 'by', 'System'))
      ), 'waiting', next_version),
      updated_at = p_now, updated_by_user_id = p_actor_user_id,
      updated_by_label = p_actor, updated_by_role = 'Branch Manager'
  where order_id = p_order.order_id;

  -- Older clients need an order-shaped result to remove the old branch's card.
  -- Keep it free of customer, cart, payment and subsequent order data.
  return jsonb_build_object('changed', true, 'rerouteOrder', jsonb_build_object(
    'id', p_order.order_id, 'orderNo', p_order.order_no, 'branch', destination,
    'status', 'waiting', 'contentVersion', next_version, 'stateUpdatedAt', p_now
  ));
end
$function$;

create function private.cc_guard_rejected_online_branch()
returns trigger language plpgsql set search_path = ''
as $function$
begin
  if old.source_code = 'customer_web' and old.status = 'waiting'
     and new.branch is distinct from old.branch
     and exists (
       select 1 from jsonb_array_elements(case when jsonb_typeof(old.snapshot->'rerouteHistory') = 'array'
         then old.snapshot->'rerouteHistory' else '[]'::jsonb end) attempt
       where attempt->>'kind' = 'branch-rejection' and attempt->>'from' = new.branch
     ) then
    raise exception 'An online order cannot return to a branch that rejected it';
  end if;
  return new;
end
$function$;

create trigger cc_guard_rejected_online_branch
before update of branch on public.cc_orders
for each row execute function private.cc_guard_rejected_online_branch();

revoke all on function private.cc_plan_customer_delivery(text,text,text,timestamptz,timestamptz,jsonb,text[]),
  private.cc_try_backup_after_online_rejection(public.cc_orders,text,text,uuid,text,timestamptz),
  private.cc_guard_rejected_online_branch()
  from public, anon, authenticated, service_role;

-- Keep the existing order-first lock, observed-version check and action journal.
do $migration$
declare
  definition text;
  locked_branch_guard constant text := '       or v_order.branch <> p_actor_branch then';
  apply_transition constant text := '          v_transition := public.cc_transition_order_v1(';
  finish_transition constant text := '          v_changed := coalesce((v_transition ->> ''changed'')::boolean, false);';
  normal_success constant text := '          v_code := case when v_changed then ''ACTION_APPLIED'' else ''ACTION_ALREADY_APPLIED'' end;';
  cancellation_reason constant text := '  if v_ok and v_changed and v_reason_id <> '''' then';
  final_projection constant text := '  v_projection := public.cc_order_projection_one_v1(p_order_id);';
  response_status constant text := $anchor$      'toStatus', v_order.status,$anchor$;
begin
  definition := pg_get_functiondef(
    'public.cc_execute_order_action_v1(text,text,text,text,integer,text,uuid,text,text,text,text,text)'::regprocedure
  );
  if strpos(definition, locked_branch_guard) = 0 or strpos(definition, apply_transition) = 0
     or strpos(definition, finish_transition) = 0 or strpos(definition, normal_success) = 0
     or strpos(definition, cancellation_reason) = 0 or strpos(definition, final_projection) = 0
     or strpos(definition, response_status) = 0 or strpos(definition, '  v_transition jsonb;') = 0 then
    raise exception 'Unexpected durable order action definition';
  end if;
  definition := replace(definition, '  v_transition jsonb;', E'  v_transition jsonb;\n  v_reassigned jsonb;');
  definition := replace(definition, locked_branch_guard, locked_branch_guard || $change$
      -- The original branch can replay its exact successful rejection only.
      if v_action = 'reject' and p_actor_user_id is not null then
        select * into v_existing from public.cc_order_action_requests
        where request_id = v_request_id and order_id = p_order_id and action = v_action
          and actor_role = p_actor_role and actor_user_id = p_actor_user_id and actor_branch = p_actor_branch
          and request_payload = v_request_payload and outcome_code = 'ORDER_REROUTED';
        if found then
          return v_existing.result || jsonb_build_object('replayed', true, 'changed', false,
            'order', v_existing.result->'rerouteOrder', 'updatedAt', v_existing.completed_at);
        end if;
      end if;$change$);
  definition := replace(definition, apply_transition, $change$          if v_action = 'reject' and p_actor_role = 'Branch Manager'
             and v_reason_id in ('branch-unavailable', 'item-unavailable') then
            v_transition := private.cc_try_backup_after_online_rejection(
              v_order, v_reason_id, v_reason, p_actor_user_id, p_actor, clock_timestamp()
            );
          end if;
          if v_transition is null then
$change$ || apply_transition);
  definition := replace(definition, finish_transition, $change$          end if;
          v_reassigned := v_transition->'rerouteOrder';
$change$ || finish_transition);
  definition := replace(definition, normal_success, $change$          v_code := case when v_reassigned is not null then 'ORDER_REROUTED'
            when v_changed then 'ACTION_APPLIED' else 'ACTION_ALREADY_APPLIED' end;$change$);
  definition := replace(definition, '            when v_changed then ''Order action completed.''',
    $change$            when v_reassigned is not null then 'Order sent to a backup branch.'
            when v_changed then 'Order action completed.'$change$);
  definition := replace(definition, cancellation_reason,
    '  if v_ok and v_changed and v_reason_id <> '''' and v_reassigned is null then');
  definition := replace(definition, final_projection,
    '  v_projection := coalesce(v_reassigned, public.cc_order_projection_one_v1(p_order_id));');
  definition := replace(definition, response_status, response_status || E'\n      ''rerouteOrder'', v_reassigned,');
  execute definition;
end
$migration$;
