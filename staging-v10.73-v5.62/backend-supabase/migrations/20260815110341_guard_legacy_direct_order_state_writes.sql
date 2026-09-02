-- Exported from the LIVE Supabase migration history.
-- Version: 20260815110341
-- Name: guard_legacy_direct_order_state_writes

create or replace function private.cc_direct_branch_value_ok(p_old text,p_new text)
returns boolean
language plpgsql
stable
security definer
set search_path to 'public','private','pg_catalog'
as $f$
begin
  if coalesce(trim(p_new),'')=coalesce(trim(p_old),'') then return true; end if;
  if private.cc_is_configured_branch(p_new) then return true; end if;
  if coalesce(trim(p_new),'')<>'' and
     coalesce((select value ? p_new from public.cc_live_state where key='cc6_branch_load'),false) and
     not coalesce((select value ? p_old from public.cc_live_state where key='cc6_branch_load'),false)
  then return true; end if;
  return false;
end
$f$;

revoke all on function private.cc_direct_branch_value_ok(text,text) from public,anon,authenticated;

create or replace function private.cc_canonicalize_waiting_internal_order(p_order jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public','private','pg_catalog'
as $f$
declare
  v_order jsonb:=coalesce(p_order,'{}'::jsonb); v_items jsonb:='[]'::jsonb;
  v_item jsonb; v_mod jsonb; v_mods jsonb; v_sku text; v_mod_name text; v_name text; v_category text;
  v_qty int; v_item_id uuid; v_branch_id uuid; v_base numeric; v_unit numeric; v_delta numeric;
  v_subtotal numeric:=0; v_fee numeric:=2000; v_discount_type text; v_discount numeric:=0; v_pct numeric:=0; v_final numeric; v_avail boolean;
begin
  if length(v_order::text)>2000000 then raise exception 'Order payload too large'; end if;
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
  v_discount_type:=lower(coalesce(v_order->>'discountType','none'));
  if v_discount_type='none' then v_discount:=0;v_pct:=0;
  elsif v_discount_type='manual' then
    begin v_pct:=coalesce((v_order->>'manualDiscountPct')::numeric,0); exception when others then raise exception 'Invalid discount percentage'; end;
    if v_pct<0 or v_pct>100 then raise exception 'Invalid discount percentage'; end if;
    v_discount:=round(v_subtotal*v_pct/100);
  else
    begin v_discount:=coalesce((v_order->>'discount')::numeric,0); exception when others then raise exception 'Invalid discount'; end;
    if v_discount<0 or v_discount>v_subtotal then raise exception 'Invalid discount'; end if;
  end if;
  v_final:=greatest(0,round((v_subtotal+v_fee-v_discount)/250)*250);
  return v_order||jsonb_build_object('items',v_items,'subtotal',v_subtotal,'deliveryFee',v_fee,'discount',v_discount,'manualDiscountPct',v_pct,'finalTotal',v_final);
end
$f$;
revoke all on function private.cc_canonicalize_waiting_internal_order(jsonb) from public,anon,authenticated;

create or replace function private.cc_guard_direct_order_state_write()
returns trigger
language plpgsql
security definer
set search_path to 'public','private','pg_catalog'
as $f$
declare
  v_old jsonb; v_new jsonb; v_out jsonb:='[]'::jsonb; v_id text; v_old_status text; v_new_status text; v_hist jsonb;
  v_branch_changed boolean; v_overlay jsonb;
begin
  if new.key<>'cc6_orders' then return new; end if;
  if current_setting('city_center.secure_order_write',true)='1' then return new; end if;
  if jsonb_typeof(old.value)<>'array' or jsonb_typeof(new.value)<>'array' then raise exception 'Invalid orders payload'; end if;
  if jsonb_array_length(old.value)<>jsonb_array_length(new.value) then raise exception 'Direct order state writes cannot add or delete orders'; end if;

  for v_old in select value from jsonb_array_elements(old.value) loop
    v_id:=v_old->>'id';
    if coalesce(v_id,'')='' then raise exception 'Order without id'; end if;
    if (select count(*) from jsonb_array_elements(new.value) x where x->>'id'=v_id)<>1 then raise exception 'Direct order state writes cannot add, delete, or duplicate orders'; end if;
    select value into v_new from jsonb_array_elements(new.value) x where x->>'id'=v_id limit 1;
    v_old_status:=lower(coalesce(v_old->>'status','waiting')); v_new_status:=lower(coalesce(v_new->>'status','waiting'));

    if v_new_status<>v_old_status then
      if v_new_status<>'cancelled' or v_old_status not in('waiting','accepted','dispatched') then
        raise exception 'Operational status changes must use the atomic order API';
      end if;
      v_hist:=case when jsonb_typeof(v_new->'statusHistory')='array' then v_new->'statusHistory' else coalesce(v_old->'statusHistory','[]'::jsonb) end;
      v_new:=v_old||jsonb_build_object('status','cancelled','cancelReason',left(coalesce(v_new->>'cancelReason','Cancelled'),200),'cancelDetails',left(coalesce(v_new->>'cancelDetails',''),500),'cancelledAt',coalesce(v_new->'cancelledAt',to_jsonb(clock_timestamp())),'statusHistory',v_hist);
    elsif v_old_status='waiting' then
      v_new:=private.cc_canonicalize_waiting_internal_order(v_new);
      v_new:=v_new||jsonb_build_object('id',v_old->'id','orderNo',v_old->'orderNo','clientRequestId',v_old->'clientRequestId','source',v_old->'source','createdAt',v_old->'createdAt','status','waiting','acceptedAt',v_old->'acceptedAt','dispatchedAt',v_old->'dispatchedAt','deliveredAt',v_old->'deliveredAt');
    elsif v_old_status='accepted' then
      if not private.cc_direct_branch_value_ok(v_old->>'branch',v_new->>'branch') or not private.cc_direct_branch_value_ok(v_old->>'primaryBranch',v_new->>'primaryBranch') or not private.cc_direct_branch_value_ok(v_old->>'autoBranch',v_new->>'autoBranch') then raise exception 'Invalid branch identity change'; end if;
      v_new:=v_old||jsonb_build_object(
        'revision',coalesce(v_new->'revision',v_old->'revision'),
        'revisionAck',coalesce(v_new->'revisionAck',v_old->'revisionAck'),
        'revisionAckAt',coalesce(v_new->'revisionAckAt',v_old->'revisionAckAt'),
        'generalNotes',coalesce(v_new->'generalNotes',v_old->'generalNotes'),
        'statusHistory',case when jsonb_typeof(v_new->'statusHistory')='array' then v_new->'statusHistory' else v_old->'statusHistory' end,
        'branch',coalesce(v_new->'branch',v_old->'branch'),'primaryBranch',coalesce(v_new->'primaryBranch',v_old->'primaryBranch'),'autoBranch',coalesce(v_new->'autoBranch',v_old->'autoBranch'),'rerouteHistory',coalesce(v_new->'rerouteHistory',v_old->'rerouteHistory'));
    else
      if not private.cc_direct_branch_value_ok(v_old->>'branch',v_new->>'branch') or not private.cc_direct_branch_value_ok(v_old->>'primaryBranch',v_new->>'primaryBranch') or not private.cc_direct_branch_value_ok(v_old->>'autoBranch',v_new->>'autoBranch') then raise exception 'Invalid branch identity change'; end if;
      v_new:=v_old||jsonb_build_object('branch',coalesce(v_new->'branch',v_old->'branch'),'primaryBranch',coalesce(v_new->'primaryBranch',v_old->'primaryBranch'),'autoBranch',coalesce(v_new->'autoBranch',v_old->'autoBranch'),'rerouteHistory',coalesce(v_new->'rerouteHistory',v_old->'rerouteHistory'));
    end if;
    v_out:=v_out||jsonb_build_array(v_new);
  end loop;
  new.value:=v_out;
  return new;
end
$f$;
revoke all on function private.cc_guard_direct_order_state_write() from public,anon,authenticated;

drop trigger if exists cc_guard_direct_order_state_write on public.cc_live_state;
create trigger cc_guard_direct_order_state_write before update of value on public.cc_live_state for each row when (old.key='cc6_orders') execute function private.cc_guard_direct_order_state_write();

-- Trusted atomic writers explicitly mark their transaction-local writes.
do $do$
declare d text;
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='cc_create_order_atomic' and p.prokind='f' limit 1;
  d:=replace(d,'begin\n  if coalesce(trim(p_client_request_id)','begin\n  perform set_config(''city_center.secure_order_write'',''1'',true);\n  if coalesce(trim(p_client_request_id)');
  execute d;
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='cc_transition_order_atomic_v2' and p.prokind='f' limit 1;
  d:=replace(d,'begin\n if p_new_status','begin\n perform set_config(''city_center.secure_order_write'',''1'',true);\n if p_new_status');
  execute d;
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='cc_transition_order_atomic' and p.prokind='f' limit 1;
  if d is not null then
    d:=replace(d,'begin\n','begin\n perform set_config(''city_center.secure_order_write'',''1'',true);\n');
    execute d;
  end if;
end $do$;

