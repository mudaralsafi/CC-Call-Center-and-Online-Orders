-- Exported from the LIVE Supabase migration history.
-- Version: 20260815022437
-- Name: city_center_secure_routing_quote_foundation

create or replace function private.cc_branch_open_at(p_branch_id uuid,p_at timestamptz) returns boolean language plpgsql stable security definer set search_path=public,pg_catalog as $$
declare lt timestamp;dow int;mins int;t record;p record;to_m int;tc_m int;po_m int;pc_m int;
begin
 lt:=p_at at time zone 'Asia/Baghdad';dow:=extract(dow from lt)::int;mins:=extract(hour from lt)::int*60+extract(minute from lt)::int;
 select enabled,(extract(hour from open_time)::int*60+extract(minute from open_time)::int) om,(extract(hour from close_time)::int*60+extract(minute from close_time)::int) cm into t from public.cc_branch_hours where branch_id=p_branch_id and day_of_week=dow;
 select enabled,(extract(hour from open_time)::int*60+extract(minute from open_time)::int) om,(extract(hour from close_time)::int*60+extract(minute from close_time)::int) cm into p from public.cc_branch_hours where branch_id=p_branch_id and day_of_week=(dow+6)%7;
 if t is null then return true;end if;
 if coalesce(t.enabled,false) then to_m:=t.om;tc_m:=t.cm;if to_m<=tc_m and mins between to_m and tc_m then return true;end if;if to_m>tc_m and mins>=to_m then return true;end if;end if;
 if p is not null and coalesce(p.enabled,false) then po_m:=p.om;pc_m:=p.cm;if po_m>pc_m and mins<=pc_m then return true;end if;end if;
 return false;
end $$;

create or replace function private.cc_active_order_count(p_branch_id uuid,p_now timestamptz) returns integer language sql stable security definer set search_path=public,pg_catalog as $$
 select count(*)::int from public.cc_orders_core o where o.branch_id=p_branch_id and o.status in('waiting','accepted') and (o.delivery_when<>'later' or o.scheduled_at is null or o.scheduled_at-p_now <= greatest(15,coalesce(o.eta_minutes,45))*interval '1 minute')
$$;

create or replace function private.cc_branch_route_state(p_branch_id uuid,p_at timestamptz,p_check_busy boolean,p_now timestamptz) returns jsonb language plpgsql stable security definer set search_path=public,private,pg_catalog as $$
declare b record;s record;c int;busy boolean;reason text;openv boolean;
begin
 select * into b from public.cc_branches_core where id=p_branch_id; if b is null or not b.active then return jsonb_build_object('ok',false,'reason','inactive','count',0,'max',8,'loadRatio',0);end if;
 select * into s from public.cc_branch_operating_state where branch_id=p_branch_id;c:=private.cc_active_order_count(p_branch_id,p_now);openv:=private.cc_branch_open_at(p_branch_id,p_at);
 if not coalesce(b.accepting_orders,true) or (s is not null and not coalesce(s.accepting_orders,true)) then return jsonb_build_object('ok',false,'reason','not accepting orders','count',c,'max',coalesce(s.max_active,8),'loadRatio',c::numeric/greatest(1,coalesce(s.max_active,8)));end if;
 if not openv then return jsonb_build_object('ok',false,'reason','closed','count',c,'max',coalesce(s.max_active,8),'loadRatio',c::numeric/greatest(1,coalesce(s.max_active,8)));end if;
 busy:=coalesce(s.manual_busy,false) or (coalesce(s.auto_busy,true) and c>=greatest(1,coalesce(s.max_active,8)));
 if p_check_busy and busy then reason:=case when coalesce(s.manual_busy,false) then 'marked busy' else 'busy ('||c||'/'||greatest(1,coalesce(s.max_active,8))||' active orders)' end;return jsonb_build_object('ok',false,'reason',reason,'count',c,'max',greatest(1,coalesce(s.max_active,8)),'loadRatio',c::numeric/greatest(1,coalesce(s.max_active,8)),'manualBusy',coalesce(s.manual_busy,false),'autoBusy',coalesce(s.auto_busy,true),'delayMinutes',greatest(0,coalesce(s.delay_minutes,0)));end if;
 return jsonb_build_object('ok',true,'reason','available','count',c,'max',greatest(1,coalesce(s.max_active,8)),'loadRatio',c::numeric/greatest(1,coalesce(s.max_active,8)),'manualBusy',coalesce(s.manual_busy,false),'autoBusy',coalesce(s.auto_busy,true),'delayMinutes',greatest(0,coalesce(s.delay_minutes,0)));
end $$;

create or replace function public.cc_route_order_secure(p_area text,p_delivery_when text default 'now',p_scheduled_at timestamptz default null,p_now timestamptz default now()) returns jsonb language plpgsql stable security definer set search_path=public,private,pg_catalog as $$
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
end $$;

create or replace function public.cc_quote_customer_order_secure(p_customer_id uuid,p_address_id uuid,p_items jsonb,p_delivery_when text default 'now',p_scheduled_at timestamptz default null,p_now timestamptz default now()) returns jsonb language plpgsql stable security definer set search_path=public,private,pg_catalog as $$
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
end $$;

revoke all on function private.cc_branch_open_at(uuid,timestamptz),private.cc_active_order_count(uuid,timestamptz),private.cc_branch_route_state(uuid,timestamptz,boolean,timestamptz),public.cc_route_order_secure(text,text,timestamptz,timestamptz),public.cc_quote_customer_order_secure(uuid,uuid,jsonb,text,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.cc_route_order_secure(text,text,timestamptz,timestamptz),public.cc_quote_customer_order_secure(uuid,uuid,jsonb,text,timestamptz,timestamptz) to service_role;

