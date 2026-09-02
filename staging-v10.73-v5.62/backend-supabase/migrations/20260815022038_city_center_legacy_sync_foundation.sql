-- Exported from the LIVE Supabase migration history.
-- Version: 20260815022038
-- Name: city_center_legacy_sync_foundation

create or replace function private.cc_phone_norm(p text) returns text language sql immutable as $$ select regexp_replace(coalesce(p,''),'[^0-9+]','','g') $$;
create or replace function private.cc_area_norm(p text) returns text language sql immutable as $$ select lower(regexp_replace(trim(coalesce(p,'')),'\s+',' ','g')) $$;
create or replace function private.cc_safe_timestamptz(p text) returns timestamptz language plpgsql immutable as $$ begin if p is null or trim(p)='' then return null; end if; return p::timestamptz; exception when others then return null; end $$;

create or replace function private.cc_branch_id(p_name text,p_create boolean default true) returns uuid language plpgsql security definer set search_path=public,private,pg_catalog as $$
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
end $$;

create or replace function private.cc_sync_branches(p_value jsonb,p_at timestamptz) returns void language plpgsql security definer set search_path=public,private,pg_catalog as $$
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
end $$;

create or replace function private.cc_sync_branch_load(p_value jsonb,p_at timestamptz,p_user uuid,p_label text) returns void language plpgsql security definer set search_path=public,private,pg_catalog as $$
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
end $$;

create or replace function private.cc_sync_hours(p_value jsonb,p_at timestamptz) returns void language plpgsql security definer set search_path=public,private,pg_catalog as $$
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
end $$;

create or replace function private.cc_sync_customers(p_value jsonb,p_at timestamptz) returns void language plpgsql security definer set search_path=public,private,pg_catalog as $$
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
end $$;

create or replace function private.cc_sync_categories(p_value jsonb,p_at timestamptz) returns void language plpgsql security definer set search_path=public,private,pg_catalog as $$
declare e jsonb; n text; i int:=0;
begin
 if jsonb_typeof(p_value)<>'array' then return; end if; update public.cc_menu_categories_core set legacy_present=false,is_active=false,updated_at=p_at where legacy_present;
 for e in select value from jsonb_array_elements(p_value) loop i:=i+1;n:=trim(both '"' from e::text);if n='' then continue;end if;insert into public.cc_menu_categories_core(legacy_name,name_en,sort_order,is_active,legacy_present,updated_at) values(n,n,i,true,true,p_at) on conflict(legacy_name) do update set sort_order=excluded.sort_order,is_active=true,legacy_present=true,updated_at=excluded.updated_at; end loop;
end $$;

create or replace function private.cc_sync_menu(p_value jsonb,p_at timestamptz) returns void language plpgsql security definer set search_path=public,private,pg_catalog as $$
declare j jsonb; cat text; catid uuid; sku text; idx int:=0; pos int; activev boolean;
begin
 if jsonb_typeof(p_value)<>'array' then return; end if; update public.cc_menu_items_core set legacy_present=false,is_active=false,updated_at=p_at where legacy_present;
 for j in select value from jsonb_array_elements(p_value) loop
   idx:=idx+1;sku:=trim(coalesce(j->>'sku',''));if sku='' then continue;end if;cat:=coalesce(nullif(j->>'category',''),'Uncategorized');
   insert into public.cc_menu_categories_core(legacy_name,name_en,sort_order,is_active,legacy_present,updated_at) values(cat,cat,999,true,true,p_at) on conflict(legacy_name) do update set is_active=true,legacy_present=true,updated_at=excluded.updated_at; select id into catid from public.cc_menu_categories_core where legacy_name=cat;
   begin select nullif((select value from public.cc_live_state where key='cc6_layout')->sku->>'pos','')::int into pos; exception when others then pos:=null; end; begin activev:=coalesce((j->>'active')::boolean,true);exception when others then activev:=true;end;
   insert into public.cc_menu_items_core(sku,category_id,name_en,name_ar,description_en,description_ar,price,image_url,allow_item_notes,sort_order,is_active,legacy_present,updated_at,legacy_payload)
   values(sku,catid,coalesce(j->>'nameEn',j->>'name',sku),j->>'nameAr',j->>'descriptionEn',j->>'descriptionAr',greatest(0,coalesce(nullif(j->>'price','')::numeric,0)),j->>'imageUrl',true,coalesce(pos,idx),activev,true,p_at,j)
   on conflict(sku) do update set category_id=excluded.category_id,name_en=excluded.name_en,name_ar=coalesce(excluded.name_ar,public.cc_menu_items_core.name_ar),description_en=coalesce(excluded.description_en,public.cc_menu_items_core.description_en),description_ar=coalesce(excluded.description_ar,public.cc_menu_items_core.description_ar),price=excluded.price,image_url=coalesce(excluded.image_url,public.cc_menu_items_core.image_url),sort_order=excluded.sort_order,is_active=excluded.is_active,legacy_present=true,updated_at=excluded.updated_at,legacy_payload=excluded.legacy_payload;
 end loop;
end $$;

create or replace function private.cc_sync_layout(p_value jsonb,p_at timestamptz) returns void language plpgsql security definer set search_path=public,private,pg_catalog as $$ declare e record;p int;begin if jsonb_typeof(p_value)<>'object' then return;end if;for e in select key,value from jsonb_each(p_value) loop begin p:=nullif(e.value->>'pos','')::int;exception when others then p:=null;end;if p is not null then update public.cc_menu_items_core set sort_order=p,updated_at=p_at where sku=e.key;end if;end loop;end $$;

revoke all on function private.cc_phone_norm(text),private.cc_area_norm(text),private.cc_safe_timestamptz(text),private.cc_branch_id(text,boolean),private.cc_sync_branches(jsonb,timestamptz),private.cc_sync_branch_load(jsonb,timestamptz,uuid,text),private.cc_sync_hours(jsonb,timestamptz),private.cc_sync_customers(jsonb,timestamptz),private.cc_sync_categories(jsonb,timestamptz),private.cc_sync_menu(jsonb,timestamptz),private.cc_sync_layout(jsonb,timestamptz) from public,anon,authenticated;

