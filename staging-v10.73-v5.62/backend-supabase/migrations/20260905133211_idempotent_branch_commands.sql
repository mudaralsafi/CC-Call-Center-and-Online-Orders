begin;
create table public.cc_branch_command_results (
 actor_user_id uuid not null, request_id text not null, fingerprint jsonb not null, result jsonb not null,
 created_at timestamptz not null default pg_catalog.clock_timestamp(), primary key(actor_user_id,request_id)
);
alter table public.cc_branch_command_results enable row level security;
revoke all on public.cc_branch_command_results from public,anon,authenticated;

create or replace function public.cc_adjust_branch_delay_v1(p_branch text,p_delta integer,p_reset boolean,p_request_id text,p_actor_user_id uuid,p_actor_label text,p_actor_role text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare prior public.cc_branch_command_results%rowtype; fp jsonb; result jsonb; current_delay integer;
begin
 if p_actor_user_id is null or coalesce(p_request_id,'')='' or length(p_request_id)>120 or p_delta is null or p_delta not between 0 and 180 or p_reset is null then raise exception 'Invalid ETA command'; end if;
 fp:=pg_catalog.jsonb_build_object('branch',p_branch,'delta',p_delta,'reset',p_reset);
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_actor_user_id::text||p_request_id,0));
 select * into prior from public.cc_branch_command_results where actor_user_id=p_actor_user_id and request_id=p_request_id;
 if found then
  if prior.fingerprint<>fp then raise exception 'Command identity already used'; end if;
  return prior.result;
 end if;
 -- Lock before reading the current delay. Two +15 intents must produce +30.
 select greatest(0,coalesce((value->p_branch->>'delayMinutes')::integer,0)) into current_delay
 from public.cc_live_state where key='cc6_branch_load' for update;
 result:=public.cc_update_branch_load_atomic_v2(p_branch,null,case when p_reset then 0 else least(180,coalesce(current_delay,0)+p_delta) end,null,null,p_actor_user_id,p_actor_label,p_actor_role);
 insert into public.cc_branch_command_results(actor_user_id,request_id,fingerprint,result) values(p_actor_user_id,p_request_id,fp,result);
 return result;
end $$;

create or replace function public.cc_request_manual_print_v1(p_order_id text,p_branch text,p_request_id text,p_actor_user_id uuid,p_actor_label text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare o public.cc_orders%rowtype; j public.cc_print_jobs%rowtype; key text;
begin
 if p_actor_user_id is null or coalesce(p_request_id,'')='' or length(p_request_id)>120 then raise exception 'Print request identity required'; end if;
 key:='manual:'||p_actor_user_id::text||':'||p_request_id;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(key,0));
 select * into j from public.cc_print_jobs where dedupe_key=key;
 if found then
  if j.order_id<>p_order_id or j.branch<>p_branch then raise exception 'Print request identity already used'; end if;
  return pg_catalog.jsonb_build_object('jobId',j.job_id,'status',j.status);
 end if;
 select * into o from public.cc_orders where order_id=p_order_id for update;
 if not found or o.branch<>p_branch then raise exception 'Order does not belong to this branch'; end if;
 if o.status='waiting' or exists(select 1 from public.cc_order_changes where order_id=p_order_id and status='pending') then raise exception 'Resolve the pending order change before reprinting'; end if;
 if exists(select 1 from public.cc_print_jobs where order_id=p_order_id and status='uncertain') then raise exception 'Review the unconfirmed receipt before requesting another copy'; end if;
 insert into public.cc_print_jobs(job_id,dedupe_key,order_id,branch,kind,order_version,receipt_snapshot)
 values(key,key,p_order_id,p_branch,'manual',o.content_version,public.cc_order_projection_one_v1(p_order_id));
 insert into public.cc_order_events(event_key,order_id,event_type,actor_user_id,actor_label,actor_role,payload)
 values(key,p_order_id,'manual_print_requested',p_actor_user_id,p_actor_label,'Branch Staff',pg_catalog.jsonb_build_object('jobId',key,'reason','operator_requested_copy'));
 return pg_catalog.jsonb_build_object('jobId',key,'status','pending');
end $$;
revoke all on function public.cc_adjust_branch_delay_v1(text,integer,boolean,text,uuid,text,text) from public,anon,authenticated;
revoke all on function public.cc_request_manual_print_v1(text,text,text,uuid,text) from public,anon,authenticated;
grant execute on function public.cc_adjust_branch_delay_v1(text,integer,boolean,text,uuid,text,text) to service_role;
grant execute on function public.cc_request_manual_print_v1(text,text,text,uuid,text) to service_role;
commit;
