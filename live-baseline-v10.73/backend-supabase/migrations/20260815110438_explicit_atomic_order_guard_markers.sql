-- Exported from the LIVE Supabase migration history.
-- Version: 20260815110438
-- Name: explicit_atomic_order_guard_markers

create or replace function public.cc_create_order_atomic(p_client_request_id text,p_order jsonb,p_actor text)
returns jsonb language plpgsql security definer set search_path to 'public','pg_catalog' as $function$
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
end $function$;

create or replace function public.cc_transition_order_atomic(p_order_id text,p_expected_status text,p_new_status text,p_actor text,p_actor_branch text default null)
returns jsonb language plpgsql security definer set search_path to 'public','pg_catalog' as $function$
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
end $function$;

create or replace function public.cc_transition_order_atomic_v2(p_order_id text,p_expected_status text,p_new_status text,p_actor text,p_actor_branch text default null,p_cancel_reason text default null,p_cancel_details text default null,p_actor_user_id uuid default null,p_actor_role text default null)
returns jsonb language plpgsql security definer set search_path to 'public','pg_catalog' as $function$
declare v_orders jsonb;v_order jsonb;v_idx int;v_current text;v_now timestamptz:=clock_timestamp();v_history jsonb;
begin
 perform set_config('city_center.secure_order_write','1',true);
 if p_new_status not in('accepted','dispatched','delivered','cancelled') then raise exception 'invalid target status';end if;
 select value into v_orders from public.cc_live_state where key='cc6_orders' for update;
 select(ord-1)::int,elem into v_idx,v_order from jsonb_array_elements(coalesce(v_orders,'[]')) with ordinality t(elem,ord) where elem->>'id'=p_order_id limit 1;if v_order is null then raise exception 'order not found';end if;
 if p_actor_branch is not null and coalesce(v_order->>'branch','')<>p_actor_branch then raise exception 'order belongs to another branch';end if;v_current:=coalesce(v_order->>'status','waiting');
 if v_current=p_new_status then return jsonb_build_object('changed',false,'order',v_order,'updatedAt',(select updated_at from public.cc_live_state where key='cc6_orders'));end if;
 if coalesce(p_expected_status,'')<>'' and v_current<>p_expected_status then raise exception 'status conflict: expected %, current %',p_expected_status,v_current;end if;
 if not((v_current='waiting' and p_new_status in('accepted','cancelled'))or(v_current='accepted' and p_new_status in('dispatched','cancelled'))or(v_current='dispatched' and p_new_status in('delivered','cancelled'))) then raise exception 'invalid status transition: % -> %',v_current,p_new_status;end if;
 v_history:=coalesce(v_order->'statusHistory','[]')||jsonb_build_array(jsonb_build_object('status',p_new_status,'at',to_jsonb(v_now),'by',p_actor));v_order:=jsonb_set(v_order,'{status}',to_jsonb(p_new_status),true);v_order:=jsonb_set(v_order,'{statusHistory}',v_history,true);
 if p_new_status='accepted' then v_order:=jsonb_set(v_order,'{acceptedAt}',to_jsonb(v_now),true);elsif p_new_status='dispatched' then v_order:=jsonb_set(v_order,'{dispatchedAt}',to_jsonb(v_now),true);elsif p_new_status='delivered' then v_order:=jsonb_set(v_order,'{deliveredAt}',to_jsonb(v_now),true);elsif p_new_status='cancelled' then v_order:=jsonb_set(v_order,'{cancelledAt}',to_jsonb(v_now),true);v_order:=jsonb_set(v_order,'{cancelReason}',to_jsonb(coalesce(nullif(trim(p_cancel_reason),''),'Cancelled')),true);v_order:=jsonb_set(v_order,'{cancelDetails}',to_jsonb(left(coalesce(p_cancel_details,''),500)),true);if coalesce(p_cancel_details,'')<>'' then v_order:=jsonb_set(v_order,'{rejectionReason}',to_jsonb(left(p_cancel_details,500)),true);end if;end if;
 v_orders:=jsonb_set(v_orders,array[v_idx::text],v_order,false);update public.cc_live_state set value=v_orders,updated_at=v_now,updated_by_user_id=p_actor_user_id,updated_by_label=p_actor,updated_by_role=p_actor_role where key='cc6_orders';return jsonb_build_object('changed',true,'order',v_order,'updatedAt',v_now);
end $function$;

