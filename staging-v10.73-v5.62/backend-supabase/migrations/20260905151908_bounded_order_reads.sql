-- Opt-in working-set synchronization. Historical orders are never deleted.
begin;

create index if not exists cc_orders_created_id_idx on public.cc_orders(created_at desc,order_id desc);
create index if not exists cc_orders_branch_created_id_idx on public.cc_orders(branch,created_at desc,order_id desc);
create index if not exists cc_orders_branch_updated_idx on public.cc_orders(branch,updated_at);
create index if not exists cc_orders_phone_created_idx on public.cc_orders((snapshot->>'phone'),created_at desc,order_id desc);
create index if not exists cc_orders_active_read_idx on public.cc_orders(branch,order_id)
 where status in ('waiting','accepted','dispatched');
create index if not exists cc_orders_cancel_attention_idx on public.cc_orders(branch,order_id)
 where status='cancelled' and coalesce(snapshot->>'cancelNoticeAt','')<>''
 and not coalesce(snapshot->'statusHistory','[]'::jsonb) @> '[{"status":"cancellation notification acknowledged"}]'::jsonb;

-- A single statement snapshot produces BOTH the checkpoint and its payload.
-- No global sequence/timestamp is treated as COMMIT order, and no shared write lock.
create or replace function public.cc_order_working_set_v1(p_branch text default '',p_known text default '')
returns jsonb language sql stable security definer set search_path='' as $$
 with bounds as (select ((pg_catalog.statement_timestamp() at time zone 'Asia/Baghdad')::date-1)::timestamp at time zone 'Asia/Baghdad' as cutoff),
 ids as materialized (
  select o.order_id from public.cc_orders o,bounds b where o.created_at>=b.cutoff and (p_branch='' or o.branch=p_branch)
  union select o.order_id from public.cc_orders o,bounds b where o.updated_at>=b.cutoff and (p_branch='' or o.branch=p_branch)
  union select o.order_id from public.cc_orders o where o.status in ('waiting','accepted','dispatched') and (p_branch='' or o.branch=p_branch)
  union select o.order_id from public.cc_orders o where o.status='cancelled' and coalesce(o.snapshot->>'cancelNoticeAt','')<>''
   and not coalesce(o.snapshot->'statusHistory','[]'::jsonb) @> '[{"status":"cancellation notification acknowledged"}]'::jsonb and (p_branch='' or o.branch=p_branch)
  union select c.order_id from public.cc_order_changes c where c.status='pending' and (p_branch='' or c.branch=p_branch)
 ), visible as materialized (
  select o.order_id,o.updated_at,o.content_version,o.status,o.branch,c.change_id,c.updated_at as changed_at
  -- Keep each lookup tied to one visible ID. A generic cached plan otherwise
  -- overestimates the recent-date UNION and scans the entire archive to join it.
  from ids cross join lateral (select r.order_id,r.updated_at,r.content_version,r.status,r.branch
   from public.cc_orders r where r.order_id=ids.order_id and (p_branch='' or r.branch=p_branch) offset 0) o
  left join public.cc_order_changes c on c.order_id=o.order_id and c.status='pending'
  where p_branch='' or o.branch=p_branch
 ), checkpoint as (
  select 'work-v1:'||pg_catalog.md5(coalesce(pg_catalog.string_agg(
   pg_catalog.jsonb_build_array(order_id,updated_at,content_version,status,branch,change_id,changed_at)::text,',' order by order_id),'')) as value from visible
 ) select pg_catalog.jsonb_build_object('checkpoint',cp.value,'scope','working-v1','row',
  case when cp.value=p_known then null else pg_catalog.jsonb_build_object(
   'key','cc6_orders','updated_at',pg_catalog.statement_timestamp(),
   'value',coalesce((select pg_catalog.jsonb_agg(public.cc_order_projection_one_v1(v.order_id)||
    pg_catalog.jsonb_build_object('stateUpdatedAt',greatest(v.updated_at,coalesce(v.changed_at,v.updated_at))) order by v.order_id) from visible v),'[]'::jsonb)) end)
 from checkpoint cp
$$;

-- Internal, authenticated Edge handler supplies branch scope. Maximum 100 rows.
create or replace function public.cc_order_history_page_v1(
 p_branch text default '',p_kind text default '',p_phone text default '',p_query text default '',p_date text default '',
 p_cursor jsonb default null,p_limit integer default 50)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; page_size integer:=least(100,greatest(1,coalesce(p_limit,50)));
 scope jsonb:=pg_catalog.jsonb_build_array(p_branch,p_kind,p_phone,p_query,p_date);
 as_of timestamptz:=pg_catalog.statement_timestamp(); cursor_at timestamptz; cursor_id text; day_start timestamptz;
begin
 if p_kind not in ('','delivered','cancelled','failed','closed') or length(p_query)>100 or length(p_phone)>64 then raise exception 'Invalid history filter'; end if;
 if p_cursor is not null and p_cursor<>'null'::jsonb then
  if p_cursor->'scope' is distinct from scope or coalesce(p_cursor->>'id','')='' then raise exception 'Invalid history cursor'; end if;
  as_of:=(p_cursor->>'asOf')::timestamptz; cursor_at:=(p_cursor->>'at')::timestamptz; cursor_id:=p_cursor->>'id';
  if as_of is null or cursor_at is null then raise exception 'Invalid history cursor'; end if;
 end if;
 if p_date<>'' then day_start:=p_date::date::timestamp at time zone 'Asia/Baghdad'; end if;
 with candidates as materialized (
  select o.* from public.cc_orders o where (p_branch='' or o.branch=p_branch)
   and (p_kind='' or (p_kind='closed' and o.status in ('cancelled','failed')) or o.status=p_kind)
   and (p_phone='' or o.snapshot->>'phone'=p_phone)
   and (p_query='' or position(lower(p_query) in lower(concat_ws(' ',o.order_no,o.snapshot->>'firstName',o.snapshot->>'lastName',o.snapshot->>'phone',o.snapshot->'address'->>'area',o.snapshot->'address'->>'street',o.snapshot->'address'->>'details')))>0)
   and (day_start is null or (o.created_at>=day_start and o.created_at<day_start+interval '1 day'))
   and o.created_at<=as_of and (cursor_at is null or (o.created_at,o.order_id)<(cursor_at,cursor_id))
  order by o.created_at desc,o.order_id desc limit page_size+1
 ), page as materialized (select * from candidates order by created_at desc,order_id desc limit page_size)
 select pg_catalog.jsonb_build_object('rows',coalesce((select pg_catalog.jsonb_agg(
   public.cc_order_projection_one_v1(o.order_id)||pg_catalog.jsonb_build_object('stateUpdatedAt',o.updated_at) order by o.created_at desc,o.order_id desc) from page o),'[]'::jsonb),
  'nextCursor',case when (select count(*) from candidates)>page_size then
   (select pg_catalog.jsonb_build_object('scope',scope,'asOf',as_of,'at',created_at,'id',order_id) from page order by created_at,order_id limit 1) else null end,
  'asOf',as_of) into result;
 return result;
end $$;

create or replace function public.cc_customer_order_stats_v1(p_phone text,p_branch text default '')
returns jsonb language sql stable security definer set search_path='' as $$
 with selected as materialized (select * from public.cc_orders where snapshot->>'phone'=p_phone and (p_branch='' or branch=p_branch)),
 totals as (select count(*) as count,count(*) filter(where status='cancelled') as canc,
  count(*) filter(where status='failed' or coalesce(snapshot->>'deliveryIssue','')<>'') as failed,
  coalesce(sum((snapshot->>'finalTotal')::numeric) filter(where status='delivered'),0) as spend,
  count(*) filter(where status='delivered') as completed from selected),
 last_orders as (select * from selected order by created_at desc,order_id desc limit 5)
 select pg_catalog.jsonb_build_object('count',t.count,'canc',t.canc,'failed',t.failed,'spend',t.spend,
  'aov',case when t.completed>0 then round(t.spend/t.completed) else 0 end,
  'last',(select public.cc_order_projection_one_v1(order_id)||pg_catalog.jsonb_build_object('stateUpdatedAt',updated_at) from last_orders order by created_at desc,order_id desc limit 1),
  'last5',coalesce((select pg_catalog.jsonb_agg(public.cc_order_projection_one_v1(order_id)||pg_catalog.jsonb_build_object('stateUpdatedAt',updated_at) order by created_at desc,order_id desc) from last_orders),'[]'::jsonb),
  'favorite',coalesce((select i->>'name' from selected s cross join lateral pg_catalog.jsonb_array_elements(coalesce(s.snapshot->'items','[]'::jsonb)) i
   group by i->>'name' order by sum(coalesce((i->>'qty')::numeric,0)) desc,i->>'name' limit 1),'—')) from totals t
$$;

revoke all on function public.cc_order_working_set_v1(text,text) from public,anon,authenticated;
revoke all on function public.cc_order_history_page_v1(text,text,text,text,text,jsonb,integer) from public,anon,authenticated;
revoke all on function public.cc_customer_order_stats_v1(text,text) from public,anon,authenticated;
grant execute on function public.cc_order_working_set_v1(text,text) to service_role;
grant execute on function public.cc_order_history_page_v1(text,text,text,text,text,jsonb,integer) to service_role;
grant execute on function public.cc_customer_order_stats_v1(text,text) to service_role;
commit;
