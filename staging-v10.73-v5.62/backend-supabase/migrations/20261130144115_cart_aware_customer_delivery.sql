-- Only branch-specific stock errors may move checkout to another branch. Keep the
-- original exception code and message for existing pickup and order-create callers.
do $migration$
declare
  definition text;
  item_error constant text :=
    'raise exception ''item % is sold out for customer web at selected branch'', menu_item.sku;';
  physical_item_error constant text :=
    'raise exception ''item % is sold out at selected branch'', menu_item.sku;';
  modifier_error constant text :=
    'raise exception ''A selected modifier is unavailable at branch: %'', selected_option.receipt_name;';
begin
  definition := pg_get_functiondef('private.cc_quote_customer_channel_items(text,uuid,jsonb)'::regprocedure);
  if strpos(definition, item_error) = 0 or strpos(definition, physical_item_error) = 0 then
    raise exception 'Unexpected online item stock check';
  end if;
  definition := replace(definition, item_error, rtrim(item_error, ';') || ' using detail = ''CC_BRANCH_STOCK'';');
  execute replace(definition, physical_item_error,
    rtrim(physical_item_error, ';') || ' using detail = ''CC_BRANCH_STOCK'';');

  definition := pg_get_functiondef('private.cc_customer_modifier_selection(text,uuid,uuid,jsonb)'::regprocedure);
  if strpos(definition, modifier_error) = 0 then raise exception 'Unexpected online modifier stock check'; end if;
  execute replace(definition, modifier_error,
    rtrim(modifier_error, ';') || ' using detail = ''CC_BRANCH_STOCK'';');
end
$migration$;

create function private.cc_quote_customer_branch_cart(p_channel text,p_branch uuid,p_items jsonb)
returns jsonb language plpgsql stable set search_path = ''
as $function$
declare
  error_detail text;
begin
  return jsonb_build_object('quote', private.cc_quote_customer_channel_items(p_channel, p_branch, p_items));
exception when raise_exception then
  get stacked diagnostics error_detail = pg_exception_detail;
  if error_detail = 'CC_BRANCH_STOCK' then return jsonb_build_object('stockError', sqlerrm); end if;
  raise;
end
$function$;

-- Address checks pass no cart. Checkout uses the same planner with the full cart.
create function private.cc_plan_customer_delivery(
  p_channel_code text, p_area text, p_delivery_when text,
  p_scheduled_at timestamptz, p_now timestamptz, p_items jsonb
)
returns jsonb language plpgsql stable set search_path = ''
as $function$
declare
  channel_row record;
  route_row record;
  dt timestamptz;
  mins_away numeric;
  check_busy boolean;
  primary_state jsonb;
  primary_name text;
  cart_result jsonb;
  stock_error text;
  candidate_state jsonb;
  candidate record;
  chosen uuid;
  chosen_name text;
  delayv integer;
  attempts jsonb := '[]'::jsonb;
  base_eta integer;
  selection text;
  provider_row record;
begin
  select * into channel_row
  from public.cc_sales_channels
  where code = p_channel_code and active;
  if channel_row is null or not ('delivery' = any(channel_row.services)) then
    return jsonb_build_object('ok', false, 'error', 'CHANNEL_DISABLED', 'reason', 'Delivery channel is disabled');
  end if;

  select * into route_row
  from public.cc_effective_channel_delivery_areas
  where channel_code = p_channel_code
    and normalized_area = private.cc_area_norm(p_area)
    and active
  limit 1;
  if route_row is null then
    return jsonb_build_object('ok', false, 'error', 'AREA_NOT_CONFIGURED', 'reason', 'No customer delivery rule for this area');
  end if;

  if p_delivery_when = 'later' then
    if not channel_row.allow_scheduled_orders then
      return jsonb_build_object('ok', false, 'error', 'SCHEDULE_DISABLED', 'reason', 'Scheduled delivery is disabled');
    end if;
    if p_scheduled_at is null then
      return jsonb_build_object('ok', false, 'error', 'SCHEDULE_REQUIRED', 'reason', 'Scheduled time is required');
    end if;
    dt := p_scheduled_at;
  else
    dt := p_now;
  end if;

  base_eta := greatest(1, coalesce(route_row.base_eta_minutes, 45));
  mins_away := extract(epoch from (dt - p_now)) / 60.0;
  check_busy := p_delivery_when <> 'later' or mins_away <= greatest(15, base_eta);
  primary_state := private.cc_customer_delivery_branch_state(
    p_channel_code, route_row.primary_branch_id, dt, check_busy, p_now, route_row.shared_area_key, route_row.normalized_area
  );

  select legacy_name into primary_name from public.cc_branches_core where id = route_row.primary_branch_id;
  if p_items is not null and primary_state->>'ok' = 'true' then
    cart_result := private.cc_quote_customer_branch_cart(p_channel_code, route_row.primary_branch_id, p_items);
    stock_error := cart_result->>'stockError';
    if stock_error is not null then
      primary_state := primary_state || jsonb_build_object('ok', false, 'reason', 'cart unavailable at branch');
    end if;
  end if;

  attempts := attempts || jsonb_build_array(
    jsonb_build_object(
      'branchId', route_row.primary_branch_id,
      'branch', primary_name,
      'coverage', 'primary'
    ) || primary_state
  );

  if coalesce((primary_state->>'ok')::boolean, false) then
    chosen := route_row.primary_branch_id;
    chosen_name := primary_name;
    delayv := case when check_busy then greatest(0, coalesce((primary_state->>'delayMinutes')::integer, 0)) else 0 end;
  else
    for candidate in
      with candidates as materialized (
        select backup.rank, b.id, b.legacy_name,
               private.cc_customer_delivery_branch_state(
                 p_channel_code, b.id, dt, check_busy, p_now, route_row.shared_area_key, route_row.normalized_area
               ) as state
        from public.cc_effective_channel_area_backups backup
        join public.cc_branches_core b on b.id = backup.branch_id
        where backup.channel_code = p_channel_code
          and backup.area_id = route_row.id
          and backup.active
          and b.id <> route_row.primary_branch_id
      )
      select * from candidates
      order by
        case when route_row.backup_mode = 'manual' then rank end asc,
        case when route_row.backup_mode = 'auto' then (state->>'loadRatio')::numeric end asc nulls last,
        case when route_row.backup_mode = 'auto' then (state->>'count')::integer end asc nulls last,
        rank asc,
        legacy_name
    loop
      candidate_state := candidate.state;
      if p_items is not null and candidate_state->>'ok' = 'true' then
        cart_result := private.cc_quote_customer_branch_cart(p_channel_code, candidate.id, p_items);
        if cart_result ? 'stockError' then
          stock_error := coalesce(stock_error, cart_result->>'stockError');
          candidate_state := candidate_state || jsonb_build_object('ok', false, 'reason', 'cart unavailable at branch');
        end if;
      end if;
      attempts := attempts || jsonb_build_array(
        jsonb_build_object(
          'branchId', candidate.id,
          'branch', candidate.legacy_name,
          'coverage', 'backup',
          'rank', candidate.rank
        ) || candidate_state
      );
      if coalesce((candidate_state->>'ok')::boolean, false) then
        chosen := candidate.id;
        chosen_name := candidate.legacy_name;
        delayv := case when check_busy then greatest(0, coalesce((candidate_state->>'delayMinutes')::integer, 0)) else 0 end;
        selection := case when route_row.backup_mode = 'manual'
          then 'manual rank #' || candidate.rank
          else 'auto load ' || coalesce(candidate_state->>'count', '0') || '/' || coalesce(candidate_state->>'max', '8')
        end;
        exit;
      end if;
    end loop;
  end if;

  if chosen is null then
    if stock_error is not null then
      -- A local stock error can occur before validation of a later cart line.
      perform private.cc_quote_customer_channel_items(p_channel_code, null, p_items);
      raise exception '%', stock_error;
    end if;
    return jsonb_build_object(
      'ok', false, 'error', 'NO_BRANCH_AVAILABLE', 'reason', 'No customer-web branch is available',
      'routeId', route_row.id, 'area', route_row.area,
      'primaryBranchId', route_row.primary_branch_id, 'attempts', attempts
    );
  end if;

  select p.* into provider_row
  from public.cc_channel_delivery_providers p
  where p.channel_code = p_channel_code
    and p.id = coalesce(
      route_row.provider_id,
      (select provider_id from public.cc_channel_branches
       where channel_code = p_channel_code and branch_id = chosen)
    )
    and p.active;

  return jsonb_build_object(
    'ok', true,
    'channel', p_channel_code,
    'routeId', route_row.id,
    'legacyRouteId', route_row.id::text,
    'area', route_row.area,
    'branchId', chosen,
    'branch', chosen_name,
    'primaryBranchId', route_row.primary_branch_id,
    'primaryBranch', primary_name,
    'rerouted', chosen <> route_row.primary_branch_id,
    'reason', case when chosen = route_row.primary_branch_id
      then 'Customer-web primary branch available'
      else primary_name || ' ' || coalesce(primary_state->>'reason', 'unavailable') || ' → '
           || chosen_name || ' (' || coalesce(selection, 'backup') || ')'
    end,
    'backupMode', route_row.backup_mode,
    'deliveryFee', route_row.delivery_fee,
    'minimumOrder', greatest(channel_row.default_min_order, route_row.minimum_order),
    'etaBase', base_eta + coalesce(provider_row.eta_buffer_minutes, 0),
    'delayMinutes', delayv,
    'eta', base_eta + coalesce(provider_row.eta_buffer_minutes, 0) + delayv,
    'providerId', provider_row.id,
    'providerCode', provider_row.code,
    'provider', coalesce(provider_row.name_en, ''),
    'attempts', attempts
  ) || case when p_items is not null then jsonb_build_object('itemQuote', cart_result->'quote') else '{}'::jsonb end;
end
$function$;

revoke all on function private.cc_quote_customer_branch_cart(text,uuid,jsonb),
  private.cc_plan_customer_delivery(text,text,text,timestamptz,timestamptz,jsonb)
  from public, anon, authenticated, service_role;

create or replace function public.cc_route_customer_channel_order_secure(
  p_channel_code text, p_area text, p_delivery_when text default 'now',
  p_scheduled_at timestamptz default null, p_now timestamptz default now()
)
returns jsonb language sql stable security definer set search_path = ''
as $function$
  select private.cc_plan_customer_delivery(p_channel_code, p_area, p_delivery_when, p_scheduled_at, p_now, null);
$function$;

create or replace function public.cc_quote_customer_channel_order_secure(
  p_channel_code text, p_customer_id uuid, p_address_id uuid, p_items jsonb,
  p_delivery_when text default 'now', p_scheduled_at timestamptz default null, p_now timestamptz default now()
)
returns jsonb language plpgsql stable security definer set search_path = ''
as $function$
declare
  customer_row record;
  address_row record;
  route jsonb;
  item_quote jsonb;
  subtotal_value numeric;
  minimum_value numeric;
begin
  select * into customer_row from public.cc_customers_core where id = p_customer_id;
  if customer_row is null then raise exception 'customer not found'; end if;
  if customer_row.blacklist then raise exception 'customer account is blocked'; end if;
  select * into address_row
  from public.cc_customer_addresses_core
  where id = p_address_id and customer_id = p_customer_id and is_active;
  if address_row is null then raise exception 'address not found'; end if;

  route := private.cc_plan_customer_delivery(
    p_channel_code, address_row.area, p_delivery_when, p_scheduled_at, p_now, coalesce(p_items, 'null'::jsonb)
  );
  if not coalesce((route->>'ok')::boolean, false) then
    raise exception '%', coalesce(route->>'reason', 'No customer-web branch available');
  end if;
  item_quote := route->'itemQuote';
  route := route - 'itemQuote';
  subtotal_value := (item_quote->>'subtotal')::numeric;
  minimum_value := coalesce((route->>'minimumOrder')::numeric, 0);
  if subtotal_value < minimum_value then
    raise exception 'minimum order is % IQD', minimum_value;
  end if;

  return jsonb_build_object(
    'channel', p_channel_code,
    'customerId', customer_row.id,
    'addressId', address_row.id,
    'address', jsonb_build_object(
      'id', coalesce(address_row.legacy_address_id, address_row.id::text),
      'label', address_row.label,
      'city', address_row.city,
      'area', address_row.area,
      'street', address_row.street,
      'details', address_row.details,
      'latitude', address_row.latitude,
      'longitude', address_row.longitude
    ),
    'items', item_quote->'items',
    'route', route,
    'subtotal', subtotal_value,
    'deliveryFee', (route->>'deliveryFee')::numeric,
    'discount', 0,
    'rawTotal', subtotal_value + (route->>'deliveryFee')::numeric,
    'finalTotal', round((subtotal_value + (route->>'deliveryFee')::numeric) / 250) * 250
  );
end
$function$;
