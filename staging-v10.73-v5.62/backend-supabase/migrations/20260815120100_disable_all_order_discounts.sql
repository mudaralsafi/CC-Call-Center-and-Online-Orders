-- Exported from the LIVE Supabase migration history.
-- Version: 20260815120100
-- Name: disable_all_order_discounts

create or replace function public.cc_create_order_atomic_v2(p_client_request_id text, p_order jsonb, p_actor text, p_actor_user_id uuid default null::uuid, p_actor_role text default null::text)
returns jsonb
language plpgsql
security definer
set search_path to 'public','pg_catalog'
as $$
declare
  v_order jsonb := coalesce(p_order,'{}'::jsonb);
  v_items jsonb := '[]'::jsonb;
  v_item jsonb; v_mod jsonb; v_mods jsonb;
  v_sku text; v_mod_name text; v_name text; v_category text;
  v_qty integer; v_item_id uuid; v_base numeric; v_unit numeric; v_delta numeric;
  v_subtotal numeric := 0; v_delivery_fee numeric := 2000; v_final numeric;
  v_branch_id uuid; v_check_branch uuid; v_avail boolean;
  outv jsonb; ts timestamptz;
  v_requested_discount numeric := 0; v_requested_pct numeric := 0; v_discount_type text;
begin
  if length(v_order::text) > 2000000 then raise exception 'Order payload too large'; end if;

  v_discount_type := lower(coalesce(nullif(trim(v_order->>'discountType'),''),'none'));
  begin v_requested_discount := coalesce(nullif(v_order->>'discount','')::numeric,0); exception when others then raise exception 'Discounts are disabled'; end;
  begin v_requested_pct := coalesce(nullif(v_order->>'manualDiscountPct','')::numeric,0); exception when others then raise exception 'Discounts are disabled'; end;
  if v_discount_type <> 'none' or v_requested_discount <> 0 or v_requested_pct <> 0 then
    raise exception 'Discounts are disabled';
  end if;

  if coalesce(trim(v_order->>'branch'),'')='' then raise exception 'Branch is required'; end if;
  if not private.cc_is_configured_branch(v_order->>'branch') then raise exception 'Invalid branch'; end if;
  select id into v_branch_id from public.cc_branches_core where active=true and (legacy_name=v_order->>'branch' or name_en=v_order->>'branch' or code=v_order->>'branch') limit 1;
  if v_branch_id is null then raise exception 'Invalid branch'; end if;

  if coalesce(trim(v_order->>'primaryBranch'),'')<>'' then
    if not private.cc_is_configured_branch(v_order->>'primaryBranch') then raise exception 'Invalid primary branch'; end if;
    select id into v_check_branch from public.cc_branches_core where active=true and (legacy_name=v_order->>'primaryBranch' or name_en=v_order->>'primaryBranch' or code=v_order->>'primaryBranch') limit 1;
    if v_check_branch is null then raise exception 'Invalid primary branch'; end if;
  end if;
  v_check_branch := null;
  if coalesce(trim(v_order->>'autoBranch'),'')<>'' then
    if not private.cc_is_configured_branch(v_order->>'autoBranch') then raise exception 'Invalid auto branch'; end if;
    select id into v_check_branch from public.cc_branches_core where active=true and (legacy_name=v_order->>'autoBranch' or name_en=v_order->>'autoBranch' or code=v_order->>'autoBranch') limit 1;
    if v_check_branch is null then raise exception 'Invalid auto branch'; end if;
  end if;

  if jsonb_typeof(v_order->'items') <> 'array' or jsonb_array_length(v_order->'items') < 1 then raise exception 'Order must contain at least one item'; end if;
  if jsonb_array_length(v_order->'items') > 100 then raise exception 'Too many order items'; end if;

  for v_item in select value from jsonb_array_elements(v_order->'items') loop
    v_sku := trim(coalesce(v_item->>'sku',''));
    begin v_qty := (v_item->>'qty')::integer; exception when others then raise exception 'Invalid quantity for SKU %',v_sku; end;
    if v_qty < 1 or v_qty > 100 then raise exception 'Invalid quantity for SKU %',v_sku; end if;

    select m.id,m.price,m.name_en,c.name_en into v_item_id,v_base,v_name,v_category
      from public.cc_menu_items_core m join public.cc_menu_categories_core c on c.id=m.category_id
     where m.sku=v_sku and m.is_active=true limit 1;
    if v_item_id is null then raise exception 'Unknown or inactive SKU %',v_sku; end if;

    select available into v_avail from public.cc_branch_item_availability_core where branch_id=v_branch_id and item_id=v_item_id;
    if v_avail is distinct from true then raise exception 'SKU % is unavailable at branch',v_sku; end if;

    v_unit := v_base; v_mods := '[]'::jsonb;
    if jsonb_typeof(coalesce(v_item->'modifiers','[]'::jsonb)) <> 'array' then raise exception 'Invalid modifiers for SKU %',v_sku; end if;
    if jsonb_array_length(coalesce(v_item->'modifiers','[]'::jsonb)) > 30 then raise exception 'Too many modifiers for SKU %',v_sku; end if;
    for v_mod in select value from jsonb_array_elements(coalesce(v_item->'modifiers','[]'::jsonb)) loop
      v_mod_name := trim(coalesce(v_mod->>'name','')); v_delta := null;
      select o.price_delta into v_delta
        from public.cc_menu_modifier_options_core o join public.cc_menu_modifier_groups_core g on g.id=o.group_id
       where g.item_id=v_item_id and g.is_active=true and o.is_active=true
         and (lower(o.name_en)=lower(v_mod_name) or lower(coalesce(o.name_ar,''))=lower(v_mod_name))
       order by o.sort_order limit 1;
      if v_delta is null then raise exception 'Unknown modifier % for SKU %',v_mod_name,v_sku; end if;
      v_unit := v_unit + v_delta;
      v_mods := v_mods || jsonb_build_array(v_mod || jsonb_build_object('price',v_delta));
    end loop;

    v_items := v_items || jsonb_build_array(v_item || jsonb_build_object('name',v_name,'category',v_category,'basePrice',v_base,'unitPrice',v_unit,'modifiers',v_mods));
    v_subtotal := v_subtotal + (v_unit*v_qty);
  end loop;

  v_final := greatest(0,round((v_subtotal+v_delivery_fee)/250)*250);
  v_order := v_order || jsonb_build_object('items',v_items,'subtotal',v_subtotal,'deliveryFee',v_delivery_fee,'discount',0,'discountType','none','manualDiscountPct',0,'finalTotal',v_final);

  outv := public.cc_create_order_atomic(p_client_request_id,v_order,p_actor);
  begin ts := (outv->>'updatedAt')::timestamptz; exception when others then ts := null; end;
  if ts is not null then update public.cc_live_state set updated_by_user_id=p_actor_user_id,updated_by_label=p_actor,updated_by_role=p_actor_role where key='cc6_orders' and updated_at=ts; end if;
  return outv;
end
$$;

create or replace function private.cc_canonicalize_waiting_internal_order(p_order jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public','private','pg_catalog'
as $$
declare
  v_order jsonb:=coalesce(p_order,'{}'::jsonb); v_items jsonb:='[]'::jsonb;
  v_item jsonb; v_mod jsonb; v_mods jsonb; v_sku text; v_mod_name text; v_name text; v_category text;
  v_qty int; v_item_id uuid; v_branch_id uuid; v_base numeric; v_unit numeric; v_delta numeric;
  v_subtotal numeric:=0; v_fee numeric:=2000; v_final numeric; v_avail boolean;
  v_requested_discount numeric:=0; v_requested_pct numeric:=0; v_discount_type text;
begin
  if length(v_order::text)>2000000 then raise exception 'Order payload too large'; end if;

  v_discount_type:=lower(coalesce(nullif(trim(v_order->>'discountType'),''),'none'));
  begin v_requested_discount:=coalesce(nullif(v_order->>'discount','')::numeric,0); exception when others then raise exception 'Discounts are disabled'; end;
  begin v_requested_pct:=coalesce(nullif(v_order->>'manualDiscountPct','')::numeric,0); exception when others then raise exception 'Discounts are disabled'; end;
  if v_discount_type<>'none' or v_requested_discount<>0 or v_requested_pct<>0 then raise exception 'Discounts are disabled'; end if;

  if not private.cc_is_configured_branch(v_order->>'branch') then raise exception 'Invalid branch'; end if;
  if coalesce(trim(v_order->>'primaryBranch'),'')<>'' and not private.cc_is_configured_branch(v_order->>'primaryBranch') then raise exception 'Invalid primary branch'; end if;
  if coalesce(trim(v_order->>'autoBranch'),'')<>'' and not private.cc_is_configured_branch(v_order->>'autoBranch') then raise exception 'Invalid auto branch'; end if;
  select id into v_branch_id from public.cc_branches_core where active=true and (legacy_name=v_order->>'branch' or name_en=v_order->>'branch' or code=v_order->>'branch') limit 1;
  if v_branch_id is null then raise exception 'Invalid branch'; end if;

  if jsonb_typeof(v_order->'items')<>'array' or jsonb_array_length(v_order->'items')<1 then raise exception 'Order must contain at least one item'; end if;
  if jsonb_array_length(v_order->'items')>100 then raise exception 'Too many order items'; end if;
  for v_item in select value from jsonb_array_elements(v_order->'items') loop
    v_sku:=trim(coalesce(v_item->>'sku',''));
    begin v_qty:=(v_item->>'qty')::int; exception when others then raise exception 'Invalid quantity for SKU %',v_sku; end;
    if v_qty<1 or v_qty>100 then raise exception 'Invalid quantity for SKU %',v_sku; end if;
    select m.id,m.price,m.name_en,c.name_en into v_item_id,v_base,v_name,v_category
      from public.cc_menu_items_core m join public.cc_menu_categories_core c on c.id=m.category_id
     where m.sku=v_sku and m.is_active=true limit 1;
    if v_item_id is null then raise exception 'Unknown or inactive SKU %',v_sku; end if;
    select available into v_avail from public.cc_branch_item_availability_core where branch_id=v_branch_id and item_id=v_item_id;
    if v_avail is distinct from true then raise exception 'SKU % is unavailable at branch',v_sku; end if;
    v_unit:=v_base; v_mods:='[]'::jsonb;
    if jsonb_typeof(coalesce(v_item->'modifiers','[]'::jsonb))<>'array' or jsonb_array_length(coalesce(v_item->'modifiers','[]'::jsonb))>30 then raise exception 'Invalid modifiers for SKU %',v_sku; end if;
    for v_mod in select value from jsonb_array_elements(coalesce(v_item->'modifiers','[]'::jsonb)) loop
      v_mod_name:=trim(coalesce(v_mod->>'name','')); v_delta:=null;
      select o.price_delta into v_delta from public.cc_menu_modifier_options_core o join public.cc_menu_modifier_groups_core g on g.id=o.group_id
       where g.item_id=v_item_id and g.is_active=true and o.is_active=true
         and (lower(o.name_en)=lower(v_mod_name) or lower(coalesce(o.name_ar,''))=lower(v_mod_name))
       order by o.sort_order limit 1;
      if v_delta is null then raise exception 'Unknown modifier % for SKU %',v_mod_name,v_sku; end if;
      v_unit:=v_unit+v_delta;
      v_mods:=v_mods||jsonb_build_array(v_mod||jsonb_build_object('price',v_delta));
    end loop;
    v_items:=v_items||jsonb_build_array(v_item||jsonb_build_object('name',v_name,'category',v_category,'basePrice',v_base,'unitPrice',v_unit,'modifiers',v_mods));
    v_subtotal:=v_subtotal+(v_unit*v_qty);
  end loop;
  v_final:=greatest(0,round((v_subtotal+v_fee)/250)*250);
  return v_order||jsonb_build_object('items',v_items,'subtotal',v_subtotal,'deliveryFee',v_fee,'discount',0,'discountType','none','manualDiscountPct',0,'finalTotal',v_final);
end
$$;

