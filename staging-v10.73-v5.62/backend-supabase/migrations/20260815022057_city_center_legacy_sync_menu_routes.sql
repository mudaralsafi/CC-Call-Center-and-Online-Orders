-- Exported from the LIVE Supabase migration history.
-- Version: 20260815022057
-- Name: city_center_legacy_sync_menu_routes

create or replace function private.cc_sync_modifiers(p_value jsonb,p_at timestamptz) returns void language plpgsql security definer set search_path=public,private,pg_catalog as $$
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
end $$;

create or replace function private.cc_sync_availability(p_value jsonb,p_at timestamptz,p_user uuid,p_label text) returns void language plpgsql security definer set search_path=public,private,pg_catalog as $$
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
end $$;

create or replace function private.cc_sync_routes(p_value jsonb,p_at timestamptz) returns void language plpgsql security definer set search_path=public,private,pg_catalog as $$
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
end $$;

revoke all on function private.cc_sync_modifiers(jsonb,timestamptz),private.cc_sync_availability(jsonb,timestamptz,uuid,text),private.cc_sync_routes(jsonb,timestamptz) from public,anon,authenticated;

