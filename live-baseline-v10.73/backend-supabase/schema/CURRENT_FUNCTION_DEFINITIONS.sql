-- Current LIVE function definitions exported for drift review.
-- Rebuild from migrations first; use this file to compare the resulting routines.

-- private.audit_app_data_change()
CREATE OR REPLACE FUNCTION private.audit_app_data_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'private', 'public', 'pg_catalog'
AS $function$
declare
  v_headers jsonb := '{}'::jsonb;
begin
  begin
    v_headers := coalesce(current_setting('request.headers', true)::jsonb, '{}'::jsonb);
  exception when others then
    v_headers := '{}'::jsonb;
  end;

  insert into private.app_data_change_audit(operation,data_key,db_role,old_hash,new_hash,request_meta)
  values(
    tg_op,
    coalesce(new.key, old.key),
    current_user,
    case when tg_op in ('UPDATE','DELETE') then encode(digest(coalesce(old.value::text,''),'sha256'),'hex') end,
    case when tg_op in ('INSERT','UPDATE') then encode(digest(coalesce(new.value::text,''),'sha256'),'hex') end,
    jsonb_build_object(
      'origin', v_headers->>'origin',
      'referer', v_headers->>'referer',
      'user-agent', v_headers->>'user-agent'
    )
  );

  return coalesce(new,old);
end;
$function$


-- private.cc_active_order_count(p_branch_id uuid, p_now timestamp with time zone)
CREATE OR REPLACE FUNCTION private.cc_active_order_count(p_branch_id uuid, p_now timestamp with time zone)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
 select count(*)::int from public.cc_orders_core o where o.branch_id=p_branch_id and o.status in('waiting','accepted') and (o.delivery_when<>'later' or o.scheduled_at is null or o.scheduled_at-p_now <= greatest(15,coalesce(o.eta_minutes,45))*interval '1 minute')
$function$


-- private.cc_area_norm(p text)
CREATE OR REPLACE FUNCTION private.cc_area_norm(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$ select lower(pg_catalog.regexp_replace(trim(coalesce(p,'')),'\s+',' ','g')) $function$


-- private.cc_branch_id(p_name text, p_create boolean)
CREATE OR REPLACE FUNCTION private.cc_branch_id(p_name text, p_create boolean DEFAULT true)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare v uuid; v_name text:=trim(coalesce(p_name,'')); v_code text;
begin
 if v_name='' then return null; end if;
 select branch_id into v from public.cc_branch_aliases where lower(alias)=lower(v_name) limit 1;
 if v is null then select id into v from public.cc_branches_core where lower(legacy_name)=lower(v_name) limit 1; end if;
 if v is null and p_create then
   v_code:=lower(trim(both '_' from regexp_replace(v_name,'[^a-zA-Z0-9]+','_','g')));
   if v_code='' or exists(select 1 from public.cc_branches_core where code=v_code) then v_code:=null; end if;
   insert into public.cc_branches_core(legacy_name,name_en,code,active,updated_at) values(v_name,v_name,v_code,true,now()) on conflict(legacy_name) do update set active=true,updated_at=excluded.updated_at returning id into v;
 end if;
 if v is not null then insert into public.cc_branch_aliases(alias,branch_id) values(v_name,v) on conflict(alias) do update set branch_id=excluded.branch_id; end if;
 return v;
end $function$


-- private.cc_branch_open_at(p_branch_id uuid, p_at timestamp with time zone)
CREATE OR REPLACE FUNCTION private.cc_branch_open_at(p_branch_id uuid, p_at timestamp with time zone)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare lt timestamp;dow int;mins int;t record;p record;to_m int;tc_m int;po_m int;pc_m int;
begin
 lt:=p_at at time zone 'Asia/Baghdad';dow:=extract(dow from lt)::int;mins:=extract(hour from lt)::int*60+extract(minute from lt)::int;
 select enabled,(extract(hour from open_time)::int*60+extract(minute from open_time)::int) om,(extract(hour from close_time)::int*60+extract(minute from close_time)::int) cm into t from public.cc_branch_hours where branch_id=p_branch_id and day_of_week=dow;
 select enabled,(extract(hour from open_time)::int*60+extract(minute from open_time)::int) om,(extract(hour from close_time)::int*60+extract(minute from close_time)::int) cm into p from public.cc_branch_hours where branch_id=p_branch_id and day_of_week=(dow+6)%7;
 if t is null then return true;end if;
 if coalesce(t.enabled,false) then to_m:=t.om;tc_m:=t.cm;if to_m<=tc_m and mins between to_m and tc_m then return true;end if;if to_m>tc_m and mins>=to_m then return true;end if;end if;
 if p is not null and coalesce(p.enabled,false) then po_m:=p.om;pc_m:=p.cm;if po_m>pc_m and mins<=pc_m then return true;end if;end if;
 return false;
end $function$


-- private.cc_branch_route_state(p_branch_id uuid, p_at timestamp with time zone, p_check_busy boolean, p_now timestamp with time zone)
CREATE OR REPLACE FUNCTION private.cc_branch_route_state(p_branch_id uuid, p_at timestamp with time zone, p_check_busy boolean, p_now timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare b record;s record;c int;busy boolean;reason text;openv boolean;
begin
 select * into b from public.cc_branches_core where id=p_branch_id; if b is null or not b.active then return jsonb_build_object('ok',false,'reason','inactive','count',0,'max',8,'loadRatio',0);end if;
 select * into s from public.cc_branch_operating_state where branch_id=p_branch_id;c:=private.cc_active_order_count(p_branch_id,p_now);openv:=private.cc_branch_open_at(p_branch_id,p_at);
 if not coalesce(b.accepting_orders,true) or (s is not null and not coalesce(s.accepting_orders,true)) then return jsonb_build_object('ok',false,'reason','not accepting orders','count',c,'max',coalesce(s.max_active,8),'loadRatio',c::numeric/greatest(1,coalesce(s.max_active,8)));end if;
 if not openv then return jsonb_build_object('ok',false,'reason','closed','count',c,'max',coalesce(s.max_active,8),'loadRatio',c::numeric/greatest(1,coalesce(s.max_active,8)));end if;
 busy:=coalesce(s.manual_busy,false) or (coalesce(s.auto_busy,true) and c>=greatest(1,coalesce(s.max_active,8)));
 if p_check_busy and busy then reason:=case when coalesce(s.manual_busy,false) then 'marked busy' else 'busy ('||c||'/'||greatest(1,coalesce(s.max_active,8))||' active orders)' end;return jsonb_build_object('ok',false,'reason',reason,'count',c,'max',greatest(1,coalesce(s.max_active,8)),'loadRatio',c::numeric/greatest(1,coalesce(s.max_active,8)),'manualBusy',coalesce(s.manual_busy,false),'autoBusy',coalesce(s.auto_busy,true),'delayMinutes',greatest(0,coalesce(s.delay_minutes,0)));end if;
 return jsonb_build_object('ok',true,'reason','available','count',c,'max',greatest(1,coalesce(s.max_active,8)),'loadRatio',c::numeric/greatest(1,coalesce(s.max_active,8)),'manualBusy',coalesce(s.manual_busy,false),'autoBusy',coalesce(s.auto_busy,true),'delayMinutes',greatest(0,coalesce(s.delay_minutes,0)));
end $function$


-- private.cc_canonicalize_waiting_internal_order(p_order jsonb)
CREATE OR REPLACE FUNCTION private.cc_canonicalize_waiting_internal_order(p_order jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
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
$function$


-- private.cc_cleanup_expired_sessions()
CREATE OR REPLACE FUNCTION private.cc_cleanup_expired_sessions()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare v_count integer;
begin
  delete from public.cc_sessions where expires_at <= now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$function$


-- private.cc_customer_id_for_auth(p_auth_user_id uuid)
CREATE OR REPLACE FUNCTION private.cc_customer_id_for_auth(p_auth_user_id uuid)
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
  select id from public.cc_customers_core where auth_user_id=p_auth_user_id limit 1
$function$


-- private.cc_direct_branch_value_ok(p_old text, p_new text)
CREATE OR REPLACE FUNCTION private.cc_direct_branch_value_ok(p_old text, p_new text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
begin
  if coalesce(trim(p_new),'')=coalesce(trim(p_old),'') then return true; end if;
  if private.cc_is_configured_branch(p_new) then return true; end if;
  if coalesce(trim(p_new),'')<>'' and
     coalesce((select value ? p_new from public.cc_live_state where key='cc6_branch_load'),false) and
     not coalesce((select value ? p_old from public.cc_live_state where key='cc6_branch_load'),false)
  then return true; end if;
  return false;
end
$function$


-- private.cc_guard_direct_order_state_write()
CREATE OR REPLACE FUNCTION private.cc_guard_direct_order_state_write()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare
  v_old jsonb;v_new jsonb;v_out jsonb:='[]'::jsonb;v_id text;v_status text;v_role text:=coalesce(new.updated_by_role,'');
  v_allowed text[];v_notice jsonb;
begin
  if new.key<>'cc6_orders' then return new;end if;
  if current_setting('city_center.secure_order_write',true)='1' then return new;end if;
  if jsonb_typeof(old.value)<>'array' or jsonb_typeof(new.value)<>'array' then raise exception 'Invalid orders payload';end if;
  if jsonb_array_length(old.value)<>jsonb_array_length(new.value) then raise exception 'Direct order state writes cannot add or delete orders';end if;
  for v_old in select value from jsonb_array_elements(old.value) loop
    v_id:=v_old->>'id';if coalesce(v_id,'')='' then raise exception 'Order without id';end if;
    if(select count(*) from jsonb_array_elements(new.value)x where x->>'id'=v_id)<>1 then raise exception 'Direct order state writes cannot add, delete, or duplicate orders';end if;
    select value into v_new from jsonb_array_elements(new.value)x where x->>'id'=v_id limit 1;
    v_status:=lower(coalesce(v_old->>'status','waiting'));
    if lower(coalesce(v_new->>'status','waiting'))<>v_status then raise exception 'Operational status changes must use the atomic order API';end if;
    if v_status='waiting' then
      if v_role not in('Call Center Agent','Admin') then raise exception 'Only Call Center or Admin may edit a waiting order';end if;
      if v_old?'revision' and coalesce(nullif(v_old->>'revisionAck','')::boolean,false)=false and v_new->'revision' is distinct from v_old->'revision' then
        raise exception 'A previous revision is still waiting for branch approval';
      end if;
      v_new:=private.cc_canonicalize_waiting_internal_order(v_new);
      v_new:=v_new||jsonb_build_object('id',v_old->'id','orderNo',v_old->'orderNo','clientRequestId',v_old->'clientRequestId',
        'source',v_old->'source','createdAt',v_old->'createdAt','status','waiting','acceptedAt',v_old->'acceptedAt',
        'dispatchedAt',v_old->'dispatchedAt','deliveredAt',v_old->'deliveredAt');
    elsif v_status='accepted' then
      if v_role not in('Call Center Agent','Admin') then raise exception 'Only Call Center or Admin may add a note after acceptance';end if;
      v_allowed:=array['generalNotes','noteNotice','statusHistory'];
      if (v_new-v_allowed) is distinct from (v_old-v_allowed) then raise exception 'Accepted orders only allow a text note';end if;
      if coalesce(v_new->>'generalNotes','') not like coalesce(v_old->>'generalNotes','')||'%' then raise exception 'Accepted order notes may only be appended';end if;
      v_notice:=v_new->'noteNotice';
      if jsonb_typeof(v_notice)<>'object' or coalesce(trim(v_notice->>'id'),'')='' or coalesce(trim(v_notice->>'text'),'')='' then
        raise exception 'Accepted order note requires a valid acknowledgement event';
      end if;
      v_new:=v_old||jsonb_build_object('generalNotes',v_new->'generalNotes','noteNotice',v_notice,
        'statusHistory',case when jsonb_typeof(v_new->'statusHistory')='array' then v_new->'statusHistory' else v_old->'statusHistory' end);
    elsif v_role='Admin' then
      v_allowed:=array['branch','primaryBranch','autoBranch','rerouteHistory'];
      if (v_new-v_allowed) is distinct from (v_old-v_allowed) then raise exception 'Completed or dispatched orders are locked';end if;
      v_new:=v_old||jsonb_build_object('branch',coalesce(v_new->'branch',v_old->'branch'),
        'primaryBranch',coalesce(v_new->'primaryBranch',v_old->'primaryBranch'),
        'autoBranch',coalesce(v_new->'autoBranch',v_old->'autoBranch'),
        'rerouteHistory',coalesce(v_new->'rerouteHistory',v_old->'rerouteHistory'));
    elsif v_new is distinct from v_old then
      raise exception 'This order stage is locked';
    end if;
    v_out:=v_out||jsonb_build_array(v_new);
  end loop;
  new.value:=v_out;return new;
end
$function$


-- private.cc_is_configured_branch(p_name text)
CREATE OR REPLACE FUNCTION private.cc_is_configured_branch(p_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
  select exists(
    select 1
    from jsonb_array_elements_text(coalesce((select value from public.cc_live_state where key='cc6_branches'),'[]'::jsonb)) b(name)
    where lower(trim(b.name))=lower(trim(coalesce(p_name,'')))
  );
$function$


-- private.cc_materialize_shared_modifiers(p_at timestamp with time zone, p_actor_user_id uuid, p_actor_label text, p_actor_role text)
CREATE OR REPLACE FUNCTION private.cc_materialize_shared_modifiers(p_at timestamp with time zone DEFAULT now(), p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_label text DEFAULT NULL::text, p_actor_role text DEFAULT 'Admin'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare
  v_groups jsonb := '[]'::jsonb;
  v_assignments jsonb := '{}'::jsonb;
  v_root jsonb := '{}'::jsonb;
  v_item record;
  v_item_groups jsonb;
begin
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', g.code,
      'sort', g.sort_order,
      'type', g.selection_type,
      'active', g.is_active,
      'nameEn', g.name_en,
      'nameAr', coalesce(g.name_ar,''),
      'required', g.required,
      'minSelect', g.min_select,
      'maxSelect', g.max_select,
      'options', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', o.code,
          'sort', o.sort_order,
          'price', o.price_delta,
          'active', o.is_active,
          'nameEn', o.name_en,
          'nameAr', coalesce(o.name_ar,'')
        ) order by o.sort_order, o.name_en)
        from public.cc_modifier_options_shared o
        where o.group_id=g.id
      ), '[]'::jsonb)
    ) order by g.sort_order, g.name_en
  ), '[]'::jsonb)
  into v_groups
  from public.cc_modifier_groups_shared g;

  select coalesce(jsonb_object_agg(i.sku, coalesce(x.ids,'[]'::jsonb)), '{}'::jsonb)
  into v_assignments
  from public.cc_menu_items_core i
  left join lateral (
    select jsonb_agg(to_jsonb(g.code) order by l.sort_order, g.sort_order, g.name_en) as ids
    from public.cc_menu_item_modifier_groups_shared l
    join public.cc_modifier_groups_shared g on g.id=l.group_id
    where l.item_id=i.id and l.is_active
  ) x on true
  where i.legacy_present;

  v_root := jsonb_build_object(
    '__modifier_groups_version', 3,
    '__modifier_backend', 'normalized_shared_v1',
    '__modifier_groups', v_groups,
    '__modifier_assignments', v_assignments
  );

  for v_item in select id,sku from public.cc_menu_items_core where legacy_present loop
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', g.code,
        'name', g.name_en,
        'nameAr', coalesce(g.name_ar,''),
        'type', g.selection_type,
        'required', g.required,
        'minSelect', g.min_select,
        'maxSelect', g.max_select,
        'options', coalesce((
          select jsonb_agg(jsonb_build_array(o.name_en, o.price_delta) order by o.sort_order, o.name_en)
          from public.cc_modifier_options_shared o
          where o.group_id=g.id and o.is_active
        ), '[]'::jsonb)
      ) order by l.sort_order, g.sort_order, g.name_en
    ), '[]'::jsonb)
    into v_item_groups
    from public.cc_menu_item_modifier_groups_shared l
    join public.cc_modifier_groups_shared g on g.id=l.group_id
    where l.item_id=v_item.id and l.is_active and g.is_active;
    v_root := jsonb_set(v_root, array[v_item.sku], coalesce(v_item_groups,'[]'::jsonb), true);
  end loop;

  insert into public.cc_live_state(key,value,updated_at,updated_by_user_id,updated_by_label,updated_by_role)
  values('cc74_item_mods',v_root,p_at,p_actor_user_id,p_actor_label,p_actor_role)
  on conflict(key) do update set
    value=excluded.value,
    updated_at=excluded.updated_at,
    updated_by_user_id=excluded.updated_by_user_id,
    updated_by_label=excluded.updated_by_label,
    updated_by_role=excluded.updated_by_role;

  return v_root;
end $function$


-- private.cc_phone_norm(p text)
CREATE OR REPLACE FUNCTION private.cc_phone_norm(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$ select pg_catalog.regexp_replace(coalesce(p,''),'[^0-9+]','','g') $function$


-- private.cc_safe_timestamptz(p text)
CREATE OR REPLACE FUNCTION private.cc_safe_timestamptz(p text)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$ begin if p is null or trim(p)='' then return null; end if; return p::timestamptz; exception when others then return null; end $function$


-- private.cc_sync_audit_metadata(p_value jsonb)
CREATE OR REPLACE FUNCTION private.cc_sync_audit_metadata(p_value jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare e jsonb;act text;detail text;actor text;actor_clean text;ts timestamptz;branch_name text;v_sku text;bid uuid;iid uuid;uid uuid;m text[];
begin
 if jsonb_typeof(p_value)<>'array' or jsonb_array_length(p_value)=0 then return;end if;e:=p_value->0;act:=coalesce(e->>'action','');if act<>'Availability changed' then return;end if;detail:=coalesce(e->>'detail','');actor:=coalesce(e->>'user','');m:=regexp_match(detail,'^(.*) (CC-[A-Za-z0-9_-]+) (available|sold out)$');if m is null then return;end if;branch_name:=m[1];v_sku:=m[2];bid:=private.cc_branch_id(branch_name,false);select id into iid from public.cc_menu_items_core where sku=v_sku;if bid is null or iid is null then return;end if;ts:=private.cc_safe_timestamptz(e->>'time');actor_clean:=regexp_replace(actor,'\s*\([^)]*\)\s*$','','g');select id into uid from public.cc_users where full_name=actor_clean or username=actor_clean order by case when full_name=actor_clean then 0 else 1 end limit 1;update public.cc_branch_item_availability_core set changed_at=coalesce(ts,changed_at),changed_by_user_id=coalesce(uid,changed_by_user_id),changed_by_label=case when actor<>'' then actor else changed_by_label end where branch_id=bid and item_id=iid;
end $function$


-- private.cc_sync_availability(p_value jsonb, p_at timestamp with time zone, p_user uuid, p_label text)
CREATE OR REPLACE FUNCTION private.cc_sync_availability(p_value jsonb, p_at timestamp with time zone, p_user uuid, p_label text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare br record;it record;val boolean;bj jsonb;
begin
 if jsonb_typeof(p_value)<>'object' then return;end if;
 for br in select id,legacy_name from public.cc_branches_core where active loop
  bj:=p_value->br.legacy_name;
  for it in select id,sku from public.cc_menu_items_core where legacy_present loop
   begin val:=case when bj is null or jsonb_typeof(bj)<>'object' or not(bj ? it.sku) then true else coalesce((bj->>it.sku)::boolean,true) end;exception when others then val:=true;end;
   insert into public.cc_branch_item_availability_core(branch_id,item_id,available,changed_at,changed_by_user_id,changed_by_label) values(br.id,it.id,val,p_at,p_user,p_label)
   on conflict(branch_id,item_id) do update set changed_at=case when public.cc_branch_item_availability_core.available is distinct from excluded.available then excluded.changed_at else public.cc_branch_item_availability_core.changed_at end,changed_by_user_id=case when public.cc_branch_item_availability_core.available is distinct from excluded.available then coalesce(excluded.changed_by_user_id,public.cc_branch_item_availability_core.changed_by_user_id) else public.cc_branch_item_availability_core.changed_by_user_id end,changed_by_label=case when public.cc_branch_item_availability_core.available is distinct from excluded.available then coalesce(excluded.changed_by_label,public.cc_branch_item_availability_core.changed_by_label) else public.cc_branch_item_availability_core.changed_by_label end,available=excluded.available;
  end loop;
 end loop;
end $function$


-- private.cc_sync_branch_load(p_value jsonb, p_at timestamp with time zone, p_user uuid, p_label text)
CREATE OR REPLACE FUNCTION private.cc_sync_branch_load(p_value jsonb, p_at timestamp with time zone, p_user uuid, p_label text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare e record; b uuid; x jsonb;
begin
 if jsonb_typeof(p_value)<>'object' then return; end if;
 for e in select key,value from jsonb_each(p_value) loop
   b:=private.cc_branch_id(e.key,true); x:=e.value;
   insert into public.cc_branch_operating_state(branch_id,manual_busy,auto_busy,max_active,delay_minutes,accepting_orders,updated_at,updated_by_user_id,updated_by_label)
   values(b,coalesce((x->>'manualBusy')::boolean,false),coalesce((x->>'autoBusy')::boolean,true),greatest(1,least(99,coalesce(nullif(x->>'maxActive','')::int,8))),greatest(0,least(180,coalesce(nullif(x->>'delayMinutes','')::int,0))),coalesce((x->>'acceptingOrders')::boolean,true),p_at,p_user,p_label)
   on conflict(branch_id) do update set manual_busy=excluded.manual_busy,auto_busy=excluded.auto_busy,max_active=excluded.max_active,delay_minutes=excluded.delay_minutes,accepting_orders=excluded.accepting_orders,updated_at=excluded.updated_at,updated_by_user_id=coalesce(excluded.updated_by_user_id,public.cc_branch_operating_state.updated_by_user_id),updated_by_label=coalesce(excluded.updated_by_label,public.cc_branch_operating_state.updated_by_label);
   update public.cc_branches_core set accepting_orders=coalesce((x->>'acceptingOrders')::boolean,true),updated_at=p_at where id=b;
 end loop;
end $function$


-- private.cc_sync_branches(p_value jsonb, p_at timestamp with time zone)
CREATE OR REPLACE FUNCTION private.cc_sync_branches(p_value jsonb, p_at timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare e jsonb; n text; b uuid; present uuid[]:=array[]::uuid[];
begin
 if jsonb_typeof(p_value)<>'array' then return; end if;
 for e in select value from jsonb_array_elements(p_value) loop
   n:=trim(both '"' from e::text); if n='' then continue; end if; b:=private.cc_branch_id(n,true);
   update public.cc_branches_core set active=true,legacy_name=n,name_en=case when coalesce(name_en,'')='' then n else name_en end,updated_at=p_at where id=b;
   insert into public.cc_branch_aliases(alias,branch_id) values(n,b) on conflict(alias) do update set branch_id=excluded.branch_id;
   present:=array_append(present,b);
 end loop;
 update public.cc_branches_core set active=false,updated_at=p_at where active=true and not(id=any(present));
end $function$


-- private.cc_sync_categories(p_value jsonb, p_at timestamp with time zone)
CREATE OR REPLACE FUNCTION private.cc_sync_categories(p_value jsonb, p_at timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare e jsonb; n text; i int:=0;
begin
 if jsonb_typeof(p_value)<>'array' then return; end if; update public.cc_menu_categories_core set legacy_present=false,is_active=false,updated_at=p_at where legacy_present;
 for e in select value from jsonb_array_elements(p_value) loop i:=i+1;n:=trim(both '"' from e::text);if n='' then continue;end if;insert into public.cc_menu_categories_core(legacy_name,name_en,sort_order,is_active,legacy_present,updated_at) values(n,n,i,true,true,p_at) on conflict(legacy_name) do update set sort_order=excluded.sort_order,is_active=true,legacy_present=true,updated_at=excluded.updated_at; end loop;
end $function$


-- private.cc_sync_customers(p_value jsonb, p_at timestamp with time zone)
CREATE OR REPLACE FUNCTION private.cc_sync_customers(p_value jsonb, p_at timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare e record; c jsonb; cid uuid; ph text; norm text; a jsonb; ord int; aid text; lat double precision; lon double precision;
begin
 if jsonb_typeof(p_value)<>'object' then return; end if;
 update public.cc_customers_core set legacy_present=false,updated_at=p_at where legacy_present;
 for e in select key,value from jsonb_each(p_value) loop
   c:=e.value; ph:=coalesce(nullif(c->>'phone',''),e.key); norm:=private.cc_phone_norm(ph); if norm='' then continue; end if;
   insert into public.cc_customers_core(normalized_phone,phone,first_name,last_name,notes,vip,blacklist,blacklist_reason_type,blacklist_reason,allergy,allergy_type,allergy_details,allergy_notes,legacy_present,updated_at,legacy_payload)
   values(norm,ph,coalesce(c->>'firstName',''),coalesce(c->>'lastName',''),coalesce(c->>'notes',''),coalesce((c->>'vip')::boolean,false),coalesce((c->>'blacklist')::boolean,false),coalesce(c->>'blacklistReasonType',''),coalesce(c->>'blacklistReason',''),coalesce((c->>'allergy')::boolean,false),coalesce(c->>'allergyType',''),coalesce(c->>'allergyDetails',c->>'allergyOtherDetails',''),coalesce(c->>'allergyNotes',''),true,p_at,c)
   on conflict(normalized_phone) do update set phone=excluded.phone,first_name=excluded.first_name,last_name=excluded.last_name,notes=excluded.notes,vip=excluded.vip,blacklist=excluded.blacklist,blacklist_reason_type=excluded.blacklist_reason_type,blacklist_reason=excluded.blacklist_reason,allergy=excluded.allergy,allergy_type=excluded.allergy_type,allergy_details=excluded.allergy_details,allergy_notes=excluded.allergy_notes,legacy_present=true,updated_at=excluded.updated_at,legacy_payload=excluded.legacy_payload returning id into cid;
   update public.cc_customer_addresses_core set is_active=false,updated_at=p_at where customer_id=cid and is_active; ord:=0;
   for a in select value from jsonb_array_elements(case when jsonb_typeof(c->'addresses')='array' then c->'addresses' else '[]'::jsonb end) loop
     ord:=ord+1; aid:=coalesce(nullif(a->>'id',''),'legacy-'||ord::text); begin lat:=nullif(a->>'latitude','')::double precision; exception when others then lat:=null; end; begin lon:=nullif(a->>'longitude','')::double precision; exception when others then lon:=null; end;
     insert into public.cc_customer_addresses_core(customer_id,legacy_address_id,label,city,area,street,details,latitude,longitude,map_place_id,location_source,is_active,sort_order,updated_at,legacy_payload)
     values(cid,aid,coalesce(a->>'label',''),coalesce(nullif(a->>'city',''),'Baghdad'),coalesce(a->>'area',''),coalesce(a->>'street',''),coalesce(a->>'details',''),lat,lon,a->>'mapPlaceId',a->>'locationSource',true,ord,p_at,a)
     on conflict(customer_id,legacy_address_id) do update set label=excluded.label,city=excluded.city,area=excluded.area,street=excluded.street,details=excluded.details,latitude=coalesce(excluded.latitude,public.cc_customer_addresses_core.latitude),longitude=coalesce(excluded.longitude,public.cc_customer_addresses_core.longitude),map_place_id=coalesce(excluded.map_place_id,public.cc_customer_addresses_core.map_place_id),location_source=coalesce(excluded.location_source,public.cc_customer_addresses_core.location_source),is_active=true,sort_order=excluded.sort_order,updated_at=excluded.updated_at,legacy_payload=excluded.legacy_payload;
   end loop;
 end loop;
end $function$


-- private.cc_sync_hours(p_value jsonb, p_at timestamp with time zone)
CREATE OR REPLACE FUNCTION private.cc_sync_hours(p_value jsonb, p_at timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare br record; j jsonb; d int; names text[]:=array['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']; dj jsonb; op time; cl time; en boolean;
begin
 for br in select id,legacy_name from public.cc_branches_core where active loop
   j:=case when jsonb_typeof(p_value)='object' then p_value->br.legacy_name else null end;
   for d in 0..6 loop
     if j is null or j='null'::jsonb or jsonb_typeof(j)<>'object' then en:=true;op:='00:00';cl:='23:59';
     elsif j ? 'open' then begin op:=coalesce(nullif(j->>'open','')::time,'00:00');cl:=coalesce(nullif(j->>'close','')::time,'23:59'); exception when others then op:='00:00';cl:='23:59'; end; en:=true;
     else dj:=j->names[d+1]; if dj is null or jsonb_typeof(dj)<>'object' then en:=true;op:='00:00';cl:='23:59'; else en:=coalesce((dj->>'enabled')::boolean,true); begin op:=coalesce(nullif(dj->>'open','')::time,'00:00');cl:=coalesce(nullif(dj->>'close','')::time,'23:59'); exception when others then op:='00:00';cl:='23:59'; end; end if; end if;
     insert into public.cc_branch_hours(branch_id,day_of_week,enabled,open_time,close_time,updated_at) values(br.id,d,en,op,cl,p_at) on conflict(branch_id,day_of_week) do update set enabled=excluded.enabled,open_time=excluded.open_time,close_time=excluded.close_time,updated_at=excluded.updated_at;
   end loop;
 end loop;
end $function$


-- private.cc_sync_layout(p_value jsonb, p_at timestamp with time zone)
CREATE OR REPLACE FUNCTION private.cc_sync_layout(p_value jsonb, p_at timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$ declare e record;p int;begin if jsonb_typeof(p_value)<>'object' then return;end if;for e in select key,value from jsonb_each(p_value) loop begin p:=nullif(e.value->>'pos','')::int;exception when others then p:=null;end;if p is not null then update public.cc_menu_items_core set sort_order=p,updated_at=p_at where sku=e.key;end if;end loop;end $function$


-- private.cc_sync_menu(p_value jsonb, p_at timestamp with time zone)
CREATE OR REPLACE FUNCTION private.cc_sync_menu(p_value jsonb, p_at timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare j jsonb;cat text;catid uuid;v_sku text;idx int:=0;pos int;activev boolean;
begin
 if jsonb_typeof(p_value)<>'array' then return;end if;update public.cc_menu_items_core set legacy_present=false,is_active=false,updated_at=p_at where legacy_present;
 for j in select value from jsonb_array_elements(p_value) loop
  idx:=idx+1;v_sku:=trim(coalesce(j->>'sku',''));if v_sku='' then continue;end if;cat:=coalesce(nullif(j->>'category',''),'Uncategorized');
  insert into public.cc_menu_categories_core(legacy_name,name_en,sort_order,is_active,legacy_present,updated_at) values(cat,cat,999,true,true,p_at) on conflict(legacy_name) do update set is_active=true,legacy_present=true,updated_at=excluded.updated_at;select id into catid from public.cc_menu_categories_core where legacy_name=cat;
  begin select nullif((select value from public.cc_live_state where key='cc6_layout')->v_sku->>'pos','')::int into pos;exception when others then pos:=null;end;begin activev:=coalesce((j->>'active')::boolean,true);exception when others then activev:=true;end;
  insert into public.cc_menu_items_core(sku,category_id,name_en,name_ar,description_en,description_ar,price,image_url,allow_item_notes,sort_order,is_active,legacy_present,updated_at,legacy_payload) values(v_sku,catid,coalesce(j->>'nameEn',j->>'name',v_sku),j->>'nameAr',j->>'descriptionEn',j->>'descriptionAr',greatest(0,coalesce(nullif(j->>'price','')::numeric,0)),j->>'imageUrl',true,coalesce(pos,idx),activev,true,p_at,j)
  on conflict on constraint cc_menu_items_core_sku_key do update set category_id=excluded.category_id,name_en=excluded.name_en,name_ar=coalesce(excluded.name_ar,public.cc_menu_items_core.name_ar),description_en=coalesce(excluded.description_en,public.cc_menu_items_core.description_en),description_ar=coalesce(excluded.description_ar,public.cc_menu_items_core.description_ar),price=excluded.price,image_url=coalesce(excluded.image_url,public.cc_menu_items_core.image_url),sort_order=excluded.sort_order,is_active=excluded.is_active,legacy_present=true,updated_at=excluded.updated_at,legacy_payload=excluded.legacy_payload;
 end loop;
end $function$


-- private.cc_sync_modifiers(p_value jsonb, p_at timestamp with time zone)
CREATE OR REPLACE FUNCTION private.cc_sync_modifiers(p_value jsonb, p_at timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare e record; item uuid; g jsonb; go int; gid uuid; o jsonb; oo int; typ text; req boolean; pd numeric;
begin
 if jsonb_typeof(p_value)<>'object' then return; end if;
 for e in select key,value from jsonb_each(p_value) loop
  select id into item from public.cc_menu_items_core where sku=e.key;if item is null then continue;end if;update public.cc_menu_modifier_groups_core set is_active=false,updated_at=p_at where item_id=item;go:=0;
  for g in select value from jsonb_array_elements(case when jsonb_typeof(e.value)='array' then e.value else '[]'::jsonb end) loop
   go:=go+1;typ:=case when lower(coalesce(g->>'type','multi'))='single' then 'single' else 'multi' end;begin req:=coalesce((g->>'required')::boolean,false);exception when others then req:=false;end;
   insert into public.cc_menu_modifier_groups_core(item_id,sort_order,name_en,name_ar,selection_type,required,min_select,max_select,is_active,updated_at,legacy_payload) values(item,go,coalesce(g->>'name','Options'),g->>'nameAr',typ,req,case when req then 1 else 0 end,case when typ='single' then 1 else 99 end,true,p_at,g) on conflict(item_id,sort_order) do update set name_en=excluded.name_en,name_ar=coalesce(excluded.name_ar,public.cc_menu_modifier_groups_core.name_ar),selection_type=excluded.selection_type,required=excluded.required,min_select=excluded.min_select,max_select=excluded.max_select,is_active=true,updated_at=excluded.updated_at,legacy_payload=excluded.legacy_payload;
   select id into gid from public.cc_menu_modifier_groups_core where item_id=item and sort_order=go;update public.cc_menu_modifier_options_core set is_active=false,updated_at=p_at where group_id=gid;oo:=0;
   for o in select value from jsonb_array_elements(case when jsonb_typeof(g->'options')='array' then g->'options' else '[]'::jsonb end) loop
    oo:=oo+1;begin pd:=coalesce(nullif(o->>1,'')::numeric,0);exception when others then pd:=0;end;
    insert into public.cc_menu_modifier_options_core(group_id,sort_order,name_en,price_delta,is_active,updated_at,legacy_payload) values(gid,oo,coalesce(o->>0,'Option'),pd,true,p_at,o) on conflict(group_id,sort_order) do update set name_en=excluded.name_en,price_delta=excluded.price_delta,is_active=true,updated_at=excluded.updated_at,legacy_payload=excluded.legacy_payload;
   end loop;
  end loop;
 end loop;
end $function$


-- private.cc_sync_orders(p_value jsonb, p_at timestamp with time zone)
CREATE OR REPLACE FUNCTION private.cc_sync_orders(p_value jsonb, p_at timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare j jsonb;oid bigint;ono bigint;ph text;norm text;cid uuid;aid uuid;pb uuid;ab uuid;bb uuid;rid uuid;src text;st text;item jsonb;ln int;v_sku text;mid uuid;hist jsonb;en int;atxt text;q int;bp numeric;up numeric;subv numeric;feev numeric;discv numeric;totalv numeric;mdp numeric;etab int;bd int;eta int;
begin
 if jsonb_typeof(p_value)<>'array' then return;end if;
 for j in select value from jsonb_array_elements(p_value) loop
  begin oid:=coalesce(nullif(j->>'id','')::numeric::bigint,nullif(j->>'orderNo','')::numeric::bigint);exception when others then oid:=null;end;if oid is null then continue;end if;begin ono:=coalesce(nullif(j->>'orderNo','')::numeric::bigint,oid);exception when others then ono:=oid;end;
  ph:=coalesce(j->>'phone','');norm:=private.cc_phone_norm(ph);cid:=null;if norm<>'' then select c.id into cid from public.cc_customers_core c where c.normalized_phone=norm;if cid is null then insert into public.cc_customers_core(normalized_phone,phone,first_name,last_name,legacy_present,updated_at,legacy_payload) values(norm,ph,coalesce(j->>'firstName',''),coalesce(j->>'lastName',''),true,p_at,'{}') on conflict on constraint cc_customers_core_normalized_phone_key do update set phone=excluded.phone,updated_at=excluded.updated_at;select c.id into cid from public.cc_customers_core c where c.normalized_phone=norm;end if;end if;
  aid:=null;if cid is not null and coalesce(j->'address'->>'id','')<>'' then select a.id into aid from public.cc_customer_addresses_core a where a.customer_id=cid and a.legacy_address_id=j->'address'->>'id' limit 1;end if;
  pb:=private.cc_branch_id(j->>'primaryBranch',false);ab:=private.cc_branch_id(j->>'autoBranch',false);bb:=private.cc_branch_id(j->>'branch',false);rid:=null;if coalesce(j->>'zoneId','')<>'' then select r.id into rid from public.cc_area_routes_core r where r.legacy_id=j->>'zoneId' limit 1;end if;if rid is null then select r.id into rid from public.cc_area_routes_core r where r.normalized_area=private.cc_area_norm(j->'address'->>'area') limit 1;end if;
  src:=coalesce(nullif(j->>'source',''),'call_center');if not exists(select 1 from public.cc_order_channels ch where ch.code=src and ch.active) then src:='call_center';end if;st:=lower(coalesce(j->>'status','waiting'));if st not in('waiting','accepted','dispatched','delivered','cancelled') then st:='waiting';end if;
  begin subv:=coalesce(nullif(j->>'subtotal','')::numeric,0);exception when others then subv:=0;end;begin feev:=coalesce(nullif(j->>'deliveryFee','')::numeric,0);exception when others then feev:=0;end;begin discv:=coalesce(nullif(j->>'discount','')::numeric,0);exception when others then discv:=0;end;begin totalv:=coalesce(nullif(j->>'finalTotal','')::numeric,0);exception when others then totalv:=0;end;begin mdp:=coalesce(nullif(j->>'manualDiscountPct','')::numeric,0);exception when others then mdp:=0;end;begin etab:=nullif(j->>'etaBase','')::int;exception when others then etab:=null;end;begin bd:=coalesce(nullif(j->>'branchDelayMinutes','')::int,0);exception when others then bd:=0;end;begin eta:=nullif(j->>'eta','')::int;exception when others then eta:=null;end;
  insert into public.cc_orders_core(id,order_no,client_request_id,source_code,customer_id,phone_snapshot,first_name_snapshot,last_name_snapshot,address_id,address_snapshot,primary_branch_id,auto_branch_id,branch_id,area_route_id,status,delivery_when,scheduled_at,created_at,branch_received_at,accepted_at,dispatched_at,delivered_at,cancelled_at,subtotal,delivery_fee,discount,final_total,discount_type,manual_discount_pct,payment,cash_change,eta_base_minutes,branch_delay_minutes,eta_minutes,customer_notes,general_notes,customer_flags_snapshot,reroute_reason,reroute_history,override_reason,cancel_reason,cancel_details,revision,updated_at,legacy_payload)
  values(oid,ono,j->>'clientRequestId',src,cid,ph,coalesce(j->>'firstName',''),coalesce(j->>'lastName',''),aid,coalesce(j->'address','{}'),pb,ab,bb,rid,st,case when j->>'deliveryWhen'='later' then 'later' else 'now' end,private.cc_safe_timestamptz(j->>'scheduledAt'),coalesce(private.cc_safe_timestamptz(j->>'createdAt'),p_at),private.cc_safe_timestamptz(j->>'branchReceivedAt'),private.cc_safe_timestamptz(j->>'acceptedAt'),private.cc_safe_timestamptz(j->>'dispatchedAt'),private.cc_safe_timestamptz(j->>'deliveredAt'),case when st='cancelled' then coalesce(private.cc_safe_timestamptz(j->>'cancelledAt'),p_at) else null end,subv,feev,discv,totalv,j->>'discountType',mdp,j->>'payment',j->>'cashChange',etab,bd,eta,coalesce(j->>'customerNotes',''),coalesce(j->>'generalNotes',''),coalesce(j->'customerFlags','{}'),coalesce(j->>'rerouteReason',''),coalesce(j->'rerouteHistory','[]'),coalesce(j->>'overrideReason',''),coalesce(j->>'cancelReason',''),coalesce(j->>'cancelDetails',''),j->'revision',p_at,j)
  on conflict(id) do update set order_no=excluded.order_no,client_request_id=coalesce(excluded.client_request_id,public.cc_orders_core.client_request_id),source_code=excluded.source_code,customer_id=coalesce(excluded.customer_id,public.cc_orders_core.customer_id),phone_snapshot=excluded.phone_snapshot,first_name_snapshot=excluded.first_name_snapshot,last_name_snapshot=excluded.last_name_snapshot,address_id=coalesce(excluded.address_id,public.cc_orders_core.address_id),address_snapshot=excluded.address_snapshot,primary_branch_id=excluded.primary_branch_id,auto_branch_id=excluded.auto_branch_id,branch_id=excluded.branch_id,area_route_id=excluded.area_route_id,status=excluded.status,delivery_when=excluded.delivery_when,scheduled_at=excluded.scheduled_at,created_at=excluded.created_at,branch_received_at=excluded.branch_received_at,accepted_at=excluded.accepted_at,dispatched_at=excluded.dispatched_at,delivered_at=excluded.delivered_at,cancelled_at=excluded.cancelled_at,subtotal=excluded.subtotal,delivery_fee=excluded.delivery_fee,discount=excluded.discount,final_total=excluded.final_total,discount_type=excluded.discount_type,manual_discount_pct=excluded.manual_discount_pct,payment=excluded.payment,cash_change=excluded.cash_change,eta_base_minutes=excluded.eta_base_minutes,branch_delay_minutes=excluded.branch_delay_minutes,eta_minutes=excluded.eta_minutes,customer_notes=excluded.customer_notes,general_notes=excluded.general_notes,customer_flags_snapshot=excluded.customer_flags_snapshot,reroute_reason=excluded.reroute_reason,reroute_history=excluded.reroute_history,override_reason=excluded.override_reason,cancel_reason=excluded.cancel_reason,cancel_details=excluded.cancel_details,revision=excluded.revision,updated_at=excluded.updated_at,legacy_payload=excluded.legacy_payload;
  ln:=0;for item in select value from jsonb_array_elements(case when jsonb_typeof(j->'items')='array' then j->'items' else '[]'::jsonb end) loop ln:=ln+1;v_sku:=coalesce(item->>'sku','');select mi.id into mid from public.cc_menu_items_core mi where mi.sku=v_sku;begin q:=greatest(1,coalesce(nullif(item->>'qty','')::int,1));exception when others then q:=1;end;begin bp:=coalesce(nullif(item->>'basePrice','')::numeric,0);exception when others then bp:=0;end;begin up:=coalesce(nullif(item->>'unitPrice','')::numeric,0);exception when others then up:=0;end;insert into public.cc_order_items_core(order_id,line_no,menu_item_id,sku,name_snapshot,category_snapshot,quantity,base_price,unit_price,line_total,item_note,modifiers_snapshot,legacy_payload) values(oid,ln,mid,v_sku,coalesce(item->>'name',''),coalesce(item->>'category',''),q,bp,up,q*up,coalesce(item->>'note',''),coalesce(item->'modifiers','[]'),item) on conflict(order_id,line_no) do update set menu_item_id=excluded.menu_item_id,sku=excluded.sku,name_snapshot=excluded.name_snapshot,category_snapshot=excluded.category_snapshot,quantity=excluded.quantity,base_price=excluded.base_price,unit_price=excluded.unit_price,line_total=excluded.line_total,item_note=excluded.item_note,modifiers_snapshot=excluded.modifiers_snapshot,legacy_payload=excluded.legacy_payload;end loop;delete from public.cc_order_items_core where order_id=oid and line_no>ln;
  en:=0;for hist in select value from jsonb_array_elements(case when jsonb_typeof(j->'statusHistory')='array' then j->'statusHistory' else '[]'::jsonb end) loop en:=en+1;atxt:=coalesce(hist->>'status','');insert into public.cc_order_status_events_core(order_id,event_no,status_text,occurred_at,actor_label,legacy_payload) values(oid,en,atxt,private.cc_safe_timestamptz(hist->>'at'),hist->>'by',hist) on conflict(order_id,event_no) do update set status_text=excluded.status_text,occurred_at=excluded.occurred_at,actor_label=excluded.actor_label,legacy_payload=excluded.legacy_payload;end loop;delete from public.cc_order_status_events_core where order_id=oid and event_no>en;
 end loop;
end $function$


-- private.cc_sync_routes(p_value jsonb, p_at timestamp with time zone)
CREATE OR REPLACE FUNCTION private.cc_sync_routes(p_value jsonb, p_at timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare j jsonb;norm text;bid uuid;rid uuid;b jsonb;bname text;rankv int;fee numeric;eta int;
begin
 if jsonb_typeof(p_value)<>'array' then return;end if;update public.cc_area_routes_core set active=false,updated_at=p_at where active;
 for j in select value from jsonb_array_elements(p_value) loop
  norm:=private.cc_area_norm(coalesce(j->>'area',j->>'name',''));if norm='' then continue;end if;bid:=private.cc_branch_id(j->>'branch',true);if bid is null then continue;end if;
  begin fee:=greatest(0,coalesce(nullif(j->>'fee','')::numeric,0));exception when others then fee:=0;end;begin eta:=greatest(1,least(360,coalesce(nullif(j->>'eta','')::int,45)));exception when others then eta:=45;end;
  insert into public.cc_area_routes_core(legacy_id,city,area,normalized_area,primary_branch_id,delivery_fee,base_eta_minutes,backup_mode,active,updated_at,legacy_payload) values(j->>'id',coalesce(nullif(j->>'city',''),'Baghdad'),coalesce(j->>'area',j->>'name'),norm,bid,fee,eta,case when lower(coalesce(j->>'backupMode','auto'))='manual' then 'manual' else 'auto' end,true,p_at,j) on conflict(normalized_area) do update set legacy_id=coalesce(excluded.legacy_id,public.cc_area_routes_core.legacy_id),city=excluded.city,area=excluded.area,primary_branch_id=excluded.primary_branch_id,delivery_fee=excluded.delivery_fee,base_eta_minutes=excluded.base_eta_minutes,backup_mode=excluded.backup_mode,active=true,updated_at=excluded.updated_at,legacy_payload=excluded.legacy_payload;
  select id into rid from public.cc_area_routes_core where normalized_area=norm;delete from public.cc_area_route_backups_core where route_id=rid;
  for b in select value from jsonb_array_elements(case when jsonb_typeof(j->'backups')='array' then j->'backups' else '[]'::jsonb end) loop
   if jsonb_typeof(b)='string' then bname:=trim(both '"' from b::text);rankv:=999;else bname:=b->>'branch';begin rankv:=greatest(1,coalesce(nullif(b->>'rank','')::int,999));exception when others then rankv:=999;end;end if;bid:=private.cc_branch_id(bname,true);if bid is not null then insert into public.cc_area_route_backups_core(route_id,branch_id,rank,active) values(rid,bid,rankv,true) on conflict(route_id,branch_id) do update set rank=excluded.rank,active=true;end if;
  end loop;
 end loop;
end $function$


-- private.legacy_create_session(p_user_id uuid, p_token_hash text, p_hours integer)
CREATE OR REPLACE FUNCTION private.legacy_create_session(p_user_id uuid, p_token_hash text, p_hours integer DEFAULT 12)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'private', 'pg_catalog'
AS $function$
declare v_exp timestamptz;
begin
  if p_hours < 1 or p_hours > 168 then raise exception 'invalid session duration'; end if;
  v_exp := now() + make_interval(hours => p_hours);
  delete from private.legacy_app_sessions where expires_at <= now();
  insert into private.legacy_app_sessions(token_hash,user_id,expires_at) values(p_token_hash,p_user_id,v_exp);
  return v_exp;
end $function$


-- private.legacy_delete_session(p_token_hash text)
CREATE OR REPLACE FUNCTION private.legacy_delete_session(p_token_hash text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'private', 'pg_catalog'
AS $function$ delete from private.legacy_app_sessions where token_hash=p_token_hash; $function$


-- private.legacy_session_user(p_token_hash text)
CREATE OR REPLACE FUNCTION private.legacy_session_user(p_token_hash text)
 RETURNS TABLE(user_id uuid, username text, role text, branches jsonb, first_name text, last_name text, expires_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'private', 'pg_catalog'
AS $function$
begin
  update private.legacy_app_sessions s set last_seen_at=now()
  where s.token_hash=p_token_hash and s.expires_at>now();
  return query
  select u.id,u.username,u.role,u.branches,u.first_name,u.last_name,s.expires_at
  from private.legacy_app_sessions s
  join private.legacy_app_users u on u.id=s.user_id
  where s.token_hash=p_token_hash and s.expires_at>now() and u.active
  limit 1;
end $function$


-- private.legacy_verify_password(p_username text, p_password text)
CREATE OR REPLACE FUNCTION private.legacy_verify_password(p_username text, p_password text)
 RETURNS TABLE(user_id uuid, username text, role text, branches jsonb, first_name text, last_name text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'private', 'extensions', 'pg_catalog'
AS $function$
  select u.id, u.username, u.role, u.branches, u.first_name, u.last_name
  from private.legacy_app_users u
  where u.username = lower(trim(p_username))
    and u.active
    and extensions.crypt(p_password, u.password_hash) = u.password_hash
  limit 1;
$function$


-- public.cc_ack_order_event_atomic_v1(p_order_id text, p_event_kind text, p_event_id text, p_actor_branch text, p_actor_user_id uuid, p_actor_label text, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_ack_order_event_atomic_v1(p_order_id text, p_event_kind text, p_event_id text, p_actor_branch text, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_label text DEFAULT NULL::text, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare
  v_orders jsonb;
  v_order jsonb;
  v_idx integer;
  v_current_event_id text;
  v_now timestamptz := clock_timestamp();
  v_history jsonb;
  v_revision jsonb;
  v_snapshot jsonb;
  v_key text;
  v_changed boolean := true;
begin
  perform set_config('statement_timeout', '5s', true);
  perform set_config('city_center.secure_order_write', '1', true);
  if p_event_kind not in ('revision', 'note', 'cancel') then raise exception 'invalid event kind'; end if;
  if coalesce(trim(p_event_id), '') = '' then raise exception 'event id is required'; end if;

  select value into v_orders from public.cc_live_state where key = 'cc6_orders' for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id limit 1;
  if v_order is null then raise exception 'order not found'; end if;
  if coalesce(v_order ->> 'branch', '') <> coalesce(p_actor_branch, '') then raise exception 'order belongs to another branch'; end if;

  if p_event_kind = 'revision' then
    v_current_event_id := coalesce(v_order #>> '{revision,eventId}', v_order #>> '{revision,id}', v_order #>> '{revision,at}', '');
  elsif p_event_kind = 'note' then
    v_current_event_id := coalesce(v_order #>> '{noteNotice,id}', v_order #>> '{noteNotice,at}', '');
  else
    v_current_event_id := coalesce(v_order ->> 'cancelNoticeAt', '');
  end if;
  if v_current_event_id <> p_event_id then raise exception 'a newer order event is available'; end if;

  if exists (select 1 from public.cc_order_event_acks where event_id = p_event_id and branch = p_actor_branch and event_kind = p_event_kind) then
    return jsonb_build_object('changed', false, 'order', v_order, 'updatedAt', (select updated_at from public.cc_live_state where key = 'cc6_orders'));
  end if;

  v_history := case when jsonb_typeof(v_order -> 'statusHistory') = 'array' then v_order -> 'statusHistory' else '[]'::jsonb end;
  if p_event_kind = 'revision' then
    if jsonb_typeof(v_order -> 'revisionAck') = 'boolean'
       and (v_order ->> 'revisionAck')::boolean then
      v_changed := false;
    end if;
    v_revision := coalesce(v_order -> 'revision', '{}'::jsonb);
    v_snapshot := v_revision -> 'snapshot';
    v_order := jsonb_set(v_order, '{revisionAck}', 'true'::jsonb, true);
    v_order := jsonb_set(v_order, '{revisionAckAt}', to_jsonb(v_now), true);
    if jsonb_typeof(v_snapshot) = 'object' then
      foreach v_key in array array['address','items','generalNotes','zoneId','primaryBranch','autoBranch','branch','deviceHealthAware','rerouteReason','overrideReason','branchOverride','deliveryFee','subtotal','discount','discountType','manualDiscountPct','finalTotal','payment','cashChange','deliveryWhen','scheduledAt','etaBase','branchDelayMinutes','eta'] loop
        if v_snapshot ? v_key then v_order := jsonb_set(v_order, array[v_key], v_snapshot -> v_key, true);
        else v_order := v_order - v_key;
        end if;
      end loop;
      v_revision := v_revision || jsonb_build_object('materializedAt', v_now, 'materializedBy', coalesce(p_actor_label, p_actor_role, 'Branch Manager'));
      v_order := jsonb_set(v_order, '{revision}', v_revision, true);
    end if;
    if v_changed then v_history := v_history || jsonb_build_array(jsonb_build_object('status', 'revision approved by branch', 'at', v_now, 'by', coalesce(p_actor_label, p_actor_role, 'Branch Manager'), 'eventId', p_event_id)); end if;
  elsif p_event_kind = 'note' then
    v_history := v_history || jsonb_build_array(jsonb_build_object('status', 'note acknowledged:' || p_event_id, 'at', v_now, 'by', coalesce(p_actor_label, p_actor_role, 'Branch Manager'), 'eventId', p_event_id));
  else
    v_history := v_history || jsonb_build_array(jsonb_build_object('status', 'cancellation notification acknowledged', 'at', v_now, 'by', coalesce(p_actor_label, p_actor_role, 'Branch Manager'), 'eventId', p_event_id));
  end if;
  v_order := jsonb_set(v_order, '{statusHistory}', v_history, true);
  v_orders := jsonb_set(v_orders, array[v_idx::text], v_order, false);

  update public.cc_live_state
     set value = v_orders,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor_label,
         updated_by_role = p_actor_role
   where key = 'cc6_orders';
  insert into public.cc_order_event_acks(event_id, order_id, branch, event_kind, acknowledged_at, acknowledged_by_user_id, acknowledged_by_label)
  values (p_event_id, p_order_id, p_actor_branch, p_event_kind, v_now, p_actor_user_id, p_actor_label)
  on conflict (event_id, branch, event_kind) do nothing;

  return jsonb_build_object('changed', v_changed, 'order', v_order, 'updatedAt', v_now);
end
$function$


-- public.cc_ack_order_event_atomic_v2(p_order_id text, p_event_kind text, p_event_id text, p_actor_branch text, p_actor_user_id uuid, p_actor_label text, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_ack_order_event_atomic_v2(p_order_id text, p_event_kind text, p_event_id text, p_actor_branch text, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_label text DEFAULT NULL::text, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_orders jsonb;
  v_order jsonb;
  v_idx integer;
  v_current_event_id text;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_history jsonb;
  v_revision jsonb;
  v_snapshot jsonb;
  v_key text;
  v_already_acknowledged boolean := false;
  v_changed boolean := true;
begin
  perform pg_catalog.set_config('statement_timeout', '5s', true);
  perform pg_catalog.set_config('city_center.secure_order_write', '1', true);
  if coalesce(p_actor_role, '') not in ('Branch Manager', 'Admin') then
    raise exception 'branch permission required';
  end if;
  if p_event_kind not in ('revision', 'note', 'cancel') then raise exception 'invalid event kind'; end if;
  if coalesce(pg_catalog.btrim(p_event_id), '') = '' then raise exception 'event id is required'; end if;

  select value into v_orders
    from public.cc_live_state
   where key = 'cc6_orders'
   for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from pg_catalog.jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id
   limit 1;
  if v_order is null then raise exception 'order not found'; end if;
  if coalesce(v_order ->> 'branch', '') <> coalesce(p_actor_branch, '') then raise exception 'order belongs to another branch'; end if;

  select exists (
    select 1 from public.cc_order_event_acks
     where event_id = p_event_id and order_id = p_order_id
       and branch = p_actor_branch and event_kind = p_event_kind
  ) into v_already_acknowledged;

  if p_event_kind = 'revision' then
    v_current_event_id := coalesce(v_order #>> '{revision,eventId}', v_order #>> '{revision,id}', v_order #>> '{revision,at}', '');
  elsif p_event_kind = 'note' then
    v_current_event_id := coalesce(v_order #>> '{noteNotice,id}', v_order #>> '{noteNotice,eventId}', v_order #>> '{noteNotice,at}', '');
  else
    v_current_event_id := coalesce(v_order ->> 'cancelNoticeAt', '');
  end if;

  if v_current_event_id <> p_event_id then
    if v_already_acknowledged then
      return pg_catalog.jsonb_build_object(
        'changed', false,
        'order', v_order,
        'updatedAt', (select updated_at from public.cc_live_state where key = 'cc6_orders')
      );
    end if;
    raise exception 'a newer order event is available';
  end if;

  v_history := case when pg_catalog.jsonb_typeof(v_order -> 'statusHistory') = 'array'
    then v_order -> 'statusHistory' else '[]'::jsonb end;

  if p_event_kind = 'revision' then
    v_changed := not v_already_acknowledged or coalesce((v_order ->> 'revisionAck')::boolean, false) = false;
    v_revision := coalesce(v_order -> 'revision', '{}'::jsonb);
    v_snapshot := v_revision -> 'snapshot';
    v_order := pg_catalog.jsonb_set(v_order, '{revisionAck}', 'true'::jsonb, true);
    v_order := pg_catalog.jsonb_set(v_order, '{revisionAckAt}', to_jsonb(v_now), true);
    if pg_catalog.jsonb_typeof(v_snapshot) = 'object' then
      foreach v_key in array array[
        'address','items','generalNotes','zoneId','primaryBranch','autoBranch','branch',
        'deviceHealthAware','rerouteReason','overrideReason','branchOverride','deliveryFee',
        'subtotal','discount','discountType','manualDiscountPct','finalTotal','payment',
        'cashChange','deliveryWhen','scheduledAt','etaBase','branchDelayMinutes','eta'
      ] loop
        if v_snapshot ? v_key then v_order := pg_catalog.jsonb_set(v_order, array[v_key], v_snapshot -> v_key, true);
        else v_order := v_order - v_key;
        end if;
      end loop;
      v_revision := v_revision || pg_catalog.jsonb_build_object(
        'materializedAt', v_now,
        'materializedBy', coalesce(p_actor_label, p_actor_role, 'Branch Manager')
      );
      v_order := pg_catalog.jsonb_set(v_order, '{revision}', v_revision, true);
    end if;
    if not v_already_acknowledged then
      v_history := v_history || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
        'status', 'revision approved by branch', 'at', v_now,
        'by', coalesce(p_actor_label, p_actor_role, 'Branch Manager'), 'eventId', p_event_id
      ));
    end if;
  elsif p_event_kind = 'note' then
    v_changed := not v_already_acknowledged or v_order ? 'noteNotice';
    v_order := v_order - 'noteNotice';
    if not v_already_acknowledged then
      v_history := v_history || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
        'status', 'note acknowledged:' || p_event_id, 'at', v_now,
        'by', coalesce(p_actor_label, p_actor_role, 'Branch Manager'), 'eventId', p_event_id
      ));
    end if;
  else
    v_changed := not v_already_acknowledged;
    if not v_already_acknowledged then
      v_history := v_history || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
        'status', 'cancellation notification acknowledged', 'at', v_now,
        'by', coalesce(p_actor_label, p_actor_role, 'Branch Manager'), 'eventId', p_event_id
      ));
    end if;
  end if;

  if not v_changed then
    return pg_catalog.jsonb_build_object(
      'changed', false,
      'order', v_order,
      'updatedAt', (select updated_at from public.cc_live_state where key = 'cc6_orders')
    );
  end if;

  v_order := pg_catalog.jsonb_set(v_order, '{statusHistory}', v_history, true);
  v_orders := pg_catalog.jsonb_set(v_orders, array[v_idx::text], v_order, false);
  update public.cc_live_state
     set value = v_orders,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor_label,
         updated_by_role = p_actor_role
   where key = 'cc6_orders';
  insert into public.cc_order_event_acks(
    event_id, order_id, branch, event_kind, acknowledged_at,
    acknowledged_by_user_id, acknowledged_by_label
  ) values (
    p_event_id, p_order_id, p_actor_branch, p_event_kind, v_now,
    p_actor_user_id, p_actor_label
  ) on conflict (event_id, branch, event_kind) do nothing;

  return pg_catalog.jsonb_build_object('changed', true, 'order', v_order, 'updatedAt', v_now);
end
$function$


-- public.cc_activate_android_ui_config_version(p_version bigint)
CREATE OR REPLACE FUNCTION public.cc_activate_android_ui_config_version(p_version bigint)
 RETURNS TABLE(version bigint, config jsonb, note text, created_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_row public.cc_android_ui_config_versions%rowtype;
begin
  select * into v_row from public.cc_android_ui_config_versions where cc_android_ui_config_versions.version = p_version;
  if not found then raise exception 'UI config version not found'; end if;
  update public.cc_android_ui_config_versions set is_active = false where is_active = true;
  update public.cc_android_ui_config_versions set is_active = true where cc_android_ui_config_versions.version = p_version
  returning * into v_row;
  return query select v_row.version, v_row.config, v_row.note, v_row.created_at;
end;
$function$


-- public.cc_bulk_reset_branch_atomic_v1(p_branch text, p_target text, p_actor_user_id uuid, p_actor_label text, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_bulk_reset_branch_atomic_v1(p_branch text, p_target text, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_label text DEFAULT NULL::text, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare
  v_state jsonb;
  v_branch jsonb;
  v_before jsonb;
  v_after jsonb;
  v_assignments jsonb;
  v_overrides jsonb;
  v_entry jsonb;
  v_key text;
  v_count integer:=0;
  v_now timestamptz:=clock_timestamp();
begin
  perform set_config('statement_timeout','8s',true);
  if not private.cc_is_configured_branch(p_branch) then raise exception 'invalid branch';end if;
  if p_target not in('items','modifiers','areas') then raise exception 'invalid bulk target';end if;

  if p_target='items' then
    select value into v_state from public.cc_live_state where key='cc6_avail' for update;
    if jsonb_typeof(v_state)<>'object' then v_state:='{}'::jsonb;end if;
    v_before:=coalesce(v_state->p_branch,'{}'::jsonb);
    select coalesce(jsonb_object_agg(sku,to_jsonb(true)),'{}'::jsonb),count(*)::integer
      into v_after,v_count from public.cc_menu_items_core where is_active=true;
    v_state:=jsonb_set(v_state,array[p_branch],v_after,true);
    update public.cc_live_state set value=v_state,updated_at=v_now,updated_by_user_id=p_actor_user_id,
      updated_by_label=p_actor_label,updated_by_role=p_actor_role where key='cc6_avail';
  elsif p_target='modifiers' then
    select value into v_state from public.cc_live_state where key='cc6_modifier_avail' for update;
    if jsonb_typeof(v_state)<>'object' then v_state:='{}'::jsonb;end if;
    v_before:=coalesce(v_state->p_branch,'{}'::jsonb);
    select coalesce(jsonb_object_agg(o->>'id',to_jsonb(true)),'{}'::jsonb),count(*)::integer
      into v_after,v_count
      from public.cc_live_state s,
           jsonb_array_elements(coalesce(s.value->'__modifier_groups','[]'::jsonb)) g,
           jsonb_array_elements(coalesce(g->'options','[]'::jsonb)) o
     where s.key='cc74_item_mods' and coalesce(o->>'id','')<>''
       and coalesce(lower(o->>'active'),'true')<>'false' and coalesce(lower(g->>'active'),'true')<>'false';
    v_state:=jsonb_set(v_state,array[p_branch],v_after,true);
    update public.cc_live_state set value=v_state,updated_at=v_now,updated_by_user_id=p_actor_user_id,
      updated_by_label=p_actor_label,updated_by_role=p_actor_role where key='cc6_modifier_avail';
  else
    select value into v_state from public.cc_live_state where key='cc6_branch_load' for update;
    if jsonb_typeof(v_state)<>'object' then raise exception 'branch settings are unavailable';end if;
    v_branch:=coalesce(v_state->p_branch,'{}'::jsonb);
    v_before:=v_branch;
    v_assignments:=coalesce(v_branch->'areaAssignments','[]'::jsonb);
    v_overrides:=coalesce(v_branch->'areaOverrides','{}'::jsonb);
    if jsonb_typeof(v_assignments)<>'array' then v_assignments:='[]'::jsonb;end if;
    if jsonb_typeof(v_overrides)<>'object' then v_overrides:='{}'::jsonb;end if;
    for v_entry in select value from jsonb_array_elements(v_assignments) loop
      v_key:=coalesce(nullif(v_entry->>'key',''),nullif(v_entry->>'id',''),nullif(v_entry->>'area',''));
      if coalesce(v_key,'')='' then continue;end if;
      v_overrides:=jsonb_set(v_overrides,array[v_key],jsonb_build_object(
        'closed',false,'extraMinutes',0,'updatedAt',v_now,
        'updatedBy',coalesce(p_actor_label,p_actor_role,'Branch Manager')),true);
      v_count:=v_count+1;
    end loop;
    v_branch:=jsonb_set(v_branch,'{areaOverrides}',v_overrides,true);
    v_after:=v_branch;
    v_state:=jsonb_set(v_state,array[p_branch],v_branch,true);
    update public.cc_live_state set value=v_state,updated_at=v_now,updated_by_user_id=p_actor_user_id,
      updated_by_label=p_actor_label,updated_by_role=p_actor_role where key='cc6_branch_load';
  end if;

  insert into public.cc_branch_bulk_operation_audit(branch,target,before_state,after_state,changed_count,
    actor_user_id,actor_label,actor_role,created_at)
  values(p_branch,p_target,coalesce(v_before,'{}'::jsonb),coalesce(v_after,'{}'::jsonb),v_count,
    p_actor_user_id,p_actor_label,p_actor_role,v_now);
  return jsonb_build_object('branch',p_branch,'target',p_target,'changedCount',v_count,'state',v_state,'updatedAt',v_now);
end
$function$


-- public.cc_create_customer_order_secure(p_auth_user_id uuid, p_source_code text, p_client_request_id text, p_address_id uuid, p_items jsonb, p_delivery_when text, p_scheduled_at timestamp with time zone, p_general_notes text, p_payment text)
CREATE OR REPLACE FUNCTION public.cc_create_customer_order_secure(p_auth_user_id uuid, p_source_code text, p_client_request_id text, p_address_id uuid, p_items jsonb, p_delivery_when text DEFAULT 'now'::text, p_scheduled_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_general_notes text DEFAULT ''::text, p_payment text DEFAULT 'Cash'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare cust record;quote jsonb;route jsonb;addr jsonb;legacy_items jsonb;nowv timestamptz:=clock_timestamp();eta int;received timestamptz;order_payload jsonb;result jsonb;
begin
 if p_auth_user_id is null then raise exception 'authenticated customer is required';end if;if p_source_code not in('customer_android','customer_ios','customer_web') then raise exception 'invalid customer order source';end if;if coalesce(trim(p_client_request_id),'')='' or length(p_client_request_id)>120 then raise exception 'client request id is required';end if;
 select * into cust from public.cc_customers_core where auth_user_id=p_auth_user_id;if cust is null then raise exception 'customer profile is not linked';end if;if cust.blacklist then raise exception 'customer account is blocked';end if;
 quote:=public.cc_quote_customer_order_secure(cust.id,p_address_id,p_items,p_delivery_when,p_scheduled_at,nowv);route:=quote->'route';addr:=quote->'address';legacy_items:=quote->'items';eta:=coalesce((route->>'eta')::int,45);
 received:=case when p_delivery_when='later' and p_scheduled_at is not null then greatest(nowv,p_scheduled_at-(eta*interval '1 minute')) else nowv end;
 order_payload:=jsonb_build_object(
  'source',p_source_code,'phone',cust.phone,'firstName',cust.first_name,'lastName',cust.last_name,'address',addr,'items',legacy_items,
  'customerFlags',jsonb_build_object('vip',cust.vip,'blacklist',cust.blacklist,'blacklistReason',cust.blacklist_reason,'allergy',cust.allergy,'allergyType',cust.allergy_type,'allergyDetails',cust.allergy_details,'allergyNotes',cust.allergy_notes),
  'customerNotes',cust.notes,'generalNotes',left(coalesce(p_general_notes,''),1000),'zoneId',route->>'legacyRouteId','primaryBranch',route->>'primaryBranch','autoBranch',route->>'branch','branch',route->>'branch',
  'rerouteReason',case when coalesce((route->>'rerouted')::boolean,false) then route->>'reason' else '' end,
  'rerouteHistory',case when coalesce((route->>'rerouted')::boolean,false) then jsonb_build_array(jsonb_build_object('from',route->>'primaryBranch','to',route->>'branch','at',nowv,'reason',route->>'reason')) else '[]'::jsonb end,
  'overrideReason','','deliveryFee',(quote->>'deliveryFee')::numeric,'subtotal',(quote->>'subtotal')::numeric,'discount',0,'discountType','none','manualDiscountPct',0,'finalTotal',(quote->>'finalTotal')::numeric,
  'payment',case when p_payment='Cash' then 'Cash' else 'Cash' end,'cashChange','','deliveryWhen',case when p_delivery_when='later' then 'later' else 'now' end,'scheduledAt',case when p_delivery_when='later' then to_jsonb(p_scheduled_at) else 'null'::jsonb end,
  'etaBase',(route->>'etaBase')::int,'branchDelayMinutes',(route->>'delayMinutes')::int,'eta',eta,'createdAt',nowv,'branchReceivedAt',received,'revision',null,'revisionAck',false,'statusHistory','[]'::jsonb
 );
 result:=public.cc_create_order_atomic(p_client_request_id,order_payload,'Customer');
 return result||jsonb_build_object('quote',quote);
end $function$


-- public.cc_create_order_atomic(p_client_request_id text, p_order jsonb, p_actor text)
CREATE OR REPLACE FUNCTION public.cc_create_order_atomic(p_client_request_id text, p_order jsonb, p_actor text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
 v_orders jsonb;v_existing jsonb;v_order jsonb;v_order_no bigint;v_now timestamptz:=clock_timestamp();
begin
 perform set_config('city_center.secure_order_write','1',true);
 if coalesce(trim(p_client_request_id),'')='' then raise exception 'client_request_id is required';end if;
 select value into v_orders from public.cc_live_state where key='cc6_orders' for update;
 if v_orders is null then
  v_orders:='[]'::jsonb;
  insert into public.cc_live_state(key,value,updated_at) values('cc6_orders',v_orders,v_now) on conflict(key) do nothing;
  select value into v_orders from public.cc_live_state where key='cc6_orders' for update;
 end if;
 select e into v_existing from jsonb_array_elements(v_orders)e where e->>'clientRequestId'=p_client_request_id limit 1;
 if v_existing is not null then return jsonb_build_object('created',false,'order',v_existing,'updatedAt',(select updated_at from public.cc_live_state where key='cc6_orders'));end if;
 v_order_no:=public.cc_next_counter('order_no');if v_order_no is null then raise exception 'order counter is not configured';end if;
 v_order:=coalesce(p_order,'{}'::jsonb)||jsonb_build_object('id',v_order_no,'orderNo',v_order_no,'clientRequestId',p_client_request_id,'status','waiting','createdAt',coalesce(p_order->'createdAt',to_jsonb(v_now)),'acceptedAt',null,'dispatchedAt',null,'deliveredAt',null);
 if not(v_order?'statusHistory') or jsonb_typeof(v_order->'statusHistory')<>'array' then v_order:=jsonb_set(v_order,'{statusHistory}','[]'::jsonb,true);end if;
 if jsonb_array_length(v_order->'statusHistory')=0 then v_order:=jsonb_set(v_order,'{statusHistory}',jsonb_build_array(jsonb_build_object('status','waiting','at',to_jsonb(v_now),'by',p_actor)),true);end if;
 v_orders:=v_orders||jsonb_build_array(v_order);
 update public.cc_live_state set value=v_orders,updated_at=v_now where key='cc6_orders';
 return jsonb_build_object('created',true,'order',v_order,'updatedAt',v_now);
end $function$


-- public.cc_create_order_atomic_v2(p_client_request_id text, p_order jsonb, p_actor text, p_actor_user_id uuid, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_create_order_atomic_v2(p_client_request_id text, p_order jsonb, p_actor text, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_order jsonb := coalesce(p_order, '{}'::jsonb);
  v_items jsonb := '[]'::jsonb;
  v_item jsonb;
  v_mod jsonb;
  v_mods jsonb;
  v_sku text;
  v_mod_name text;
  v_name text;
  v_category text;
  v_qty integer;
  v_item_id uuid;
  v_base numeric;
  v_unit numeric;
  v_delta numeric;
  v_subtotal numeric := 0;
  v_delivery_fee numeric := 0;
  v_final numeric;
  v_branch_id uuid;
  v_check_branch uuid;
  v_route_id uuid;
  v_route_area text;
  v_zone_id text := nullif(trim(v_order->>'zoneId'), '');
  v_address_area text := nullif(trim(v_order#>>'{address,area}'), '');
  v_avail boolean;
  outv jsonb;
  ts timestamptz;
  v_requested_discount numeric := 0;
  v_requested_pct numeric := 0;
  v_discount_type text;
begin
  if length(v_order::text) > 2000000 then
    raise exception 'Order payload too large';
  end if;

  v_discount_type := lower(coalesce(nullif(trim(v_order->>'discountType'), ''), 'none'));
  begin
    v_requested_discount := coalesce(nullif(v_order->>'discount', '')::numeric, 0);
  exception when others then
    raise exception 'Discounts are disabled';
  end;
  begin
    v_requested_pct := coalesce(nullif(v_order->>'manualDiscountPct', '')::numeric, 0);
  exception when others then
    raise exception 'Discounts are disabled';
  end;
  if v_discount_type <> 'none' or v_requested_discount <> 0 or v_requested_pct <> 0 then
    raise exception 'Discounts are disabled';
  end if;

  if coalesce(trim(v_order->>'branch'), '') = '' then
    raise exception 'Branch is required';
  end if;
  if not private.cc_is_configured_branch(v_order->>'branch') then
    raise exception 'Invalid branch';
  end if;
  select id
    into v_branch_id
    from public.cc_branches_core
   where active = true
     and (legacy_name = v_order->>'branch' or name_en = v_order->>'branch' or code = v_order->>'branch')
   limit 1;
  if v_branch_id is null then
    raise exception 'Invalid branch';
  end if;

  if coalesce(trim(v_order->>'primaryBranch'), '') <> '' then
    if not private.cc_is_configured_branch(v_order->>'primaryBranch') then
      raise exception 'Invalid primary branch';
    end if;
    select id
      into v_check_branch
      from public.cc_branches_core
     where active = true
       and (legacy_name = v_order->>'primaryBranch' or name_en = v_order->>'primaryBranch' or code = v_order->>'primaryBranch')
     limit 1;
    if v_check_branch is null then
      raise exception 'Invalid primary branch';
    end if;
  end if;

  v_check_branch := null;
  if coalesce(trim(v_order->>'autoBranch'), '') <> '' then
    if not private.cc_is_configured_branch(v_order->>'autoBranch') then
      raise exception 'Invalid auto branch';
    end if;
    select id
      into v_check_branch
      from public.cc_branches_core
     where active = true
       and (legacy_name = v_order->>'autoBranch' or name_en = v_order->>'autoBranch' or code = v_order->>'autoBranch')
     limit 1;
    if v_check_branch is null then
      raise exception 'Invalid auto branch';
    end if;
  end if;

  -- Resolve the fee from the server-owned route. Never trust a client-supplied fee.
  if v_zone_id is not null then
    select id, area, greatest(0, coalesce(delivery_fee, 0))
      into v_route_id, v_route_area, v_delivery_fee
      from public.cc_area_routes_core
     where active = true and legacy_id = v_zone_id
     limit 1;
    if v_route_id is null then
      raise exception 'Invalid delivery area';
    end if;
    if v_address_area is not null and private.cc_area_norm(v_address_area) <> private.cc_area_norm(v_route_area) then
      raise exception 'Delivery area does not match the selected route';
    end if;
  elsif v_address_area is not null then
    select id, area, greatest(0, coalesce(delivery_fee, 0))
      into v_route_id, v_route_area, v_delivery_fee
      from public.cc_area_routes_core
     where active = true and normalized_area = private.cc_area_norm(v_address_area)
     order by updated_at desc
     limit 1;
    if v_route_id is null then
      raise exception 'Invalid delivery area';
    end if;
  else
    raise exception 'Delivery area is required';
  end if;

  if jsonb_typeof(v_order->'items') <> 'array' or jsonb_array_length(v_order->'items') < 1 then
    raise exception 'Order must contain at least one item';
  end if;
  if jsonb_array_length(v_order->'items') > 100 then
    raise exception 'Too many order items';
  end if;

  for v_item in select value from jsonb_array_elements(v_order->'items') loop
    v_sku := trim(coalesce(v_item->>'sku', ''));
    begin
      v_qty := (v_item->>'qty')::integer;
    exception when others then
      raise exception 'Invalid quantity for SKU %', v_sku;
    end;
    if v_qty < 1 or v_qty > 100 then
      raise exception 'Invalid quantity for SKU %', v_sku;
    end if;

    select m.id, m.price, m.name_en, c.name_en
      into v_item_id, v_base, v_name, v_category
      from public.cc_menu_items_core m
      join public.cc_menu_categories_core c on c.id = m.category_id
     where m.sku = v_sku and m.is_active = true
     limit 1;
    if v_item_id is null then
      raise exception 'Unknown or inactive SKU %', v_sku;
    end if;

    select available
      into v_avail
      from public.cc_branch_item_availability_core
     where branch_id = v_branch_id and item_id = v_item_id;
    if v_avail is distinct from true then
      raise exception 'SKU % is unavailable at branch', v_sku;
    end if;

    v_unit := v_base;
    v_mods := '[]'::jsonb;
    if jsonb_typeof(coalesce(v_item->'modifiers', '[]'::jsonb)) <> 'array' then
      raise exception 'Invalid modifiers for SKU %', v_sku;
    end if;
    if jsonb_array_length(coalesce(v_item->'modifiers', '[]'::jsonb)) > 30 then
      raise exception 'Too many modifiers for SKU %', v_sku;
    end if;
    for v_mod in select value from jsonb_array_elements(coalesce(v_item->'modifiers', '[]'::jsonb)) loop
      v_mod_name := trim(coalesce(v_mod->>'name', ''));
      v_delta := null;
      select o.price_delta
        into v_delta
        from public.cc_menu_modifier_options_core o
        join public.cc_menu_modifier_groups_core g on g.id = o.group_id
       where g.item_id = v_item_id
         and g.is_active = true
         and o.is_active = true
         and (lower(o.name_en) = lower(v_mod_name) or lower(coalesce(o.name_ar, '')) = lower(v_mod_name))
       order by o.sort_order
       limit 1;
      if v_delta is null then
        raise exception 'Unknown modifier % for SKU %', v_mod_name, v_sku;
      end if;
      v_unit := v_unit + v_delta;
      v_mods := v_mods || jsonb_build_array(v_mod || jsonb_build_object('price', v_delta));
    end loop;

    v_items := v_items || jsonb_build_array(
      v_item || jsonb_build_object(
        'name', v_name,
        'category', v_category,
        'basePrice', v_base,
        'unitPrice', v_unit,
        'modifiers', v_mods
      )
    );
    v_subtotal := v_subtotal + (v_unit * v_qty);
  end loop;

  v_final := greatest(0, round((v_subtotal + v_delivery_fee) / 250) * 250);
  v_order := v_order || jsonb_build_object(
    'items', v_items,
    'subtotal', v_subtotal,
    'deliveryFee', v_delivery_fee,
    'discount', 0,
    'discountType', 'none',
    'manualDiscountPct', 0,
    'finalTotal', v_final
  );

  outv := public.cc_create_order_atomic(p_client_request_id, v_order, p_actor);
  begin
    ts := (outv->>'updatedAt')::timestamptz;
  exception when others then
    ts := null;
  end;
  if ts is not null then
    update public.cc_live_state
       set updated_by_user_id = p_actor_user_id,
           updated_by_label = p_actor,
           updated_by_role = p_actor_role
     where key = 'cc6_orders' and updated_at = ts;
  end if;
  return outv;
end
$function$


-- public.cc_create_order_atomic_v3(p_client_request_id text, p_order jsonb, p_actor text, p_actor_user_id uuid, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_create_order_atomic_v3(p_client_request_id text, p_order jsonb, p_actor text, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare
  v_order jsonb:=coalesce(p_order,'{}'::jsonb);v_branch text:=trim(coalesce(p_order->>'branch',''));
  v_zone_id text:=nullif(trim(p_order->>'zoneId'),'');v_area text:=nullif(trim(p_order#>>'{address,area}'),'');
  v_route_area text;v_base_eta integer:=45;v_load jsonb;v_settings jsonb;v_assignments jsonb;v_overrides jsonb;
  v_area_key text;v_override jsonb;v_global_delay integer:=0;v_area_extra integer:=0;v_item jsonb;v_mod jsonb;
  v_option_id text;v_modifier_state jsonb;v_customer_flags jsonb;v_assigned boolean:=false;
begin
  perform set_config('statement_timeout','8s',true);
  if coalesce(p_actor_role,'') not in('Call Center Agent','Admin') then raise exception 'Call Center permission required';end if;
  if lower(coalesce(v_order->>'deliveryWhen','now'))<>'now' or nullif(trim(v_order->>'scheduledAt'),'') is not null then
    raise exception 'Scheduled orders are temporarily disabled';
  end if;
  v_order:=jsonb_set(v_order,'{deliveryWhen}',to_jsonb('now'::text),true)-'scheduledAt';
  if not private.cc_is_configured_branch(v_branch) then raise exception 'Invalid branch';end if;

  if v_zone_id is not null then
    select area,coalesce(base_eta_minutes,45) into v_route_area,v_base_eta from public.cc_area_routes_core
     where active=true and legacy_id=v_zone_id limit 1;
  elsif v_area is not null then
    select area,coalesce(base_eta_minutes,45),legacy_id into v_route_area,v_base_eta,v_zone_id from public.cc_area_routes_core
     where active=true and normalized_area=private.cc_area_norm(v_area) order by updated_at desc limit 1;
  end if;
  if v_route_area is null then raise exception 'Invalid delivery area';end if;
  if v_area is not null and private.cc_area_norm(v_area)<>private.cc_area_norm(v_route_area) then raise exception 'Delivery area does not match the selected route';end if;

  select value into v_load from public.cc_live_state where key='cc6_branch_load';
  v_settings:=coalesce(v_load->v_branch,'{}'::jsonb);
  if jsonb_typeof(v_settings)<>'object' then raise exception 'Branch settings are unavailable';end if;
  if coalesce(lower(v_settings->>'acceptingOrders'),'true')='false' or coalesce(lower(v_settings->>'manualBusy'),'false')='true' then
    raise exception 'Selected branch is not accepting orders';
  end if;
  v_assignments:=coalesce(v_settings->'areaAssignments','[]'::jsonb);
  if jsonb_typeof(v_assignments)<>'array' then v_assignments:='[]'::jsonb;end if;
  select coalesce(nullif(a->>'key',''),nullif(a->>'id',''),nullif(a->>'area',''))
    into v_area_key from jsonb_array_elements(v_assignments)a
   where coalesce(a->>'key',a->>'id','')=coalesce(v_zone_id,'')
      or private.cc_area_norm(coalesce(a->>'area',''))=private.cc_area_norm(v_route_area)
   limit 1;
  v_assigned:=coalesce(v_area_key,'')<>'';
  if not v_assigned then raise exception 'Selected branch is not assigned to this delivery area';end if;
  v_overrides:=coalesce(v_settings->'areaOverrides','{}'::jsonb);
  v_override:=coalesce(v_overrides->v_area_key,'{}'::jsonb);
  if coalesce(lower(v_override->>'closed'),'false')='true' then raise exception 'Selected branch has closed this delivery area';end if;
  if coalesce(v_settings->>'delayMinutes','')~'^[0-9]+$' then v_global_delay:=greatest(0,least(180,(v_settings->>'delayMinutes')::integer));end if;
  if coalesce(v_override->>'extraMinutes','')~'^[0-9]+$' then v_area_extra:=greatest(0,least(180,(v_override->>'extraMinutes')::integer));end if;

  select value into v_modifier_state from public.cc_live_state where key='cc6_modifier_avail';
  for v_item in select value from jsonb_array_elements(coalesce(v_order->'items','[]'::jsonb)) loop
    for v_mod in select value from jsonb_array_elements(coalesce(v_item->'modifiers','[]'::jsonb)) loop
      v_option_id:=trim(coalesce(v_mod->>'optionId',''));
      if v_option_id<>'' then
        if not exists(
          select 1 from public.cc_live_state s,
            jsonb_array_elements(coalesce(s.value->'__modifier_groups','[]'::jsonb))g,
            jsonb_array_elements(coalesce(g->'options','[]'::jsonb))o
           where s.key='cc74_item_mods' and o->>'id'=v_option_id
             and coalesce(lower(o->>'active'),'true')<>'false' and coalesce(lower(g->>'active'),'true')<>'false'
        ) then raise exception 'Unknown or inactive modifier option';end if;
        if coalesce((v_modifier_state->v_branch->>v_option_id)::boolean,true)=false then
          raise exception 'A selected modifier is unavailable at branch';
        end if;
      end if;
    end loop;
  end loop;

  v_customer_flags:=coalesce(v_order->'customerFlags','{}'::jsonb)
    -array['allergy','allergyType','allergyOtherDetails','allergyNotes','allergyDetails'];
  v_order:=jsonb_set(v_order,'{customerFlags}',v_customer_flags,true);
  v_order:=v_order||jsonb_build_object('etaBase',v_base_eta,'branchDelayMinutes',v_global_delay+v_area_extra,
    'eta',v_base_eta+v_global_delay+v_area_extra,'scheduledAt',null);
  return public.cc_create_order_atomic_v2(p_client_request_id,v_order,p_actor,p_actor_user_id,p_actor_role);
end
$function$


-- public.cc_customer_public_bootstrap_v1()
CREATE OR REPLACE FUNCTION public.cc_customer_public_bootstrap_v1()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_catalog'
 SET statement_timeout TO '5s'
AS $function$
  select jsonb_build_object(
    'categories', coalesce((
      select jsonb_agg(to_jsonb(category_row) order by category_row.sort_order)
      from (
        select id, legacy_name, code, name_en, name_ar, description_en, description_ar,
               image_url, sort_order
        from public.cc_menu_categories_core
        where is_active = true and legacy_present = true
      ) category_row
    ), '[]'::jsonb),
    'items', coalesce((
      select jsonb_agg(to_jsonb(item_row) order by item_row.sort_order)
      from (
        select id, sku, category_id, name_en, name_ar, description_en, description_ar,
               price, image_url, allow_item_notes, sort_order
        from public.cc_menu_items_core
        where is_active = true and legacy_present = true
      ) item_row
    ), '[]'::jsonb),
    'modifierGroups', coalesce((
      select jsonb_agg(to_jsonb(group_row) order by group_row.sort_order)
      from (
        select id, item_id, sort_order, name_en, name_ar, selection_type, required,
               min_select, max_select
        from public.cc_menu_modifier_groups_core
        where is_active = true
      ) group_row
    ), '[]'::jsonb),
    'modifierOptions', coalesce((
      select jsonb_agg(to_jsonb(option_row) order by option_row.sort_order)
      from (
        select id, group_id, sort_order, name_en, name_ar, price_delta
        from public.cc_menu_modifier_options_core
        where is_active = true
      ) option_row
    ), '[]'::jsonb),
    'branches', coalesce((
      select jsonb_agg(to_jsonb(branch_row) order by branch_row.name_en)
      from (
        select b.id,
               b.legacy_name,
               b.code,
               b.name_en,
               b.name_ar,
               b.active,
               (b.accepting_orders and coalesce(s.accepting_orders, true)) as accepting_orders,
               coalesce(s.manual_busy, false) as busy,
               coalesce(s.auto_busy, false) as auto_busy_enabled,
               coalesce(s.delay_minutes, 0) as delay_minutes
        from public.cc_branches_core b
        left join public.cc_branch_operating_state s on s.branch_id = b.id
        where b.active = true
      ) branch_row
    ), '[]'::jsonb),
    'branchHours', coalesce((
      select jsonb_agg(to_jsonb(hours_row) order by hours_row.branch_id, hours_row.day_of_week)
      from (
        select branch_id, day_of_week, enabled, open_time, close_time
        from public.cc_branch_hours
      ) hours_row
    ), '[]'::jsonb),
    'areas', coalesce((
      select jsonb_agg(to_jsonb(area_row) order by area_row.area)
      from (
        select id, city, area, primary_branch_id, delivery_fee, base_eta_minutes, active
        from public.cc_area_routes_core
        where active = true
      ) area_row
    ), '[]'::jsonb),
    'unavailable', coalesce((
      select jsonb_agg(to_jsonb(availability_row) order by availability_row.branch_id, availability_row.item_id)
      from (
        select branch_id, item_id, available
        from public.cc_branch_item_availability_core
        where available = false
      ) availability_row
    ), '[]'::jsonb),
    'promotions', coalesce((
      select jsonb_agg(to_jsonb(promotion_row) order by promotion_row.sort_order)
      from (
        select id, code, title_en, title_ar, description_en, description_ar, terms_en,
               terms_ar, discount_type, discount_value, max_discount, min_order,
               first_order_only, service_type, starts_at, ends_at, sort_order, image_url,
               banner_style
        from public.cc_customer_promotions
        where active = true
          and (starts_at is null or starts_at <= statement_timestamp())
          and (ends_at is null or ends_at >= statement_timestamp())
      ) promotion_row
    ), '[]'::jsonb)
  );
$function$


-- public.cc_edit_order_atomic_v1(p_order_id text, p_expected_status text, p_expected_content_version integer, p_change_mode text, p_snapshot jsonb, p_revision jsonb, p_actor text, p_actor_user_id uuid, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_edit_order_atomic_v1(p_order_id text, p_expected_status text, p_expected_content_version integer, p_change_mode text, p_snapshot jsonb, p_revision jsonb, p_actor text, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare
  v_orders jsonb;
  v_order jsonb;
  v_idx integer;
  v_status text;
  v_version integer;
  v_now timestamptz := clock_timestamp();
  v_history jsonb;
  v_key text;
  v_old_items_without_notes jsonb;
  v_new_items_without_notes jsonb;
  v_event_id text;
  v_note_text text;
begin
  perform set_config('statement_timeout', '5s', true);
  perform set_config('city_center.secure_order_write', '1', true);
  if coalesce(p_actor_role, '') not in ('Call Center Agent', 'Admin') then
    raise exception 'Call Center permission required';
  end if;
  if p_change_mode not in ('waiting', 'revision', 'note') then
    raise exception 'invalid edit mode';
  end if;
  if jsonb_typeof(p_snapshot) <> 'object' or jsonb_typeof(p_revision) <> 'object' then
    raise exception 'invalid order edit';
  end if;

  select value into v_orders
    from public.cc_live_state
   where key = 'cc6_orders'
   for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id
   limit 1;
  if v_order is null then raise exception 'order not found'; end if;

  v_status := lower(coalesce(v_order ->> 'status', 'waiting'));
  v_version := greatest(1, coalesce(nullif(v_order ->> 'contentVersion', '')::integer, 1));
  if v_status <> lower(coalesce(p_expected_status, '')) then
    raise exception 'status conflict: expected %, current %', p_expected_status, v_status;
  end if;
  if v_version <> greatest(1, coalesce(p_expected_content_version, 1)) then
    raise exception 'content conflict: expected version %, current version %', p_expected_content_version, v_version;
  end if;
  if v_status not in ('waiting', 'accepted') then
    raise exception 'order is no longer editable';
  end if;
  if v_order ? 'revision' and coalesce((v_order ->> 'revisionAck')::boolean, false) = false then
    raise exception 'a previous modification is waiting for branch approval';
  end if;

  v_history := case when jsonb_typeof(v_order -> 'statusHistory') = 'array'
    then v_order -> 'statusHistory' else '[]'::jsonb end;

  if p_change_mode = 'waiting' then
    if v_status <> 'waiting' then raise exception 'waiting edit lost the acceptance race'; end if;
    foreach v_key in array array[
      'address','items','generalNotes','zoneId','primaryBranch','autoBranch','branch',
      'deviceHealthAware','rerouteReason','overrideReason','branchOverride','deliveryFee',
      'subtotal','discount','discountType','manualDiscountPct','finalTotal','payment',
      'cashChange','deliveryWhen','scheduledAt','etaBase','branchDelayMinutes','eta'
    ] loop
      if p_snapshot ? v_key then v_order := jsonb_set(v_order, array[v_key], p_snapshot -> v_key, true);
      else v_order := v_order - v_key;
      end if;
    end loop;
    v_version := v_version + 1;
    v_order := jsonb_set(v_order, '{contentVersion}', to_jsonb(v_version), true);
    v_order := v_order - 'revision' - 'revisionAckAt' - 'noteNotice';
    v_order := jsonb_set(v_order, '{revisionAck}', 'false'::jsonb, true);
    v_history := v_history || jsonb_build_array(jsonb_build_object(
      'status', 'waiting order updated before acceptance', 'at', v_now,
      'by', p_actor, 'contentVersion', v_version
    ));
  elsif p_change_mode = 'note' then
    if v_status <> 'accepted' then raise exception 'notes-only acknowledgement is only available after acceptance'; end if;
    select coalesce(jsonb_agg(value - 'note' order by ord), '[]'::jsonb)
      into v_old_items_without_notes
      from jsonb_array_elements(coalesce(v_order -> 'items', '[]'::jsonb)) with ordinality t(value, ord);
    select coalesce(jsonb_agg(value - 'note' order by ord), '[]'::jsonb)
      into v_new_items_without_notes
      from jsonb_array_elements(coalesce(p_snapshot -> 'items', '[]'::jsonb)) with ordinality t(value, ord);
    if v_old_items_without_notes is distinct from v_new_items_without_notes then
      raise exception 'notes-only edit changed item contents';
    end if;
    foreach v_key in array array[
      'address','zoneId','primaryBranch','autoBranch','branch','deviceHealthAware',
      'rerouteReason','overrideReason','branchOverride','deliveryFee','subtotal','discount',
      'discountType','manualDiscountPct','finalTotal','payment','cashChange','deliveryWhen',
      'scheduledAt','etaBase','branchDelayMinutes','eta'
    ] loop
      if (v_order -> v_key) is distinct from (p_snapshot -> v_key) then
        raise exception 'notes-only edit changed %', v_key;
      end if;
    end loop;
    v_event_id := coalesce(p_revision ->> 'eventId', p_revision ->> 'id', '');
    if v_event_id = '' then raise exception 'note event id is required'; end if;
    v_note_text := coalesce(p_revision ->> 'note', 'Order notes updated');
    v_order := jsonb_set(v_order, '{items}', coalesce(p_snapshot -> 'items', '[]'::jsonb), true);
    v_order := jsonb_set(v_order, '{generalNotes}', coalesce(p_snapshot -> 'generalNotes', '""'::jsonb), true);
    v_order := jsonb_set(v_order, '{noteNotice}', jsonb_build_object(
      'id', v_event_id, 'eventId', v_event_id, 'at', v_now,
      'text', v_note_text, 'by', p_actor, 'byRole', p_actor_role
    ), true);
    v_version := v_version + 1;
    v_order := jsonb_set(v_order, '{contentVersion}', to_jsonb(v_version), true);
    v_history := v_history || jsonb_build_array(jsonb_build_object(
      'status', 'order note pending branch acknowledgement', 'at', v_now,
      'by', p_actor, 'eventId', v_event_id, 'contentVersion', v_version
    ));
  else
    if v_status <> 'accepted' then raise exception 'full revision requires an accepted order'; end if;
    v_event_id := coalesce(p_revision ->> 'eventId', p_revision ->> 'id', '');
    if v_event_id = '' then raise exception 'revision event id is required'; end if;
    -- Submitting a full revision is itself a new content event. Advance the
    -- canonical version immediately, and give the pending snapshot that same
    -- version so approval never returns the order to a stale version.
    v_version := v_version + 1;
    p_revision := jsonb_set(
      p_revision,
      '{snapshot,contentVersion}',
      to_jsonb(v_version),
      true
    );
    v_order := jsonb_set(v_order, '{contentVersion}', to_jsonb(v_version), true);
    v_order := jsonb_set(v_order, '{revision}', p_revision, true);
    v_order := jsonb_set(v_order, '{revisionAck}', 'false'::jsonb, true);
    v_order := v_order - 'revisionAckAt';
    v_history := v_history || jsonb_build_array(jsonb_build_object(
      'status', 'order modification pending branch approval', 'at', v_now,
      'by', p_actor, 'eventId', v_event_id, 'summary', coalesce(p_revision -> 'summary', '[]'::jsonb)
    ));
  end if;

  v_order := jsonb_set(v_order, '{statusHistory}', v_history, true);
  v_orders := jsonb_set(v_orders, array[v_idx::text], v_order, false);
  update public.cc_live_state
     set value = v_orders, updated_at = v_now, updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor, updated_by_role = p_actor_role
   where key = 'cc6_orders';
  return jsonb_build_object('changed', true, 'order', v_order, 'updatedAt', v_now);
end
$function$


-- public.cc_edit_order_atomic_v2(p_order_id text, p_expected_status text, p_expected_content_version integer, p_change_mode text, p_snapshot jsonb, p_revision jsonb, p_actor text, p_actor_user_id uuid, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_edit_order_atomic_v2(p_order_id text, p_expected_status text, p_expected_content_version integer, p_change_mode text, p_snapshot jsonb, p_revision jsonb, p_actor text, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_orders jsonb;
  v_order jsonb;
  v_idx integer;
  v_event_id text;
  v_ack_at timestamptz;
  v_healed boolean := false;
begin
  perform pg_catalog.set_config('statement_timeout', '5s', true);
  perform pg_catalog.set_config('city_center.secure_order_write', '1', true);

  -- Repair an acknowledged event if an older client cached and later restored
  -- the pre-ack JSON. The durable acknowledgement table is authoritative.
  select value into v_orders
    from public.cc_live_state
   where key = 'cc6_orders'
   for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from pg_catalog.jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id
   limit 1;
  if v_order is null then raise exception 'order not found'; end if;

  if v_order ? 'revision' and coalesce((v_order ->> 'revisionAck')::boolean, false) = false then
    v_event_id := coalesce(v_order #>> '{revision,eventId}', v_order #>> '{revision,id}', v_order #>> '{revision,at}', '');
    select acknowledged_at into v_ack_at
      from public.cc_order_event_acks
     where event_id = v_event_id
       and order_id = p_order_id
       and branch = coalesce(v_order ->> 'branch', '')
       and event_kind = 'revision'
     limit 1;
    if v_ack_at is not null then
      v_order := pg_catalog.jsonb_set(v_order, '{revisionAck}', 'true'::jsonb, true);
      v_order := pg_catalog.jsonb_set(v_order, '{revisionAckAt}', to_jsonb(v_ack_at), true);
      v_healed := true;
    end if;
  end if;

  if v_order ? 'noteNotice' then
    v_event_id := coalesce(v_order #>> '{noteNotice,id}', v_order #>> '{noteNotice,eventId}', v_order #>> '{noteNotice,at}', '');
    if exists (
      select 1 from public.cc_order_event_acks
       where event_id = v_event_id
         and order_id = p_order_id
         and branch = coalesce(v_order ->> 'branch', '')
         and event_kind = 'note'
    ) then
      v_order := v_order - 'noteNotice';
      v_healed := true;
    end if;
  end if;

  if v_healed then
    v_orders := pg_catalog.jsonb_set(v_orders, array[v_idx::text], v_order, false);
    update public.cc_live_state
       set value = v_orders,
           updated_at = pg_catalog.clock_timestamp(),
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
$function$


-- public.cc_edit_order_atomic_v3(p_order_id text, p_expected_status text, p_expected_content_version integer, p_change_mode text, p_snapshot jsonb, p_revision jsonb, p_actor text, p_actor_user_id uuid, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_edit_order_atomic_v3(p_order_id text, p_expected_status text, p_expected_content_version integer, p_change_mode text, p_snapshot jsonb, p_revision jsonb, p_actor text, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$


-- public.cc_guard_orders_monotonic()
CREATE OR REPLACE FUNCTION public.cc_guard_orders_monotonic()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_result jsonb;v_old_order jsonb;v_new_order jsonb;v_id text;v_idx integer;
begin
  if old.key<>'cc6_orders' or new.key<>'cc6_orders' then return new;end if;
  if current_setting('city_center.secure_order_write',true)='1' then return new;end if;
  if jsonb_typeof(old.value)<>'array' or jsonb_typeof(new.value)<>'array' then return new;end if;
  v_result:=new.value;
  for v_old_order in select elem from jsonb_array_elements(old.value)t(elem) loop
    v_id:=v_old_order->>'id';if coalesce(v_id,'')='' then continue;end if;
    select(ord-1)::integer,elem into v_idx,v_new_order from jsonb_array_elements(v_result) with ordinality t(elem,ord)
     where elem->>'id'=v_id limit 1;
    if v_new_order is null then v_result:=v_result||jsonb_build_array(v_old_order);continue;end if;
    if lower(coalesce(v_old_order->>'status','waiting'))<>lower(coalesce(v_new_order->>'status','waiting')) then
      v_result:=jsonb_set(v_result,array[v_idx::text],v_old_order,false);
    end if;
  end loop;
  new.value:=v_result;return new;
end
$function$


-- public.cc_legacy_create_session(p_user_id uuid, p_token_hash text, p_hours integer)
CREATE OR REPLACE FUNCTION public.cc_legacy_create_session(p_user_id uuid, p_token_hash text, p_hours integer DEFAULT 12)
 RETURNS timestamp with time zone
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'private', 'public', 'pg_catalog'
AS $function$ select private.legacy_create_session(p_user_id,p_token_hash,p_hours); $function$


-- public.cc_legacy_delete_session(p_token_hash text)
CREATE OR REPLACE FUNCTION public.cc_legacy_delete_session(p_token_hash text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'private', 'public', 'pg_catalog'
AS $function$ select private.legacy_delete_session(p_token_hash); $function$


-- public.cc_legacy_session_user(p_token_hash text)
CREATE OR REPLACE FUNCTION public.cc_legacy_session_user(p_token_hash text)
 RETURNS TABLE(user_id uuid, username text, role text, branches jsonb, first_name text, last_name text, expires_at timestamp with time zone)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'private', 'public', 'pg_catalog'
AS $function$ select * from private.legacy_session_user(p_token_hash); $function$


-- public.cc_legacy_verify_password(p_username text, p_password text)
CREATE OR REPLACE FUNCTION public.cc_legacy_verify_password(p_username text, p_password text)
 RETURNS TABLE(user_id uuid, username text, role text, branches jsonb, first_name text, last_name text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'private', 'public', 'pg_catalog'
AS $function$ select * from private.legacy_verify_password(p_username,p_password); $function$


-- public.cc_login_attempt_allow(p_ip_hash text, p_user_hash text, p_pair_hash text)
CREATE OR REPLACE FUNCTION public.cc_login_attempt_allow(p_ip_hash text, p_user_hash text, p_pair_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_now timestamptz := clock_timestamp();
  v_window interval := interval '10 minutes';
  v_ip_attempts integer;
  v_user_attempts integer;
  v_pair_attempts integer;
  v_ip_start timestamptz;
  v_user_start timestamptz;
  v_pair_start timestamptz;
  v_allowed boolean;
  v_retry integer := 0;
begin
  if coalesce(length(p_ip_hash),0) < 32
     or coalesce(length(p_user_hash),0) < 32
     or coalesce(length(p_pair_hash),0) < 32 then
    raise exception 'invalid rate-limit key';
  end if;

  delete from public.cc_login_rate_limits
   where updated_at < v_now - interval '1 day';

  insert into public.cc_login_rate_limits as t(scope_key,attempts,window_started_at,updated_at)
  values ('pair:'||p_pair_hash,1,v_now,v_now)
  on conflict(scope_key) do update set
    attempts = case when t.window_started_at < v_now-v_window then 1 else t.attempts+1 end,
    window_started_at = case when t.window_started_at < v_now-v_window then v_now else t.window_started_at end,
    updated_at = v_now
  returning attempts, window_started_at into v_pair_attempts, v_pair_start;

  insert into public.cc_login_rate_limits as t(scope_key,attempts,window_started_at,updated_at)
  values ('user:'||p_user_hash,1,v_now,v_now)
  on conflict(scope_key) do update set
    attempts = case when t.window_started_at < v_now-v_window then 1 else t.attempts+1 end,
    window_started_at = case when t.window_started_at < v_now-v_window then v_now else t.window_started_at end,
    updated_at = v_now
  returning attempts, window_started_at into v_user_attempts, v_user_start;

  insert into public.cc_login_rate_limits as t(scope_key,attempts,window_started_at,updated_at)
  values ('ip:'||p_ip_hash,1,v_now,v_now)
  on conflict(scope_key) do update set
    attempts = case when t.window_started_at < v_now-v_window then 1 else t.attempts+1 end,
    window_started_at = case when t.window_started_at < v_now-v_window then v_now else t.window_started_at end,
    updated_at = v_now
  returning attempts, window_started_at into v_ip_attempts, v_ip_start;

  v_allowed := v_pair_attempts <= 10 and v_user_attempts <= 30 and v_ip_attempts <= 60;

  if not v_allowed then
    if v_pair_attempts > 10 then v_retry := greatest(v_retry, ceil(extract(epoch from (v_pair_start+v_window-v_now)))::int); end if;
    if v_user_attempts > 30 then v_retry := greatest(v_retry, ceil(extract(epoch from (v_user_start+v_window-v_now)))::int); end if;
    if v_ip_attempts > 60 then v_retry := greatest(v_retry, ceil(extract(epoch from (v_ip_start+v_window-v_now)))::int); end if;
  end if;

  return jsonb_build_object(
    'allowed',v_allowed,
    'retry_after_seconds',greatest(v_retry,0),
    'pair_attempts',v_pair_attempts,
    'user_attempts',v_user_attempts,
    'ip_attempts',v_ip_attempts
  );
end;
$function$


-- public.cc_next_counter(counter_name text)
CREATE OR REPLACE FUNCTION public.cc_next_counter(counter_name text)
 RETURNS bigint
 LANGUAGE sql
 SET search_path TO 'public'
AS $function$
  update public.cc_counters
     set value = value + 1
   where name = counter_name
  returning value;
$function$


-- public.cc_preserve_branch_identity(p_old_name text, p_new_name text)
CREATE OR REPLACE FUNCTION public.cc_preserve_branch_identity(p_old_name text, p_new_name text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare bid uuid;oldv text:=trim(coalesce(p_old_name,''));newv text:=trim(coalesce(p_new_name,''));
begin if oldv='' or newv='' then raise exception 'branch names are required';end if;bid:=private.cc_branch_id(oldv,false);if bid is null then bid:=private.cc_branch_id(oldv,true);end if;if exists(select 1 from public.cc_branches_core where lower(legacy_name)=lower(newv) and id<>bid) or exists(select 1 from public.cc_branch_aliases where lower(alias)=lower(newv) and branch_id<>bid) then raise exception 'new branch name belongs to another branch';end if;insert into public.cc_branch_aliases(alias,branch_id) values(oldv,bid) on conflict(alias) do update set branch_id=excluded.branch_id;insert into public.cc_branch_aliases(alias,branch_id) values(newv,bid) on conflict(alias) do update set branch_id=excluded.branch_id;update public.cc_branches_core set legacy_name=newv,name_en=case when name_en=oldv then newv else name_en end,active=true,updated_at=now() where id=bid;return bid;end $function$


-- public.cc_quote_customer_order_secure(p_customer_id uuid, p_address_id uuid, p_items jsonb, p_delivery_when text, p_scheduled_at timestamp with time zone, p_now timestamp with time zone)
CREATE OR REPLACE FUNCTION public.cc_quote_customer_order_secure(p_customer_id uuid, p_address_id uuid, p_items jsonb, p_delivery_when text DEFAULT 'now'::text, p_scheduled_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_now timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare cust record;addr record;route jsonb;req jsonb;mi record;q int;opts jsonb;oid_text text;oid uuid;grp record;selected_count int;opt record;mod_total numeric;unitv numeric;subtotalv numeric:=0;lines jsonb:='[]';mods jsonb;notev text;
begin
 select * into cust from public.cc_customers_core where id=p_customer_id;if cust is null then raise exception 'customer not found';end if;if cust.blacklist then raise exception 'customer account is blocked';end if;
 select * into addr from public.cc_customer_addresses_core where id=p_address_id and customer_id=p_customer_id and is_active;if addr is null then raise exception 'address not found';end if;
 route:=public.cc_route_order_secure(addr.area,p_delivery_when,p_scheduled_at,p_now);if not coalesce((route->>'ok')::boolean,false) then raise exception '%',coalesce(route->>'reason','No branch available');end if;
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)=0 then raise exception 'order items are required';end if;
 for req in select value from jsonb_array_elements(p_items) loop
  select i.*,c.name_en category_name,c.is_active category_active into mi from public.cc_menu_items_core i left join public.cc_menu_categories_core c on c.id=i.category_id where i.sku=req->>'sku' and i.is_active and i.legacy_present;if mi is null or not coalesce(mi.category_active,true) then raise exception 'item % is unavailable',coalesce(req->>'sku','');end if;
  begin q:=greatest(1,least(99,coalesce(nullif(req->>'qty','')::int,1)));exception when others then q:=1;end;
  if exists(select 1 from public.cc_branch_item_availability_core a where a.branch_id=(route->>'branchId')::uuid and a.item_id=mi.id and not a.available) then raise exception 'item % is sold out at selected branch',mi.sku;end if;
  opts:=case when jsonb_typeof(req->'optionIds')='array' then req->'optionIds' else '[]'::jsonb end;mods:='[]';mod_total:=0;
  for grp in select * from public.cc_menu_modifier_groups_core where item_id=mi.id and is_active order by sort_order loop
   select count(*) into selected_count from jsonb_array_elements_text(opts) x join public.cc_menu_modifier_options_core mo on mo.id::text=x.value and mo.group_id=grp.id and mo.is_active;
   if selected_count<grp.min_select or selected_count>grp.max_select then raise exception 'invalid choices for %',grp.name_en;end if;
  end loop;
  for oid_text in select value from jsonb_array_elements_text(opts) loop
   begin oid:=oid_text::uuid;exception when others then raise exception 'invalid modifier option';end;
   select mo.*,mg.item_id into opt from public.cc_menu_modifier_options_core mo join public.cc_menu_modifier_groups_core mg on mg.id=mo.group_id where mo.id=oid and mo.is_active and mg.is_active and mg.item_id=mi.id;if opt is null then raise exception 'modifier option does not belong to item %',mi.sku;end if;mod_total:=mod_total+opt.price_delta;mods:=mods||jsonb_build_array(jsonb_build_object('optionId',opt.id,'name',opt.name_en,'price',opt.price_delta));
  end loop;
  unitv:=mi.price+mod_total;notev:=case when mi.allow_item_notes then left(coalesce(req->>'note',''),500) else '' end;subtotalv:=subtotalv+q*unitv;lines:=lines||jsonb_build_array(jsonb_build_object('sku',mi.sku,'qty',q,'name',mi.name_en,'category',coalesce(mi.category_name,''),'basePrice',mi.price,'modifiers',mods,'unitPrice',unitv,'note',notev));
 end loop;
 return jsonb_build_object('customerId',cust.id,'addressId',addr.id,'address',jsonb_build_object('id',coalesce(addr.legacy_address_id,addr.id::text),'label',addr.label,'city',addr.city,'area',addr.area,'street',addr.street,'details',addr.details,'latitude',addr.latitude,'longitude',addr.longitude),'items',lines,'route',route,'subtotal',subtotalv,'deliveryFee',(route->>'deliveryFee')::numeric,'discount',0,'rawTotal',subtotalv+(route->>'deliveryFee')::numeric,'finalTotal',round((subtotalv+(route->>'deliveryFee')::numeric)/250)*250);
end $function$


-- public.cc_replace_shared_modifier_catalog(p_groups jsonb, p_assignments jsonb, p_actor_user_id uuid, p_actor_label text, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_replace_shared_modifier_catalog(p_groups jsonb, p_assignments jsonb, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_label text DEFAULT NULL::text, p_actor_role text DEFAULT 'Admin'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare
  g jsonb; o jsonb; e record; code_text text; option_code text;
  gid uuid; itemid uuid; groupid uuid; idx integer; oidx integer; nowv timestamptz:=now();
  typ text; req boolean; minv integer; maxv integer; pricev numeric;
begin
  if jsonb_typeof(coalesce(p_groups,'[]'::jsonb)) <> 'array' then raise exception 'groups must be an array'; end if;
  if jsonb_typeof(coalesce(p_assignments,'{}'::jsonb)) <> 'object' then raise exception 'assignments must be an object'; end if;

  create temporary table if not exists _cc_seen_groups(code text primary key) on commit drop;
  truncate _cc_seen_groups;
  idx:=0;
  for g in select value from jsonb_array_elements(coalesce(p_groups,'[]'::jsonb)) loop
    idx:=idx+1;
    code_text:=trim(coalesce(g->>'id',g->>'code',''));
    if code_text='' then raise exception 'Modifier group code/id is required'; end if;
    if trim(coalesce(g->>'nameEn',g->>'name',''))='' then raise exception 'English group name is required for %',code_text; end if;
    typ:=case when lower(coalesce(g->>'type','multi'))='single' then 'single' else 'multi' end;
    begin req:=coalesce((g->>'required')::boolean,false); exception when others then req:=false; end;
    begin minv:=greatest(0,coalesce(nullif(g->>'minSelect','')::integer,case when req then 1 else 0 end)); exception when others then minv:=case when req then 1 else 0 end; end;
    begin maxv:=greatest(1,coalesce(nullif(g->>'maxSelect','')::integer,case when typ='single' then 1 else 99 end)); exception when others then maxv:=case when typ='single' then 1 else 99 end; end;
    if typ='single' then maxv:=1; minv:=least(minv,1); end if;
    if minv>maxv then raise exception 'Minimum selections cannot exceed maximum for %',code_text; end if;

    insert into public.cc_modifier_groups_shared(code,name_en,name_ar,selection_type,required,min_select,max_select,is_active,sort_order,updated_at)
    values(code_text,trim(coalesce(g->>'nameEn',g->>'name')),nullif(trim(coalesce(g->>'nameAr','')),''),typ,req,minv,maxv,coalesce((g->>'active')::boolean,true),coalesce(nullif(g->>'sort','')::integer,idx-1),nowv)
    on conflict(code) do update set name_en=excluded.name_en,name_ar=excluded.name_ar,selection_type=excluded.selection_type,required=excluded.required,min_select=excluded.min_select,max_select=excluded.max_select,is_active=excluded.is_active,sort_order=excluded.sort_order,updated_at=nowv
    returning id into gid;
    insert into _cc_seen_groups(code) values(code_text) on conflict do nothing;

    create temporary table if not exists _cc_seen_options(code text primary key) on commit drop;
    truncate _cc_seen_options;
    oidx:=0;
    for o in select value from jsonb_array_elements(case when jsonb_typeof(g->'options')='array' then g->'options' else '[]'::jsonb end) loop
      oidx:=oidx+1;
      option_code:=trim(coalesce(o->>'id',o->>'code',''));
      if option_code='' then option_code:=code_text||'_OPT_'||oidx::text; end if;
      if trim(coalesce(o->>'nameEn',o->>'name',''))='' then raise exception 'English option name is required for group %',code_text; end if;
      begin pricev:=greatest(0,coalesce(nullif(o->>'price','')::numeric,0)); exception when others then pricev:=0; end;
      insert into public.cc_modifier_options_shared(group_id,code,name_en,name_ar,price_delta,is_active,sort_order,updated_at)
      values(gid,option_code,trim(coalesce(o->>'nameEn',o->>'name')),nullif(trim(coalesce(o->>'nameAr','')),''),pricev,coalesce((o->>'active')::boolean,true),coalesce(nullif(o->>'sort','')::integer,oidx-1),nowv)
      on conflict(group_id,code) do update set name_en=excluded.name_en,name_ar=excluded.name_ar,price_delta=excluded.price_delta,is_active=excluded.is_active,sort_order=excluded.sort_order,updated_at=nowv;
      insert into _cc_seen_options(code) values(option_code) on conflict do nothing;
    end loop;
    delete from public.cc_modifier_options_shared x where x.group_id=gid and not exists(select 1 from _cc_seen_options s where s.code=x.code);
  end loop;

  delete from public.cc_modifier_groups_shared x where not exists(select 1 from _cc_seen_groups s where s.code=x.code);
  delete from public.cc_menu_item_modifier_groups_shared where true;

  for e in select key,value from jsonb_each(coalesce(p_assignments,'{}'::jsonb)) loop
    select id into itemid from public.cc_menu_items_core where sku=e.key and legacy_present limit 1;
    if itemid is null then raise exception 'Unknown menu SKU in modifier assignments: %',e.key; end if;
    if jsonb_typeof(e.value)<>'array' then raise exception 'Assignments for % must be an array',e.key; end if;
    idx:=0;
    for code_text in select value #>> '{}' from jsonb_array_elements(e.value) loop
      idx:=idx+1;
      select id into groupid from public.cc_modifier_groups_shared where code=code_text;
      if groupid is null then raise exception 'Unknown modifier group code in assignments: %',code_text; end if;
      insert into public.cc_menu_item_modifier_groups_shared(item_id,group_id,sort_order,is_active,updated_at)
      values(itemid,groupid,idx-1,true,nowv)
      on conflict(item_id,group_id) do update set sort_order=excluded.sort_order,is_active=true,updated_at=nowv;
    end loop;
  end loop;

  perform private.cc_materialize_shared_modifiers(nowv,p_actor_user_id,p_actor_label,p_actor_role);
  return public.cc_shared_modifier_catalog_snapshot();
end
$function$


-- public.cc_route_order_secure(p_area text, p_delivery_when text, p_scheduled_at timestamp with time zone, p_now timestamp with time zone)
CREATE OR REPLACE FUNCTION public.cc_route_order_secure(p_area text, p_delivery_when text DEFAULT 'now'::text, p_scheduled_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_now timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare r record;dt timestamptz;mins_away numeric;check_busy boolean;ps jsonb;cs jsonb;c record;chosen uuid;chosen_name text;delayv int;attempts jsonb:='[]';base_eta int;selection text;
begin
 select * into r from public.cc_area_routes_core where normalized_area=private.cc_area_norm(p_area) and active limit 1;if r is null then return jsonb_build_object('ok',false,'error','AREA_NOT_CONFIGURED','reason','No area routing rule');end if;
 if p_delivery_when='later' then if p_scheduled_at is null then return jsonb_build_object('ok',false,'error','SCHEDULE_REQUIRED','reason','Scheduled time is required');end if;dt:=p_scheduled_at;else dt:=p_now;end if;base_eta:=greatest(1,coalesce(r.base_eta_minutes,45));mins_away:=extract(epoch from(dt-p_now))/60.0;check_busy:=p_delivery_when<>'later' or mins_away<=greatest(15,base_eta);
 ps:=private.cc_branch_route_state(r.primary_branch_id,dt,check_busy,p_now);attempts:=attempts||jsonb_build_array(jsonb_build_object('branchId',r.primary_branch_id,'branch',(select legacy_name from public.cc_branches_core where id=r.primary_branch_id),'coverage','primary')||ps);
 if coalesce((ps->>'ok')::boolean,false) then chosen:=r.primary_branch_id;chosen_name:=(select legacy_name from public.cc_branches_core where id=chosen);delayv:=case when check_busy then greatest(0,coalesce((ps->>'delayMinutes')::int,0)) else 0 end;return jsonb_build_object('ok',true,'routeId',r.id,'legacyRouteId',r.legacy_id,'area',r.area,'branchId',chosen,'branch',chosen_name,'primaryBranchId',r.primary_branch_id,'primaryBranch',chosen_name,'rerouted',false,'reason','Primary branch available','deliveryFee',r.delivery_fee,'etaBase',base_eta,'delayMinutes',delayv,'eta',base_eta+delayv,'attempts',attempts);end if;
 for c in select rb.rank,b.id,b.legacy_name,private.cc_branch_route_state(b.id,dt,check_busy,p_now) st from public.cc_area_route_backups_core rb join public.cc_branches_core b on b.id=rb.branch_id where rb.route_id=r.id and rb.active and b.active and b.id<>r.primary_branch_id order by case when r.backup_mode='manual' then rb.rank end asc,case when r.backup_mode='manual' then ((private.cc_branch_route_state(b.id,dt,check_busy,p_now)->>'loadRatio')::numeric) end asc,case when r.backup_mode='auto' then ((private.cc_branch_route_state(b.id,dt,check_busy,p_now)->>'loadRatio')::numeric) end asc,case when r.backup_mode='auto' then ((private.cc_branch_route_state(b.id,dt,check_busy,p_now)->>'count')::int) end asc,case when r.backup_mode='auto' then rb.rank end asc,b.legacy_name loop
  cs:=c.st;attempts:=attempts||jsonb_build_array(jsonb_build_object('branchId',c.id,'branch',c.legacy_name,'coverage','backup','rank',c.rank)||cs);
  if coalesce((cs->>'ok')::boolean,false) then chosen:=c.id;chosen_name:=c.legacy_name;delayv:=case when check_busy then greatest(0,coalesce((cs->>'delayMinutes')::int,0)) else 0 end;selection:=case when r.backup_mode='manual' then 'manual rank #'||c.rank else 'auto load '||coalesce(cs->>'count','0')||'/'||coalesce(cs->>'max','8') end;return jsonb_build_object('ok',true,'routeId',r.id,'legacyRouteId',r.legacy_id,'area',r.area,'branchId',chosen,'branch',chosen_name,'primaryBranchId',r.primary_branch_id,'primaryBranch',(select legacy_name from public.cc_branches_core where id=r.primary_branch_id),'rerouted',true,'reason',(select legacy_name from public.cc_branches_core where id=r.primary_branch_id)||' '||coalesce(ps->>'reason','unavailable')||' → '||chosen_name||' ('||selection||')','backupMode',r.backup_mode,'deliveryFee',r.delivery_fee,'etaBase',base_eta,'delayMinutes',delayv,'eta',base_eta+delayv,'attempts',attempts);end if;
 end loop;
 return jsonb_build_object('ok',false,'error','NO_BRANCH_AVAILABLE','reason','No available branch','routeId',r.id,'area',r.area,'primaryBranchId',r.primary_branch_id,'attempts',attempts);
end $function$


-- public.cc_set_android_ui_config(p_config jsonb, p_note text)
CREATE OR REPLACE FUNCTION public.cc_set_android_ui_config(p_config jsonb, p_note text DEFAULT ''::text)
 RETURNS TABLE(version bigint, config jsonb, note text, created_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_new public.cc_android_ui_config_versions%rowtype;
begin
  if p_config is null or jsonb_typeof(p_config) <> 'object' then
    raise exception 'config must be a JSON object';
  end if;
  update public.cc_android_ui_config_versions set is_active = false where is_active = true;
  insert into public.cc_android_ui_config_versions(config, note, is_active)
  values (p_config, coalesce(p_note,''), true)
  returning * into v_new;
  return query select v_new.version, v_new.config, v_new.note, v_new.created_at;
end;
$function$


-- public.cc_set_availability_atomic_v1(p_branch text, p_sku text, p_available boolean, p_actor_user_id uuid, p_actor_label text, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_set_availability_atomic_v1(p_branch text, p_sku text, p_available boolean, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_label text DEFAULT NULL::text, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare
  v_state jsonb;
  v_branch jsonb;
  v_now timestamptz := clock_timestamp();
begin
  perform set_config('statement_timeout', '5s', true);
  if not private.cc_is_configured_branch(p_branch) then raise exception 'invalid branch'; end if;
  if coalesce(trim(p_sku), '') = '' then raise exception 'sku is required'; end if;
  if not exists (select 1 from public.cc_menu_items_core where sku = p_sku and is_active = true) then raise exception 'unknown or inactive sku'; end if;

  select value into v_state from public.cc_live_state where key = 'cc6_avail' for update;
  if v_state is null or jsonb_typeof(v_state) <> 'object' then v_state := '{}'::jsonb; end if;
  v_branch := coalesce(v_state -> p_branch, '{}'::jsonb);
  if jsonb_typeof(v_branch) <> 'object' then v_branch := '{}'::jsonb; end if;
  v_branch := jsonb_set(v_branch, array[p_sku], to_jsonb(p_available), true);
  v_state := jsonb_set(v_state, array[p_branch], v_branch, true);

  update public.cc_live_state
     set value = v_state,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor_label,
         updated_by_role = p_actor_role
   where key = 'cc6_avail';
  if not found then
    insert into public.cc_live_state(key, value, updated_at, updated_by_user_id, updated_by_label, updated_by_role)
    values ('cc6_avail', v_state, v_now, p_actor_user_id, p_actor_label, p_actor_role);
  end if;

  return jsonb_build_object('branch', p_branch, 'sku', p_sku, 'available', p_available, 'state', v_state, 'updatedAt', v_now);
end
$function$


-- public.cc_set_modifier_availability_atomic_v1(p_branch text, p_option_id text, p_available boolean, p_actor_user_id uuid, p_actor_label text, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_set_modifier_availability_atomic_v1(p_branch text, p_option_id text, p_available boolean, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_label text DEFAULT NULL::text, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare
  v_catalog jsonb;
  v_state jsonb;
  v_branch jsonb;
  v_now timestamptz:=clock_timestamp();
  v_exists boolean:=false;
begin
  perform set_config('statement_timeout','5s',true);
  if not private.cc_is_configured_branch(p_branch) then raise exception 'invalid branch';end if;
  if coalesce(trim(p_option_id),'')='' then raise exception 'modifier option is required';end if;
  select value into v_catalog from public.cc_live_state where key='cc74_item_mods';
  select exists(
    select 1
      from jsonb_array_elements(coalesce(v_catalog->'__modifier_groups','[]'::jsonb)) g,
           jsonb_array_elements(coalesce(g->'options','[]'::jsonb)) o
     where coalesce(o->>'id','')=p_option_id
       and coalesce(lower(o->>'active'),'true')<>'false'
       and coalesce(lower(g->>'active'),'true')<>'false'
  ) into v_exists;
  if not v_exists then raise exception 'unknown or inactive modifier option';end if;

  select value into v_state from public.cc_live_state where key='cc6_modifier_avail' for update;
  if jsonb_typeof(v_state)<>'object' then v_state:='{}'::jsonb;end if;
  v_branch:=coalesce(v_state->p_branch,'{}'::jsonb);
  if jsonb_typeof(v_branch)<>'object' then v_branch:='{}'::jsonb;end if;
  v_branch:=jsonb_set(v_branch,array[p_option_id],to_jsonb(p_available),true);
  v_state:=jsonb_set(v_state,array[p_branch],v_branch,true);
  update public.cc_live_state set value=v_state,updated_at=v_now,updated_by_user_id=p_actor_user_id,
    updated_by_label=p_actor_label,updated_by_role=p_actor_role where key='cc6_modifier_avail';
  return jsonb_build_object('branch',p_branch,'option',p_option_id,'available',p_available,'state',v_state,'updatedAt',v_now);
end
$function$


-- public.cc_shared_modifier_catalog_snapshot()
CREATE OR REPLACE FUNCTION public.cc_shared_modifier_catalog_snapshot()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
with group_rows as (
  select g.id,g.code,g.name_en,g.name_ar,g.selection_type,g.required,g.min_select,g.max_select,g.is_active,g.sort_order,
    coalesce((select jsonb_agg(jsonb_build_object(
      'id',o.code,'nameEn',o.name_en,'nameAr',coalesce(o.name_ar,''),'price',o.price_delta,
      'active',o.is_active,'sort',o.sort_order
    ) order by o.sort_order,o.name_en) from public.cc_modifier_options_shared o where o.group_id=g.id),'[]'::jsonb) as options
  from public.cc_modifier_groups_shared g
), assignments as (
  select coalesce(jsonb_object_agg(i.sku,coalesce(x.ids,'[]'::jsonb)),'{}'::jsonb) as obj
  from public.cc_menu_items_core i
  left join lateral (
    select jsonb_agg(to_jsonb(g.code) order by l.sort_order,g.sort_order,g.name_en) ids
    from public.cc_menu_item_modifier_groups_shared l
    join public.cc_modifier_groups_shared g on g.id=l.group_id
    where l.item_id=i.id and l.is_active
  ) x on true
  where i.legacy_present
)
select jsonb_build_object(
  'version',1,
  'groups',coalesce((select jsonb_agg(jsonb_build_object(
    'id',code,'nameEn',name_en,'nameAr',coalesce(name_ar,''),'type',selection_type,'required',required,
    'minSelect',min_select,'maxSelect',max_select,'active',is_active,'sort',sort_order,'options',options
  ) order by sort_order,name_en) from group_rows),'[]'::jsonb),
  'assignments',(select obj from assignments),
  'updatedAt',now()
)
$function$


-- public.cc_sync_core_from_live_state()
CREATE OR REPLACE FUNCTION public.cc_sync_core_from_live_state()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare removed text;added text;removed_count int;added_count int;
begin
 if new.key='cc6_branches' then perform private.cc_sync_branches(new.value,new.updated_at);
 elsif new.key='cc6_branch_load' then
  if tg_op='UPDATE' and jsonb_typeof(old.value)='object' and jsonb_typeof(new.value)='object' then
   select count(*),min(k) into removed_count,removed from jsonb_object_keys(old.value) k where not(new.value?k);select count(*),min(k) into added_count,added from jsonb_object_keys(new.value) k where not(old.value?k);
   if removed_count=1 and added_count=1 and removed<>added then perform public.cc_preserve_branch_identity(removed,added);end if;
  end if;
  perform private.cc_sync_branch_load(new.value,new.updated_at,new.updated_by_user_id,new.updated_by_label);
 elsif new.key='cc6_hours' then perform private.cc_sync_hours(new.value,new.updated_at);
 elsif new.key='cc6_customers' then perform private.cc_sync_customers(new.value,new.updated_at);
 elsif new.key='cc76_categories' then perform private.cc_sync_categories(new.value,new.updated_at);
 elsif new.key='cc74_menu' then perform private.cc_sync_menu(new.value,new.updated_at);
 elsif new.key='cc6_layout' then perform private.cc_sync_layout(new.value,new.updated_at);
 elsif new.key='cc74_item_mods' then perform private.cc_sync_modifiers(new.value,new.updated_at);
 elsif new.key='cc6_avail' then perform private.cc_sync_availability(new.value,new.updated_at,new.updated_by_user_id,new.updated_by_label);
 elsif new.key='cc6_area_routes' then perform private.cc_sync_routes(new.value,new.updated_at);
 elsif new.key='cc6_orders' then perform private.cc_sync_orders(new.value,new.updated_at);
 elsif new.key='cc6_audit' then perform private.cc_sync_audit_metadata(new.value);
 end if;return new;
end $function$


-- public.cc_transition_order_atomic(p_order_id text, p_expected_status text, p_new_status text, p_actor text, p_actor_branch text)
CREATE OR REPLACE FUNCTION public.cc_transition_order_atomic(p_order_id text, p_expected_status text, p_new_status text, p_actor text, p_actor_branch text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare v_orders jsonb;v_order jsonb;v_idx integer;v_current_status text;v_now timestamptz:=clock_timestamp();v_history jsonb;
begin
 perform set_config('city_center.secure_order_write','1',true);
 if p_new_status not in('accepted','dispatched','delivered') then raise exception 'invalid target status';end if;
 select value into v_orders from public.cc_live_state where key='cc6_orders' for update;
 select(ord-1)::int,elem into v_idx,v_order from jsonb_array_elements(coalesce(v_orders,'[]'::jsonb)) with ordinality t(elem,ord) where elem->>'id'=p_order_id limit 1;
 if v_order is null then raise exception 'order not found';end if;
 if p_actor_branch is not null and coalesce(v_order->>'branch','')<>p_actor_branch then raise exception 'order belongs to another branch';end if;
 v_current_status:=coalesce(v_order->>'status','waiting');
 if v_current_status=p_new_status then return jsonb_build_object('changed',false,'order',v_order,'updatedAt',(select updated_at from public.cc_live_state where key='cc6_orders'));end if;
 if coalesce(p_expected_status,'')<>'' and v_current_status<>p_expected_status then raise exception 'status conflict: expected %, current %',p_expected_status,v_current_status;end if;
 if not((v_current_status='waiting' and p_new_status='accepted')or(v_current_status='accepted' and p_new_status='dispatched')or(v_current_status='dispatched' and p_new_status='delivered')) then raise exception 'invalid status transition: % -> %',v_current_status,p_new_status;end if;
 v_history:=coalesce(v_order->'statusHistory','[]'::jsonb)||jsonb_build_array(jsonb_build_object('status',p_new_status,'at',to_jsonb(v_now),'by',p_actor));
 v_order:=jsonb_set(v_order,'{status}',to_jsonb(p_new_status),true);v_order:=jsonb_set(v_order,'{statusHistory}',v_history,true);
 if p_new_status='accepted' then v_order:=jsonb_set(v_order,'{acceptedAt}',to_jsonb(v_now),true);elsif p_new_status='dispatched' then v_order:=jsonb_set(v_order,'{dispatchedAt}',to_jsonb(v_now),true);elsif p_new_status='delivered' then v_order:=jsonb_set(v_order,'{deliveredAt}',to_jsonb(v_now),true);end if;
 v_orders:=jsonb_set(v_orders,array[v_idx::text],v_order,false);update public.cc_live_state set value=v_orders,updated_at=v_now where key='cc6_orders';return jsonb_build_object('changed',true,'order',v_order,'updatedAt',v_now);
end $function$


-- public.cc_transition_order_atomic_v2(p_order_id text, p_expected_status text, p_new_status text, p_actor text, p_actor_branch text, p_cancel_reason text, p_cancel_details text, p_actor_user_id uuid, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_transition_order_atomic_v2(p_order_id text, p_expected_status text, p_new_status text, p_actor text, p_actor_branch text DEFAULT NULL::text, p_cancel_reason text DEFAULT NULL::text, p_cancel_details text DEFAULT NULL::text, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_orders jsonb;v_order jsonb;v_idx integer;v_current text;v_role text:=coalesce(p_actor_role,'');
  v_now timestamptz:=clock_timestamp();v_history jsonb;v_reason text:=left(trim(coalesce(p_cancel_reason,'')),200);
  v_details text:=left(trim(coalesce(p_cancel_details,'')),500);v_revision jsonb;
begin
  perform set_config('statement_timeout','5s',true);
  perform set_config('city_center.secure_order_write','1',true);
  p_new_status:=lower(trim(coalesce(p_new_status,'')));
  if p_new_status not in('accepted','dispatched','delivered','failed','cancelled') then raise exception 'invalid target status';end if;
  if v_role not in('Branch Manager','Call Center Agent','Admin') then raise exception 'role is not allowed to update orders';end if;
  select value into v_orders from public.cc_live_state where key='cc6_orders' for update;
  select(ord-1)::integer,elem into v_idx,v_order from jsonb_array_elements(coalesce(v_orders,'[]'::jsonb)) with ordinality t(elem,ord)
   where elem->>'id'=p_order_id limit 1;
  if v_order is null then raise exception 'order not found';end if;
  if p_actor_branch is not null and coalesce(v_order->>'branch','')<>p_actor_branch then raise exception 'order belongs to another branch';end if;
  v_current:=lower(coalesce(v_order->>'status','waiting'));
  if v_current=p_new_status then return jsonb_build_object('changed',false,'order',v_order,'updatedAt',(select updated_at from public.cc_live_state where key='cc6_orders'));end if;
  if coalesce(p_expected_status,'')<>'' and v_current<>lower(p_expected_status) then
    raise exception 'status conflict: expected %, current %',p_expected_status,v_current;
  end if;

  if v_role='Branch Manager' then
    if not((v_current='waiting' and p_new_status in('accepted','cancelled')) or
           (v_current='accepted' and p_new_status='dispatched') or
           (v_current='dispatched' and p_new_status in('delivered','failed'))) then
      raise exception 'branch is not allowed to perform this transition';
    end if;
  elsif v_role='Call Center Agent' then
    if p_new_status<>'cancelled' or v_current not in('waiting','accepted') then
      raise exception 'call center may only cancel waiting or accepted orders';
    end if;
  else
    if not((v_current='waiting' and p_new_status in('accepted','cancelled')) or
           (v_current='accepted' and p_new_status in('dispatched','cancelled')) or
           (v_current='dispatched' and p_new_status in('delivered','failed','cancelled')) or
           (v_current in('failed','delivered') and p_new_status='cancelled')) then
      raise exception 'invalid admin status transition: % -> %',v_current,p_new_status;
    end if;
  end if;
  if p_new_status='cancelled' and v_reason='' then raise exception 'cancellation reason is required';end if;
  if p_new_status='failed' and (v_reason='' or v_details='') then raise exception 'failed delivery reason and details are required';end if;
  v_history:=case when jsonb_typeof(v_order->'statusHistory')='array' then v_order->'statusHistory' else '[]'::jsonb end;
  v_history:=v_history||jsonb_build_array(jsonb_build_object(
    'status',case when p_new_status='cancelled' then 'cancelled: '||v_reason when p_new_status='failed' then 'failed delivery: '||v_reason else p_new_status end,
    'at',v_now,'by',p_actor));
  v_order:=jsonb_set(v_order,'{status}',to_jsonb(p_new_status),true);
  v_order:=jsonb_set(v_order,'{statusHistory}',v_history,true);
  if p_new_status='accepted' then v_order:=jsonb_set(v_order,'{acceptedAt}',to_jsonb(v_now),true);
  elsif p_new_status='dispatched' then v_order:=jsonb_set(v_order,'{dispatchedAt}',to_jsonb(v_now),true);
  elsif p_new_status='delivered' then v_order:=jsonb_set(v_order,'{deliveredAt}',to_jsonb(v_now),true);
  elsif p_new_status='failed' then
    v_order:=jsonb_set(v_order,'{failedAt}',to_jsonb(v_now),true);
    v_order:=jsonb_set(v_order,'{failedReason}',to_jsonb(v_reason),true);
    v_order:=jsonb_set(v_order,'{failedDetails}',to_jsonb(v_details),true);
    v_order:=jsonb_set(v_order,'{deliveryIssue}',to_jsonb(v_reason||': '||v_details),true);
  else
    v_order:=jsonb_set(v_order,'{cancelledAt}',to_jsonb(v_now),true);
    v_order:=jsonb_set(v_order,'{cancelNoticeAt}',to_jsonb(v_now),true);
    v_order:=jsonb_set(v_order,'{cancelReason}',to_jsonb(v_reason),true);
    v_order:=jsonb_set(v_order,'{cancelDetails}',to_jsonb(v_details),true);
    v_order:=v_order-'noteNotice';
    if v_order?'revision' then
      v_revision:=coalesce(v_order->'revision','{}'::jsonb)||jsonb_build_object('closedAt',v_now,'closedReason','order cancelled');
      v_order:=jsonb_set(v_order,'{revision}',v_revision,true);
      v_order:=jsonb_set(v_order,'{revisionAck}','true'::jsonb,true);
      v_order:=jsonb_set(v_order,'{revisionAckAt}',to_jsonb(v_now),true);
    end if;
  end if;
  v_orders:=jsonb_set(v_orders,array[v_idx::text],v_order,false);
  update public.cc_live_state set value=v_orders,updated_at=v_now,updated_by_user_id=p_actor_user_id,
    updated_by_label=p_actor,updated_by_role=p_actor_role where key='cc6_orders';
  return jsonb_build_object('changed',true,'order',v_order,'updatedAt',v_now);
end
$function$


-- public.cc_transition_order_atomic_v3(p_order_id text, p_expected_status text, p_expected_content_version integer, p_new_status text, p_actor text, p_actor_branch text, p_cancel_reason text, p_cancel_details text, p_actor_user_id uuid, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_transition_order_atomic_v3(p_order_id text, p_expected_status text, p_expected_content_version integer, p_new_status text, p_actor text, p_actor_branch text DEFAULT NULL::text, p_cancel_reason text DEFAULT NULL::text, p_cancel_details text DEFAULT NULL::text, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_orders jsonb; v_order jsonb; v_idx integer; v_current text;
  v_role text := coalesce(p_actor_role, ''); v_now timestamptz := clock_timestamp();
  v_history jsonb; v_reason text := left(trim(coalesce(p_cancel_reason, '')), 200);
  v_details text := left(trim(coalesce(p_cancel_details, '')), 500); v_revision jsonb;
  v_content_version integer;
begin
  perform set_config('statement_timeout', '5s', true);
  perform set_config('city_center.secure_order_write', '1', true);
  p_new_status := lower(trim(coalesce(p_new_status, '')));
  if p_new_status not in ('accepted','dispatched','delivered','failed','cancelled') then raise exception 'invalid target status'; end if;
  if v_role not in ('Branch Manager','Call Center Agent','Admin') then raise exception 'role is not allowed to update orders'; end if;
  select value into v_orders from public.cc_live_state where key = 'cc6_orders' for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id limit 1;
  if v_order is null then raise exception 'order not found'; end if;
  if p_actor_branch is not null and coalesce(v_order ->> 'branch', '') <> p_actor_branch then raise exception 'order belongs to another branch'; end if;
  v_current := lower(coalesce(v_order ->> 'status', 'waiting'));
  v_content_version := greatest(1, coalesce(nullif(v_order ->> 'contentVersion', '')::integer, 1));
  if v_current = p_new_status then return jsonb_build_object('changed', false, 'order', v_order, 'updatedAt', (select updated_at from public.cc_live_state where key='cc6_orders')); end if;
  if coalesce(p_expected_status, '') <> '' and v_current <> lower(p_expected_status) then raise exception 'status conflict: expected %, current %', p_expected_status, v_current; end if;
  if v_current = 'waiting' and p_new_status = 'accepted' and v_content_version <> greatest(1, coalesce(p_expected_content_version, 1)) then
    raise exception 'order contents changed: refresh and accept the latest version';
  end if;
  if v_current = 'accepted' and p_new_status = 'dispatched' then
    if (v_order ? 'revision' and coalesce((v_order ->> 'revisionAck')::boolean, false) = false)
       or (v_order ? 'noteNotice' and not exists(
         select 1 from jsonb_array_elements(coalesce(v_order -> 'statusHistory', '[]'::jsonb)) h
          where h ->> 'status' = 'note acknowledged:' || coalesce(v_order #>> '{noteNotice,id}', v_order #>> '{noteNotice,at}', '')
       )) then
      raise exception 'acknowledge the pending order change before dispatch';
    end if;
  end if;
  if v_role = 'Branch Manager' then
    if not ((v_current='waiting' and p_new_status in ('accepted','cancelled')) or (v_current='accepted' and p_new_status='dispatched') or (v_current='dispatched' and p_new_status in ('delivered','failed'))) then raise exception 'branch is not allowed to perform this transition'; end if;
  elsif v_role = 'Call Center Agent' then
    if p_new_status <> 'cancelled' or v_current not in ('waiting','accepted') then raise exception 'call center may only cancel waiting or accepted orders'; end if;
  else
    if not ((v_current='waiting' and p_new_status in ('accepted','cancelled')) or (v_current='accepted' and p_new_status in ('dispatched','cancelled')) or (v_current='dispatched' and p_new_status in ('delivered','failed','cancelled')) or (v_current in ('failed','delivered') and p_new_status='cancelled')) then raise exception 'invalid admin status transition: % -> %', v_current, p_new_status; end if;
  end if;
  if p_new_status='cancelled' and v_reason='' then raise exception 'cancellation reason is required'; end if;
  if p_new_status='failed' and (v_reason='' or v_details='') then raise exception 'failed delivery reason and details are required'; end if;
  v_history := case when jsonb_typeof(v_order -> 'statusHistory')='array' then v_order -> 'statusHistory' else '[]'::jsonb end;
  v_history := v_history || jsonb_build_array(jsonb_build_object('status', case when p_new_status='cancelled' then 'cancelled: '||v_reason when p_new_status='failed' then 'failed delivery: '||v_reason else p_new_status end, 'at',v_now,'by',p_actor,'contentVersion',v_content_version));
  v_order := jsonb_set(v_order,'{status}',to_jsonb(p_new_status),true);
  v_order := jsonb_set(v_order,'{statusHistory}',v_history,true);
  if p_new_status='accepted' then v_order:=jsonb_set(v_order,'{acceptedAt}',to_jsonb(v_now),true);
  elsif p_new_status='dispatched' then v_order:=jsonb_set(v_order,'{dispatchedAt}',to_jsonb(v_now),true);
  elsif p_new_status='delivered' then v_order:=jsonb_set(v_order,'{deliveredAt}',to_jsonb(v_now),true);
  elsif p_new_status='failed' then v_order:=jsonb_set(jsonb_set(jsonb_set(jsonb_set(v_order,'{failedAt}',to_jsonb(v_now),true),'{failedReason}',to_jsonb(v_reason),true),'{failedDetails}',to_jsonb(v_details),true),'{deliveryIssue}',to_jsonb(v_reason||': '||v_details),true);
  else
    v_order:=jsonb_set(jsonb_set(jsonb_set(jsonb_set(v_order,'{cancelledAt}',to_jsonb(v_now),true),'{cancelNoticeAt}',to_jsonb(v_now),true),'{cancelReason}',to_jsonb(v_reason),true),'{cancelDetails}',to_jsonb(v_details),true)-'noteNotice';
    if v_order ? 'revision' then v_revision:=coalesce(v_order->'revision','{}'::jsonb)||jsonb_build_object('closedAt',v_now,'closedReason','order cancelled');v_order:=jsonb_set(jsonb_set(jsonb_set(v_order,'{revision}',v_revision,true),'{revisionAck}','true'::jsonb,true),'{revisionAckAt}',to_jsonb(v_now),true); end if;
  end if;
  v_orders:=jsonb_set(v_orders,array[v_idx::text],v_order,false);
  update public.cc_live_state set value=v_orders,updated_at=v_now,updated_by_user_id=p_actor_user_id,updated_by_label=p_actor,updated_by_role=p_actor_role where key='cc6_orders';
  return jsonb_build_object('changed',true,'order',v_order,'updatedAt',v_now);
end
$function$


-- public.cc_transition_order_atomic_v4(p_order_id text, p_expected_status text, p_expected_content_version integer, p_new_status text, p_actor text, p_actor_branch text, p_cancel_reason text, p_cancel_details text, p_actor_user_id uuid, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_transition_order_atomic_v4(p_order_id text, p_expected_status text, p_expected_content_version integer, p_new_status text, p_actor text, p_actor_branch text DEFAULT NULL::text, p_cancel_reason text DEFAULT NULL::text, p_cancel_details text DEFAULT NULL::text, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_orders jsonb;
  v_order jsonb;
  v_idx integer;
  v_current text;
  v_role text := coalesce(p_actor_role, '');
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_history jsonb;
  v_reason text := pg_catalog.left(pg_catalog.btrim(coalesce(p_cancel_reason, '')), 200);
  v_details text := pg_catalog.left(pg_catalog.btrim(coalesce(p_cancel_details, '')), 500);
  v_revision jsonb;
  v_content_version integer;
begin
  perform pg_catalog.set_config('statement_timeout', '5s', true);
  perform pg_catalog.set_config('city_center.secure_order_write', '1', true);
  p_new_status := pg_catalog.lower(pg_catalog.btrim(coalesce(p_new_status, '')));
  if p_new_status not in ('accepted','dispatched','delivered','failed','cancelled') then raise exception 'invalid target status'; end if;
  if v_role not in ('Branch Manager','Call Center Agent','Admin') then raise exception 'role is not allowed to update orders'; end if;

  select value into v_orders from public.cc_live_state where key = 'cc6_orders' for update;
  select (ord - 1)::integer, elem into v_idx, v_order
    from pg_catalog.jsonb_array_elements(coalesce(v_orders, '[]'::jsonb)) with ordinality t(elem, ord)
   where elem ->> 'id' = p_order_id limit 1;
  if v_order is null then raise exception 'order not found'; end if;
  if p_actor_branch is not null and coalesce(v_order ->> 'branch', '') <> p_actor_branch then raise exception 'order belongs to another branch'; end if;

  v_current := pg_catalog.lower(coalesce(v_order ->> 'status', 'waiting'));
  v_content_version := greatest(1, coalesce(nullif(v_order ->> 'contentVersion', '')::integer, 1));
  if v_current = p_new_status then
    return pg_catalog.jsonb_build_object(
      'changed', false, 'order', v_order,
      'updatedAt', (select updated_at from public.cc_live_state where key = 'cc6_orders')
    );
  end if;
  if coalesce(p_expected_status, '') <> '' and v_current <> pg_catalog.lower(p_expected_status) then
    raise exception 'status conflict: expected %, current %', p_expected_status, v_current;
  end if;
  if v_content_version <> greatest(1, coalesce(p_expected_content_version, 1)) then
    raise exception 'order contents changed: refresh and retry the action';
  end if;
  if v_current = 'accepted' and p_new_status = 'dispatched' then
    if (v_order ? 'revision' and coalesce((v_order ->> 'revisionAck')::boolean, false) = false)
       or v_order ? 'noteNotice' then
      raise exception 'acknowledge the pending order change before dispatch';
    end if;
  end if;

  if v_role = 'Branch Manager' then
    if not (
      (v_current='waiting' and p_new_status in ('accepted','cancelled')) or
      (v_current='accepted' and p_new_status='dispatched') or
      (v_current='dispatched' and p_new_status in ('delivered','failed'))
    ) then raise exception 'branch is not allowed to perform this transition'; end if;
  elsif v_role = 'Call Center Agent' then
    if p_new_status <> 'cancelled' or v_current not in ('waiting','accepted') then
      raise exception 'call center may only cancel waiting or accepted orders';
    end if;
  else
    if not (
      (v_current='waiting' and p_new_status in ('accepted','cancelled')) or
      (v_current='accepted' and p_new_status in ('dispatched','cancelled')) or
      (v_current='dispatched' and p_new_status in ('delivered','failed','cancelled')) or
      (v_current in ('failed','delivered') and p_new_status='cancelled')
    ) then raise exception 'invalid admin status transition: % -> %', v_current, p_new_status; end if;
  end if;
  if p_new_status='cancelled' and v_reason='' then raise exception 'cancellation reason is required'; end if;
  if p_new_status='failed' and (v_reason='' or v_details='') then raise exception 'failed delivery reason and details are required'; end if;

  v_history := case when pg_catalog.jsonb_typeof(v_order -> 'statusHistory')='array'
    then v_order -> 'statusHistory' else '[]'::jsonb end;
  v_history := v_history || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'status', case
      when p_new_status='cancelled' then 'cancelled: '||v_reason
      when p_new_status='failed' then 'failed delivery: '||v_reason
      else p_new_status end,
    'at', v_now, 'by', p_actor, 'contentVersion', v_content_version
  ));
  v_order := pg_catalog.jsonb_set(v_order, '{status}', to_jsonb(p_new_status), true);
  v_order := pg_catalog.jsonb_set(v_order, '{statusHistory}', v_history, true);

  if p_new_status='accepted' then
    v_order := pg_catalog.jsonb_set(v_order, '{acceptedAt}', to_jsonb(v_now), true);
  elsif p_new_status='dispatched' then
    v_order := pg_catalog.jsonb_set(v_order, '{dispatchedAt}', to_jsonb(v_now), true);
  elsif p_new_status='delivered' then
    v_order := pg_catalog.jsonb_set(v_order, '{deliveredAt}', to_jsonb(v_now), true);
  elsif p_new_status='failed' then
    v_order := pg_catalog.jsonb_set(pg_catalog.jsonb_set(pg_catalog.jsonb_set(pg_catalog.jsonb_set(
      v_order, '{failedAt}', to_jsonb(v_now), true),
      '{failedReason}', to_jsonb(v_reason), true),
      '{failedDetails}', to_jsonb(v_details), true),
      '{deliveryIssue}', to_jsonb(v_reason||': '||v_details), true);
  else
    v_order := pg_catalog.jsonb_set(pg_catalog.jsonb_set(pg_catalog.jsonb_set(pg_catalog.jsonb_set(
      v_order, '{cancelledAt}', to_jsonb(v_now), true),
      '{cancelNoticeAt}', to_jsonb(v_now), true),
      '{cancelReason}', to_jsonb(v_reason), true),
      '{cancelDetails}', to_jsonb(v_details), true) - 'noteNotice';
    if v_order ? 'revision' then
      v_revision := coalesce(v_order -> 'revision', '{}'::jsonb) || pg_catalog.jsonb_build_object(
        'closedAt', v_now, 'closedReason', 'order cancelled'
      );
      v_order := pg_catalog.jsonb_set(pg_catalog.jsonb_set(pg_catalog.jsonb_set(
        v_order, '{revision}', v_revision, true),
        '{revisionAck}', 'true'::jsonb, true),
        '{revisionAckAt}', to_jsonb(v_now), true);
    end if;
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
$function$


-- public.cc_transition_order_atomic_v5(p_order_id text, p_expected_status text, p_expected_content_version integer, p_new_status text, p_actor text, p_actor_branch text, p_cancel_reason text, p_cancel_details text, p_actor_user_id uuid, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_transition_order_atomic_v5(p_order_id text, p_expected_status text, p_expected_content_version integer, p_new_status text, p_actor text, p_actor_branch text DEFAULT NULL::text, p_cancel_reason text DEFAULT NULL::text, p_cancel_details text DEFAULT NULL::text, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$


-- public.cc_update_area_override_atomic_v1(p_branch text, p_area_key text, p_closed boolean, p_extra_minutes integer, p_actor_user_id uuid, p_actor_label text, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_update_area_override_atomic_v1(p_branch text, p_area_key text, p_closed boolean, p_extra_minutes integer, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_label text DEFAULT NULL::text, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare
  v_state jsonb;
  v_branch jsonb;
  v_assignments jsonb;
  v_overrides jsonb;
  v_override jsonb;
  v_now timestamptz := clock_timestamp();
begin
  perform set_config('statement_timeout', '5s', true);
  if not private.cc_is_configured_branch(p_branch) then raise exception 'invalid branch'; end if;
  if coalesce(trim(p_area_key), '') = '' then raise exception 'area key is required'; end if;
  if p_extra_minutes < 0 or p_extra_minutes > 180 then raise exception 'extra minutes must be between 0 and 180'; end if;

  select value into v_state from public.cc_live_state where key = 'cc6_branch_load' for update;
  if v_state is null or jsonb_typeof(v_state) <> 'object' then raise exception 'branch settings are unavailable'; end if;
  v_branch := coalesce(v_state -> p_branch, '{}'::jsonb);
  v_assignments := coalesce(v_branch -> 'areaAssignments', '[]'::jsonb);
  if jsonb_typeof(v_assignments) <> 'array' or not exists (
    select 1 from jsonb_array_elements(v_assignments) a
     where coalesce(a ->> 'key', a ->> 'id', '') = p_area_key
  ) then raise exception 'area is not assigned to this branch'; end if;

  v_overrides := coalesce(v_branch -> 'areaOverrides', '{}'::jsonb);
  if jsonb_typeof(v_overrides) <> 'object' then v_overrides := '{}'::jsonb; end if;
  v_override := jsonb_build_object(
    'closed', p_closed,
    'extraMinutes', p_extra_minutes,
    'updatedAt', v_now,
    'updatedBy', coalesce(p_actor_label, p_actor_role, 'Branch Manager')
  );
  v_overrides := jsonb_set(v_overrides, array[p_area_key], v_override, true);
  v_branch := jsonb_set(v_branch, '{areaOverrides}', v_overrides, true);
  v_state := jsonb_set(v_state, array[p_branch], v_branch, true);

  update public.cc_live_state
     set value = v_state,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor_label,
         updated_by_role = p_actor_role
   where key = 'cc6_branch_load';

  return jsonb_build_object('branch', p_branch, 'areaKey', p_area_key, 'override', v_override, 'state', v_state, 'updatedAt', v_now);
end
$function$


-- public.cc_update_branch_load_atomic(p_branch text, p_manual_busy boolean, p_delay_minutes integer, p_auto_busy boolean, p_max_active integer)
CREATE OR REPLACE FUNCTION public.cc_update_branch_load_atomic(p_branch text, p_manual_busy boolean DEFAULT NULL::boolean, p_delay_minutes integer DEFAULT NULL::integer, p_auto_busy boolean DEFAULT NULL::boolean, p_max_active integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
declare
  v_state jsonb;
  v_branch jsonb;
  v_now timestamptz := clock_timestamp();
begin
  if coalesce(trim(p_branch),'') = '' then
    raise exception 'branch is required';
  end if;
  if p_delay_minutes is not null and (p_delay_minutes < 0 or p_delay_minutes > 180) then
    raise exception 'delay must be between 0 and 180 minutes';
  end if;
  if p_max_active is not null and (p_max_active < 1 or p_max_active > 99) then
    raise exception 'max active must be between 1 and 99';
  end if;

  select value into v_state
    from public.cc_live_state
   where key='cc6_branch_load'
   for update;

  if v_state is null or jsonb_typeof(v_state) <> 'object' then
    v_state := '{}'::jsonb;
  end if;

  v_branch := coalesce(v_state -> p_branch, '{}'::jsonb);
  v_branch := jsonb_build_object(
    'manualBusy', coalesce(p_manual_busy, (v_branch->>'manualBusy')::boolean, false),
    'autoBusy', coalesce(p_auto_busy, (v_branch->>'autoBusy')::boolean, true),
    'maxActive', coalesce(p_max_active, nullif(v_branch->>'maxActive','')::integer, 8),
    'delayMinutes', coalesce(p_delay_minutes, nullif(v_branch->>'delayMinutes','')::integer, 0)
  );

  v_state := jsonb_set(v_state, array[p_branch], v_branch, true);

  update public.cc_live_state
     set value=v_state,
         updated_at=v_now
   where key='cc6_branch_load';

  if not found then
    insert into public.cc_live_state(key,value,updated_at)
    values('cc6_branch_load',v_state,v_now);
  end if;

  return jsonb_build_object(
    'branch', p_branch,
    'settings', v_branch,
    'state', v_state,
    'updatedAt', v_now
  );
end;
$function$


-- public.cc_update_branch_load_atomic_v2(p_branch text, p_manual_busy boolean, p_delay_minutes integer, p_auto_busy boolean, p_max_active integer, p_actor_user_id uuid, p_actor_label text, p_actor_role text)
CREATE OR REPLACE FUNCTION public.cc_update_branch_load_atomic_v2(p_branch text, p_manual_busy boolean DEFAULT NULL::boolean, p_delay_minutes integer DEFAULT NULL::integer, p_auto_busy boolean DEFAULT NULL::boolean, p_max_active integer DEFAULT NULL::integer, p_actor_user_id uuid DEFAULT NULL::uuid, p_actor_label text DEFAULT NULL::text, p_actor_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_catalog'
AS $function$
declare
  v_state jsonb;
  v_branch jsonb;
  v_now timestamptz := clock_timestamp();
  v_manual_busy boolean;
  v_auto_busy boolean;
  v_max_active integer;
  v_delay_minutes integer;
  v_accepting_orders boolean;
begin
  perform set_config('statement_timeout', '5s', true);
  if coalesce(trim(p_branch), '') = '' then raise exception 'branch is required'; end if;
  if not private.cc_is_configured_branch(p_branch) then raise exception 'invalid branch'; end if;
  if p_delay_minutes is not null and (p_delay_minutes < 0 or p_delay_minutes > 180) then raise exception 'delay must be between 0 and 180 minutes'; end if;
  if p_max_active is not null and (p_max_active < 1 or p_max_active > 99) then raise exception 'max active must be between 1 and 99'; end if;

  select value into v_state from public.cc_live_state where key = 'cc6_branch_load' for update;
  if v_state is null or jsonb_typeof(v_state) <> 'object' then v_state := '{}'::jsonb; end if;
  v_branch := coalesce(v_state -> p_branch, '{}'::jsonb);
  if jsonb_typeof(v_branch) <> 'object' then v_branch := '{}'::jsonb; end if;

  v_manual_busy := coalesce(p_manual_busy, case when jsonb_typeof(v_branch -> 'manualBusy') = 'boolean' then (v_branch ->> 'manualBusy')::boolean else false end);
  v_auto_busy := coalesce(p_auto_busy, case when jsonb_typeof(v_branch -> 'autoBusy') = 'boolean' then (v_branch ->> 'autoBusy')::boolean else true end);
  v_max_active := coalesce(p_max_active, case when coalesce(v_branch ->> 'maxActive', '') ~ '^[0-9]+$' then (v_branch ->> 'maxActive')::integer else 8 end);
  v_delay_minutes := coalesce(p_delay_minutes, case when coalesce(v_branch ->> 'delayMinutes', '') ~ '^[0-9]+$' then (v_branch ->> 'delayMinutes')::integer else 0 end);
  v_accepting_orders := case when jsonb_typeof(v_branch -> 'acceptingOrders') = 'boolean' then (v_branch ->> 'acceptingOrders')::boolean else true end;

  -- JSONB concatenation overwrites only these operational keys and retains areaAssignments,
  -- areaOverrides, and any future branch fields.
  v_branch := v_branch || jsonb_build_object(
    'manualBusy', v_manual_busy,
    'autoBusy', v_auto_busy,
    'maxActive', greatest(1, least(99, v_max_active)),
    'delayMinutes', greatest(0, least(180, v_delay_minutes)),
    'acceptingOrders', v_accepting_orders
  );
  v_state := jsonb_set(v_state, array[p_branch], v_branch, true);

  update public.cc_live_state
     set value = v_state,
         updated_at = v_now,
         updated_by_user_id = p_actor_user_id,
         updated_by_label = p_actor_label,
         updated_by_role = p_actor_role
   where key = 'cc6_branch_load';
  if not found then
    insert into public.cc_live_state(key, value, updated_at, updated_by_user_id, updated_by_label, updated_by_role)
    values ('cc6_branch_load', v_state, v_now, p_actor_user_id, p_actor_label, p_actor_role);
  end if;

  return jsonb_build_object('branch', p_branch, 'settings', v_branch, 'state', v_state, 'updatedAt', v_now);
end
$function$



