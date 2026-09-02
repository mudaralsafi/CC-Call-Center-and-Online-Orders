-- Exported from the LIVE Supabase migration history.
-- Version: 20260825144320
-- Name: reliable_order_operations_v3

begin;

insert into public.cc_live_state(key,value,updated_at,updated_by_label,updated_by_role)
values('cc6_modifier_avail','{}'::jsonb,clock_timestamp(),'Reliable order operations migration','System')
on conflict(key) do nothing;

create table if not exists public.cc_branch_bulk_operation_audit(
  id bigint generated always as identity primary key,
  branch text not null,
  target text not null check(target in('items','modifiers','areas')),
  before_state jsonb not null,
  after_state jsonb not null,
  changed_count integer not null default 0,
  actor_user_id uuid null references public.cc_users(id) on delete set null,
  actor_label text null,
  actor_role text null,
  created_at timestamptz not null default now()
);
alter table public.cc_branch_bulk_operation_audit enable row level security;
revoke all on table public.cc_branch_bulk_operation_audit from public,anon,authenticated;
create index if not exists cc_branch_bulk_operation_audit_branch_created_idx
  on public.cc_branch_bulk_operation_audit(branch,created_at desc);

create or replace function public.cc_set_modifier_availability_atomic_v1(
  p_branch text,
  p_option_id text,
  p_available boolean,
  p_actor_user_id uuid default null,
  p_actor_label text default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path=public,private,pg_catalog
as $function$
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
$function$;

create or replace function public.cc_bulk_reset_branch_atomic_v1(
  p_branch text,
  p_target text,
  p_actor_user_id uuid default null,
  p_actor_label text default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path=public,private,pg_catalog
as $function$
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
$function$;

create or replace function public.cc_transition_order_atomic_v2(
  p_order_id text,p_expected_status text,p_new_status text,p_actor text,p_actor_branch text default null,
  p_cancel_reason text default null,p_cancel_details text default null,p_actor_user_id uuid default null,
  p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path=public,pg_catalog
as $function$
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
$function$;

create or replace function public.cc_guard_orders_monotonic() returns trigger
language plpgsql
set search_path=public,pg_catalog
as $function$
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
$function$;

create or replace function private.cc_guard_direct_order_state_write() returns trigger
language plpgsql
security definer
set search_path=public,private,pg_catalog
as $function$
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
$function$;

create or replace function public.cc_create_order_atomic_v3(
  p_client_request_id text,p_order jsonb,p_actor text,p_actor_user_id uuid default null,p_actor_role text default null
) returns jsonb
language plpgsql
security definer
set search_path=public,private,pg_catalog
as $function$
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
$function$;

revoke all on function public.cc_set_modifier_availability_atomic_v1(text,text,boolean,uuid,text,text) from public,anon,authenticated;
revoke all on function public.cc_bulk_reset_branch_atomic_v1(text,text,uuid,text,text) from public,anon,authenticated;
revoke all on function public.cc_transition_order_atomic_v2(text,text,text,text,text,text,text,uuid,text) from public,anon,authenticated;
revoke all on function public.cc_create_order_atomic_v3(text,jsonb,text,uuid,text) from public,anon,authenticated;
grant execute on function public.cc_set_modifier_availability_atomic_v1(text,text,boolean,uuid,text,text) to service_role;
grant execute on function public.cc_bulk_reset_branch_atomic_v1(text,text,uuid,text,text) to service_role;
grant execute on function public.cc_transition_order_atomic_v2(text,text,text,text,text,text,text,uuid,text) to service_role;
grant execute on function public.cc_create_order_atomic_v3(text,jsonb,text,uuid,text) to service_role;

commit;



