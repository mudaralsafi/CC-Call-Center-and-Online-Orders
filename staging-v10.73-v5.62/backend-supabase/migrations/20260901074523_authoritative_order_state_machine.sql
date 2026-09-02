-- Authoritative order contents, complete branch-change resolution, and terminal-state safety.
--
-- All client order snapshots are canonicalized from server-owned menu, branch,
-- area, availability, modifier, and pricing records before they are persisted.
-- Accepted orders may change only items and notes. Full changes require branch
-- approval; note-only changes require acknowledgement; full changes may also be
-- rejected with an administrator-configured reason without changing the order.

begin;

alter table public.cc_orders
  add column if not exists create_request_fingerprint text;

alter table public.cc_order_changes
  add column if not exists rejected_reason_id text,
  add column if not exists request_fingerprint text;

create or replace function public.cc_canonicalize_order_snapshot_v1(
  p_candidate jsonb,
  p_before jsonb default null,
  p_mode text default 'create'
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_mode text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_mode, 'create')));
  v_order jsonb := coalesce(p_candidate, '{}'::jsonb);
  v_before jsonb := coalesce(p_before, '{}'::jsonb);
  v_items jsonb := '[]'::jsonb;
  v_item jsonb;
  v_mod jsonb;
  v_mods jsonb;
  v_sku text;
  v_mod_name text;
  v_option_input text;
  v_name text;
  v_category text;
  v_qty integer;
  v_item_id uuid;
  v_option_id uuid;
  v_group_id uuid;
  v_base numeric;
  v_unit numeric;
  v_delta numeric;
  v_subtotal numeric := 0;
  v_delivery_fee numeric := 0;
  v_final numeric;
  v_branch text;
  v_branch_id uuid;
  v_route_id uuid;
  v_route_area text;
  v_primary_branch text;
  v_zone_id text;
  v_address_area text;
  v_avail boolean;
  v_allow_notes boolean;
  v_before_qty integer;
  v_candidate_qty integer;
  v_selected_count integer;
  v_group record;
  v_load jsonb;
  v_settings jsonb;
  v_assignments jsonb;
  v_overrides jsonb;
  v_override jsonb;
  v_area_key text;
  v_base_eta integer := 45;
  v_global_delay integer := 0;
  v_area_extra integer := 0;
  v_modifier_state jsonb;
  v_customer_flags jsonb;
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if v_mode not in ('create','waiting','revision','note') then
    raise exception 'invalid order canonicalization mode';
  end if;
  if pg_catalog.jsonb_typeof(v_order) <> 'object' then
    raise exception 'invalid order snapshot';
  end if;
  if pg_catalog.length(v_order::text) > 2000000 then
    raise exception 'order payload too large';
  end if;

  if v_mode in ('revision','note') then
    if pg_catalog.jsonb_typeof(v_before) <> 'object' then
      raise exception 'accepted-order source snapshot is required';
    end if;
    -- Accepted orders deliberately freeze customer, address, route, branch,
    -- payment, timing, and every other top-level field. Only the cart and its
    -- notes plus the general order note can change.
    if (v_before - 'items' - 'generalNotes' - 'stateUpdatedAt') is distinct from
       (v_order - 'items' - 'generalNotes' - 'stateUpdatedAt') then
      raise exception 'accepted orders may only change items, modifiers, quantities, and notes';
    end if;
  end if;

  if coalesce(v_order ->> 'phone', '') !~ '^07[0-9]{9}$' then
    raise exception 'phone number must contain exactly 11 digits in the format 07XXXXXXXXX';
  end if;
  if coalesce(pg_catalog.btrim(v_order ->> 'firstName'), '') = '' then
    raise exception 'customer first name is required';
  end if;
  if coalesce(v_order ->> 'payment', '') not in ('Cash','Card on Delivery','Paid Online') then
    raise exception 'invalid payment method';
  end if;
  if pg_catalog.lower(coalesce(v_order ->> 'deliveryWhen', 'now')) <> 'now'
     or nullif(pg_catalog.btrim(v_order ->> 'scheduledAt'), '') is not null then
    raise exception 'scheduled orders are temporarily disabled';
  end if;
  v_order := pg_catalog.jsonb_set(v_order, '{deliveryWhen}', pg_catalog.to_jsonb('now'::text), true);
  v_order := pg_catalog.jsonb_set(v_order, '{scheduledAt}', 'null'::jsonb, true);

  if v_mode = 'note' then
    -- Note-only events retain every server-owned amount and item attribute. The
    -- submit wrapper separately proves that only generalNotes/items[].note moved.
    return (v_before - 'items' - 'generalNotes') || pg_catalog.jsonb_build_object(
      'items', coalesce(v_order -> 'items', '[]'::jsonb),
      'generalNotes', coalesce(v_order -> 'generalNotes', 'null'::jsonb)
    );
  end if;

  v_branch := pg_catalog.btrim(coalesce(v_order ->> 'branch', ''));
  if v_branch = '' or not private.cc_is_configured_branch(v_branch) then
    raise exception 'invalid branch';
  end if;
  select b.id
    into v_branch_id
    from public.cc_branches_core b
   where b.active = true
     and (b.legacy_name = v_branch or b.name_en = v_branch or b.code = v_branch)
   limit 1;
  if v_branch_id is null then raise exception 'invalid branch'; end if;

  v_zone_id := nullif(pg_catalog.btrim(v_order ->> 'zoneId'), '');
  v_address_area := nullif(pg_catalog.btrim(v_order #>> '{address,area}'), '');
  if v_zone_id is not null then
    select r.id, r.area, greatest(0, coalesce(r.delivery_fee, 0)),
           coalesce(r.base_eta_minutes, 45), pb.legacy_name
      into v_route_id, v_route_area, v_delivery_fee, v_base_eta, v_primary_branch
      from public.cc_area_routes_core r
      join public.cc_branches_core pb on pb.id = r.primary_branch_id
     where r.active = true and r.legacy_id = v_zone_id
     limit 1;
  elsif v_address_area is not null then
    select r.id, r.area, greatest(0, coalesce(r.delivery_fee, 0)),
           coalesce(r.base_eta_minutes, 45), pb.legacy_name, r.legacy_id
      into v_route_id, v_route_area, v_delivery_fee, v_base_eta, v_primary_branch, v_zone_id
      from public.cc_area_routes_core r
      join public.cc_branches_core pb on pb.id = r.primary_branch_id
     where r.active = true and r.normalized_area = private.cc_area_norm(v_address_area)
     order by r.updated_at desc
     limit 1;
  end if;
  if v_route_id is null then raise exception 'invalid delivery area'; end if;
  if v_address_area is not null
     and private.cc_area_norm(v_address_area) <> private.cc_area_norm(v_route_area) then
    raise exception 'delivery area does not match the selected route';
  end if;

  select s.value into v_load from public.cc_live_state s where s.key = 'cc6_branch_load';
  v_settings := coalesce(v_load -> v_branch, '{}'::jsonb);
  if pg_catalog.jsonb_typeof(v_settings) <> 'object' then
    raise exception 'branch settings are unavailable';
  end if;
  if v_mode in ('create','waiting') then
    if coalesce(pg_catalog.lower(v_settings ->> 'acceptingOrders'), 'true') = 'false'
       or coalesce(pg_catalog.lower(v_settings ->> 'manualBusy'), 'false') = 'true' then
      raise exception 'selected branch is not accepting orders';
    end if;
  end if;
  v_assignments := coalesce(v_settings -> 'areaAssignments', '[]'::jsonb);
  if pg_catalog.jsonb_typeof(v_assignments) <> 'array' then v_assignments := '[]'::jsonb; end if;
  select coalesce(nullif(a ->> 'key', ''), nullif(a ->> 'id', ''), nullif(a ->> 'area', ''))
    into v_area_key
    from pg_catalog.jsonb_array_elements(v_assignments) a
   where coalesce(a ->> 'key', a ->> 'id', '') = coalesce(v_zone_id, '')
      or private.cc_area_norm(coalesce(a ->> 'area', '')) = private.cc_area_norm(v_route_area)
   limit 1;
  if coalesce(v_area_key, '') = '' then
    raise exception 'selected branch is not assigned to this delivery area';
  end if;
  v_overrides := coalesce(v_settings -> 'areaOverrides', '{}'::jsonb);
  v_override := coalesce(v_overrides -> v_area_key, '{}'::jsonb);
  if v_mode in ('create','waiting')
     and coalesce(pg_catalog.lower(v_override ->> 'closed'), 'false') = 'true' then
    raise exception 'selected branch has closed this delivery area';
  end if;
  if coalesce(v_settings ->> 'delayMinutes', '') ~ '^[0-9]+$' then
    v_global_delay := greatest(0, least(180, (v_settings ->> 'delayMinutes')::integer));
  end if;
  if coalesce(v_override ->> 'extraMinutes', '') ~ '^[0-9]+$' then
    v_area_extra := greatest(0, least(180, (v_override ->> 'extraMinutes')::integer));
  end if;

  if pg_catalog.jsonb_typeof(v_order -> 'items') <> 'array'
     or pg_catalog.jsonb_array_length(v_order -> 'items') < 1 then
    raise exception 'order must contain at least one item';
  end if;
  if pg_catalog.jsonb_array_length(v_order -> 'items') > 100 then
    raise exception 'too many order items';
  end if;
  select s.value into v_modifier_state from public.cc_live_state s where s.key = 'cc6_modifier_avail';

  for v_item in select value from pg_catalog.jsonb_array_elements(v_order -> 'items') loop
    v_sku := pg_catalog.btrim(coalesce(v_item ->> 'sku', ''));
    begin
      v_qty := (v_item ->> 'qty')::integer;
    exception when others then
      raise exception 'invalid quantity for SKU %', v_sku;
    end;
    if v_qty < 1 or v_qty > 100 then raise exception 'invalid quantity for SKU %', v_sku; end if;

    select m.id, m.price, m.name_en, c.name_en, m.allow_item_notes
      into v_item_id, v_base, v_name, v_category, v_allow_notes
      from public.cc_menu_items_core m
      join public.cc_menu_categories_core c on c.id = m.category_id
     where m.sku = v_sku and m.is_active = true and c.is_active = true
     limit 1;
    if v_item_id is null then raise exception 'unknown or inactive SKU %', v_sku; end if;

    select a.available into v_avail
      from public.cc_branch_item_availability_core a
     where a.branch_id = v_branch_id and a.item_id = v_item_id;
    if v_avail is distinct from true then
      if v_mode <> 'revision' then raise exception 'SKU % is unavailable at branch', v_sku; end if;
      select coalesce(sum(greatest(1, coalesce(nullif(x ->> 'qty', '')::integer, 1))), 0)
        into v_before_qty
        from pg_catalog.jsonb_array_elements(coalesce(v_before -> 'items', '[]'::jsonb)) x
       where x ->> 'sku' = v_sku;
      select coalesce(sum(greatest(1, coalesce(nullif(x ->> 'qty', '')::integer, 1))), 0)
        into v_candidate_qty
        from pg_catalog.jsonb_array_elements(coalesce(v_order -> 'items', '[]'::jsonb)) x
       where x ->> 'sku' = v_sku;
      if v_candidate_qty > v_before_qty then raise exception 'SKU % is unavailable at branch', v_sku; end if;
    end if;

    v_unit := v_base;
    v_mods := '[]'::jsonb;
    if pg_catalog.jsonb_typeof(coalesce(v_item -> 'modifiers', '[]'::jsonb)) <> 'array' then
      raise exception 'invalid modifiers for SKU %', v_sku;
    end if;
    if pg_catalog.jsonb_array_length(coalesce(v_item -> 'modifiers', '[]'::jsonb)) > 30 then
      raise exception 'too many modifiers for SKU %', v_sku;
    end if;
    for v_mod in select value from pg_catalog.jsonb_array_elements(coalesce(v_item -> 'modifiers', '[]'::jsonb)) loop
      v_option_input := pg_catalog.btrim(coalesce(v_mod ->> 'optionId', ''));
      v_mod_name := pg_catalog.btrim(coalesce(v_mod ->> 'name', ''));
      v_option_id := null;
      v_group_id := null;
      v_delta := null;
      select o.id, o.group_id, o.price_delta,
             coalesce(nullif(o.name_ar, ''), o.name_en)
        into v_option_id, v_group_id, v_delta, v_mod_name
        from public.cc_menu_modifier_options_core o
        join public.cc_menu_modifier_groups_core g on g.id = o.group_id
       where g.item_id = v_item_id
         and g.is_active = true
         and o.is_active = true
         and (
           o.id::text = v_option_input
           or pg_catalog.lower(o.name_en) = pg_catalog.lower(v_mod_name)
           or pg_catalog.lower(coalesce(o.name_ar, '')) = pg_catalog.lower(v_mod_name)
         )
       order by case when o.id::text = v_option_input then 0 else 1 end, o.sort_order
       limit 1;
      if v_option_id is null then raise exception 'unknown modifier % for SKU %', v_mod_name, v_sku; end if;
      if v_option_input <> ''
         and coalesce((v_modifier_state -> v_branch ->> v_option_input)::boolean, true) = false
         and not (
           v_mode = 'revision' and exists (
             select 1
             from pg_catalog.jsonb_array_elements(coalesce(v_before -> 'items', '[]'::jsonb)) bi,
                  pg_catalog.jsonb_array_elements(coalesce(bi -> 'modifiers', '[]'::jsonb)) bm
             where bi ->> 'sku' = v_sku
               and (bm ->> 'optionId' = v_option_input
                    or pg_catalog.lower(coalesce(bm ->> 'name', '')) = pg_catalog.lower(v_mod_name))
           )
         ) then
        raise exception 'a selected modifier is unavailable at branch';
      end if;
      v_unit := v_unit + v_delta;
      v_mods := v_mods || pg_catalog.jsonb_build_array(
        (v_mod - 'price' - 'name' - 'optionId') || pg_catalog.jsonb_build_object(
          'optionId', v_option_id::text,
          'name', v_mod_name,
          'price', v_delta
        )
      );
    end loop;

    for v_group in
      select g.id, g.name_en, g.min_select, g.max_select
      from public.cc_menu_modifier_groups_core g
      where g.item_id = v_item_id and g.is_active = true
    loop
      select count(*) into v_selected_count
      from pg_catalog.jsonb_array_elements(v_mods) sm
      join public.cc_menu_modifier_options_core so on so.id::text = sm ->> 'optionId'
      where so.group_id = v_group.id;
      if v_selected_count < v_group.min_select or v_selected_count > v_group.max_select then
        raise exception 'invalid choices for %', v_group.name_en;
      end if;
    end loop;

    v_items := v_items || pg_catalog.jsonb_build_array(
      (v_item - 'name' - 'category' - 'basePrice' - 'unitPrice' - 'modifiers' - 'note') ||
      pg_catalog.jsonb_build_object(
        'name', v_name,
        'category', v_category,
        'basePrice', v_base,
        'unitPrice', v_unit,
        'modifiers', v_mods,
        'note', case when v_allow_notes then pg_catalog.left(coalesce(v_item ->> 'note', ''), 500) else '' end
      )
    );
    v_subtotal := v_subtotal + (v_unit * v_qty);
  end loop;

  v_final := greatest(0, pg_catalog.round((v_subtotal + v_delivery_fee) / 250) * 250);
  v_customer_flags := coalesce(v_order -> 'customerFlags', '{}'::jsonb)
    - array['allergy','allergyType','allergyOtherDetails','allergyNotes','allergyDetails'];
  v_order := v_order || pg_catalog.jsonb_build_object(
    'items', v_items,
    'zoneId', v_zone_id,
    'primaryBranch', v_primary_branch,
    'subtotal', v_subtotal,
    'deliveryFee', v_delivery_fee,
    'discount', 0,
    'discountType', 'none',
    'manualDiscountPct', 0,
    'finalTotal', v_final,
    'etaBase', v_base_eta,
    'branchDelayMinutes', v_global_delay + v_area_extra,
    'eta', v_base_eta + v_global_delay + v_area_extra,
    'customerFlags', v_customer_flags
  );
  return v_order;
end
$function$;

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

create or replace function public.cc_resolve_order_change_v1(
  p_order_id text,
  p_event_kind text,
  p_change_id text,
  p_decision text,
  p_reason_id text,
  p_reason text,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null,
  p_actor_branch text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_order public.cc_orders%rowtype;
  v_change public.cc_order_changes%rowtype;
  v_kind text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_event_kind, '')));
  v_decision text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_decision, 'approve')));
  v_reason_id text := pg_catalog.btrim(coalesce(p_reason_id, ''));
  v_reason text := pg_catalog.btrim(coalesce(p_reason, ''));
  v_new_version integer;
  v_snapshot jsonb;
  v_history jsonb;
  v_action text;
  v_job_id text;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if coalesce(p_actor_role, '') not in ('Branch Manager','Admin') then
    raise exception 'Branch permission required';
  end if;
  if v_kind not in ('revision','note') then raise exception 'invalid change acknowledgement kind'; end if;
  if v_decision not in ('approve','reject') then raise exception 'invalid change decision'; end if;
  if v_decision = 'reject' and v_kind <> 'revision' then
    raise exception 'notes must be acknowledged and cannot be rejected';
  end if;
  if v_decision = 'reject' and (v_reason_id = '' or v_reason = '') then
    raise exception 'modification rejection reason is required';
  end if;

  select * into v_order from public.cc_orders where order_id=p_order_id for update;
  if not found then raise exception 'order not found'; end if;
  if p_actor_branch is not null and v_order.branch <> p_actor_branch then
    raise exception 'order belongs to another branch';
  end if;
  select * into v_change
  from public.cc_order_changes
  where change_id=p_change_id and order_id=p_order_id
  for update;
  if not found then raise exception 'order change not found'; end if;
  if v_change.branch <> v_order.branch then raise exception 'order change belongs to another branch'; end if;

  if v_change.status = 'applied' and v_decision = 'approve' then
    select job_id into v_job_id from public.cc_print_jobs
    where change_id=v_change.change_id order by created_at desc limit 1;
    return pg_catalog.jsonb_build_object(
      'changed', false, 'decision', 'approved',
      'order', public.cc_order_projection_one_v1(p_order_id),
      'updatedAt', greatest(v_order.updated_at,v_change.updated_at),
      'printJobId', v_job_id
    );
  end if;
  if v_change.status = 'rejected' and v_decision = 'reject' then
    return pg_catalog.jsonb_build_object(
      'changed', false, 'decision', 'rejected',
      'reasonId', v_change.rejected_reason_id,
      'reason', v_change.rejected_reason,
      'order', public.cc_order_projection_one_v1(p_order_id),
      'updatedAt', greatest(v_order.updated_at,v_change.updated_at)
    );
  end if;
  if v_change.status <> 'pending' then raise exception 'order change is no longer pending'; end if;
  if v_order.status <> 'accepted' then raise exception 'order status changed before branch action'; end if;
  if v_order.content_version <> v_change.base_version then
    raise exception 'order contents changed before branch action';
  end if;
  if (v_kind='revision' and v_change.required_action<>'approval')
     or (v_kind='note' and v_change.required_action<>'acknowledgement') then
    raise exception 'branch action does not match the pending change';
  end if;

  if v_decision = 'reject' then
    v_history := case when pg_catalog.jsonb_typeof(v_order.snapshot -> 'statusHistory')='array'
      then v_order.snapshot -> 'statusHistory' else '[]'::jsonb end;
    v_history := v_history || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'status','modification rejected:' || v_change.change_id,
        'at',v_now,'by',p_actor,'reasonId',v_reason_id,'reason',v_reason,
        'contentVersion',v_order.content_version
      )
    );
    v_snapshot := pg_catalog.jsonb_set(v_order.snapshot,'{statusHistory}',v_history,true);
    v_snapshot := pg_catalog.jsonb_set(
      v_snapshot,'{modificationRejectionNotice}',
      pg_catalog.jsonb_build_object(
        'id',v_change.change_id,'changeId',v_change.change_id,
        'reasonId',v_reason_id,'reason',v_reason,'at',v_now,'by',p_actor
      ),true
    );
    update public.cc_orders
       set snapshot=v_snapshot, updated_at=v_now,
           updated_by_user_id=p_actor_user_id, updated_by_label=p_actor, updated_by_role=p_actor_role
     where order_id=p_order_id;
    update public.cc_order_changes
       set status='rejected', branch_action='rejected', branch_action_at=v_now,
           branch_actor_user_id=p_actor_user_id, branch_actor_label=p_actor,
           branch_actor_role=p_actor_role, rejected_reason_id=v_reason_id,
           rejected_reason=v_reason, updated_at=v_now
     where change_id=v_change.change_id;
    insert into public.cc_order_events(
      event_key,order_id,change_id,event_type,actor_user_id,actor_label,actor_role,payload,created_at
    ) values (
      'change-rejected:'||v_change.change_id,p_order_id,v_change.change_id,
      'order_change_rejected',p_actor_user_id,p_actor,p_actor_role,
      pg_catalog.jsonb_build_object('reasonId',v_reason_id,'reason',v_reason,'contentVersion',v_order.content_version),v_now
    ) on conflict(event_key) do nothing;
    return pg_catalog.jsonb_build_object(
      'changed',true,'decision','rejected','reasonId',v_reason_id,'reason',v_reason,
      'order',public.cc_order_projection_one_v1(p_order_id),'updatedAt',v_now
    );
  end if;

  v_action := case when v_kind='revision' then 'approved' else 'acknowledged' end;
  v_new_version := v_order.content_version + 1;
  v_snapshot := public.cc_normalize_order_snapshot_v1(v_change.after_snapshot,v_order.status,v_new_version);
  v_snapshot := v_snapshot - 'modificationRejectionNotice';
  v_history := case when pg_catalog.jsonb_typeof(v_snapshot -> 'statusHistory')='array'
    then v_snapshot -> 'statusHistory' else '[]'::jsonb end;
  v_history := v_history || pg_catalog.jsonb_build_array(
    pg_catalog.jsonb_build_object(
      'status',case when v_kind='revision' then 'order modification pending branch approval'
                    else 'order note pending branch acknowledgement' end,
      'at',v_change.created_at,'by',coalesce(v_change.submitted_by_label,''),
      'eventId',v_change.change_id,'contentVersion',v_change.base_version
    ),
    pg_catalog.jsonb_build_object(
      'status',case when v_kind='revision' then 'revision approved'
                    else 'note acknowledged:'||v_change.change_id end,
      'at',v_now,'by',p_actor,'eventId',v_change.change_id,'contentVersion',v_new_version
    )
  );
  v_snapshot := pg_catalog.jsonb_set(v_snapshot,'{statusHistory}',v_history,true);

  update public.cc_orders
     set snapshot=v_snapshot, content_version=v_new_version, branch=v_order.branch,
         updated_at=v_now, updated_by_user_id=p_actor_user_id,
         updated_by_label=p_actor, updated_by_role=p_actor_role
   where order_id=p_order_id;
  update public.cc_order_changes
     set status='applied',branch_action=v_action,branch_action_at=v_now,
         branch_actor_user_id=p_actor_user_id,branch_actor_label=p_actor,
         branch_actor_role=p_actor_role,applied_at=v_now,updated_at=v_now
   where change_id=v_change.change_id;

  v_job_id := 'change:'||v_change.change_id;
  insert into public.cc_print_jobs(
    job_id,dedupe_key,order_id,change_id,branch,kind,order_version,
    receipt_snapshot,status,available_at,created_at,updated_at
  ) values (
    v_job_id,v_job_id,p_order_id,v_change.change_id,v_order.branch,v_kind,
    v_new_version,v_snapshot,'pending',v_now,v_now,v_now
  ) on conflict(dedupe_key) do nothing;
  insert into public.cc_order_events(
    event_key,order_id,change_id,event_type,actor_user_id,actor_label,actor_role,payload,created_at
  ) values (
    'change-applied:'||v_change.change_id,p_order_id,v_change.change_id,
    'order_change_applied',p_actor_user_id,p_actor,p_actor_role,
    pg_catalog.jsonb_build_object('branchAction',v_action,'contentVersion',v_new_version,'printJobId',v_job_id),v_now
  ) on conflict(event_key) do nothing;
  insert into public.cc_order_event_acks(
    event_id,order_id,branch,event_kind,acknowledged_at,acknowledged_by_user_id,acknowledged_by_label
  ) values (
    v_change.change_id,p_order_id,v_order.branch,v_kind,v_now,p_actor_user_id,p_actor
  ) on conflict do nothing;

  return pg_catalog.jsonb_build_object(
    'changed',true,'decision','approved',
    'order',public.cc_order_projection_one_v1(p_order_id),
    'updatedAt',v_now,'printJobId',v_job_id
  );
end
$function$;

create or replace function public.cc_ack_order_change_v1(
  p_order_id text,
  p_event_kind text,
  p_change_id text,
  p_actor text,
  p_actor_user_id uuid default null,
  p_actor_role text default null,
  p_actor_branch text default null
) returns jsonb
language sql
security definer
set search_path = ''
as $function$
  select public.cc_resolve_order_change_v1(
    p_order_id,p_event_kind,p_change_id,'approve',null,null,
    p_actor,p_actor_user_id,p_actor_role,p_actor_branch
  )
$function$;

create or replace function public.cc_guard_order_terminal_and_rejection_notice_v1()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.status in ('delivered','failed') and new.status is distinct from old.status then
    raise exception 'terminal orders cannot change status';
  end if;
  if old.status='waiting' and new.status='cancelled' and new.updated_by_role='Branch Manager' then
    new.snapshot := new.snapshot - 'cancelNoticeAt';
  end if;
  return new;
end
$function$;

drop trigger if exists cc_guard_order_terminal_and_rejection_notice on public.cc_orders;
create trigger cc_guard_order_terminal_and_rejection_notice
before update on public.cc_orders
for each row execute function public.cc_guard_order_terminal_and_rejection_notice_v1();

revoke all on function public.cc_guard_order_terminal_and_rejection_notice_v1()
  from public,anon,authenticated;

revoke all on function public.cc_canonicalize_order_snapshot_v1(jsonb,jsonb,text)
  from public,anon,authenticated;
revoke all on function public.cc_create_order_v1(text,jsonb,text,uuid,text)
  from public,anon,authenticated;
revoke all on function public.cc_submit_order_change_v1(text,text,integer,text,jsonb,jsonb,text,text,uuid,text)
  from public,anon,authenticated;
revoke all on function public.cc_resolve_order_change_v1(text,text,text,text,text,text,text,uuid,text,text)
  from public,anon,authenticated;
revoke all on function public.cc_ack_order_change_v1(text,text,text,text,uuid,text,text)
  from public,anon,authenticated;
revoke all on function public.cc_transition_order_v1(text,text,integer,text,text,text,text,text,uuid,text)
  from service_role;

grant execute on function public.cc_create_order_v1(text,jsonb,text,uuid,text) to service_role;
grant execute on function public.cc_submit_order_change_v1(text,text,integer,text,jsonb,jsonb,text,text,uuid,text) to service_role;
grant execute on function public.cc_resolve_order_change_v1(text,text,text,text,text,text,text,uuid,text,text) to service_role;
grant execute on function public.cc_ack_order_change_v1(text,text,text,text,uuid,text,text) to service_role;

commit;
