-- Online listings retain their IDs, display names, and channel-specific settings.
-- Linked areas read the shared Call Center route for fees, ETA, and assignment.
do $migration$
begin
  if exists (
    select 1
    from public.cc_channel_delivery_areas a
    join public.cc_area_routes_core r on r.id=a.source_route_id
    where a.active and (
      not r.active
      or (a.primary_branch_id,a.delivery_fee,a.base_eta_minutes,a.backup_mode)
        is distinct from (r.primary_branch_id,r.delivery_fee,r.base_eta_minutes,r.backup_mode)
      or exists (
        (select b.branch_id,b.rank from public.cc_channel_area_backups b
          where b.channel_code=a.channel_code and b.area_id=a.id and b.active
         except
         select b.branch_id,b.rank from public.cc_area_route_backups_core b where b.route_id=r.id and b.active)
        union all
        (select b.branch_id,b.rank from public.cc_area_route_backups_core b where b.route_id=r.id and b.active
         except
         select b.branch_id,b.rank from public.cc_channel_area_backups b
          where b.channel_code=a.channel_code and b.area_id=a.id and b.active)
      )
    )
  ) then
    raise exception 'Active delivery rules differ between linked areas. Review the differences before sharing them.';
  end if;
end
$migration$;

create view public.cc_effective_channel_delivery_areas
with (security_invoker = true) as
select a.channel_code, a.id, a.source_route_id, r.legacy_id as shared_area_key,
       a.city, a.area, a.normalized_area, a.name_en, a.name_ar,
       coalesce(r.primary_branch_id, a.primary_branch_id) as primary_branch_id,
       a.provider_id, coalesce(r.delivery_fee, a.delivery_fee) as delivery_fee,
       coalesce(r.base_eta_minutes, a.base_eta_minutes) as base_eta_minutes,
       a.minimum_order, coalesce(r.backup_mode, a.backup_mode) as backup_mode,
       a.active and (a.source_route_id is null or coalesce(r.active, false)) as active,
       a.active as online_enabled, a.created_at, a.updated_at
from public.cc_channel_delivery_areas a
left join public.cc_area_routes_core r on r.id = a.source_route_id;

create view public.cc_effective_channel_area_backups
with (security_invoker = true) as
select a.channel_code, a.id as area_id, b.branch_id, b.rank, b.active
from public.cc_channel_delivery_areas a
join public.cc_area_route_backups_core b on b.route_id = a.source_route_id
union all
select b.channel_code, b.area_id, b.branch_id, b.rank, b.active
from public.cc_channel_area_backups b
join public.cc_channel_delivery_areas a on a.channel_code = b.channel_code and a.id = b.area_id
where a.source_route_id is null;

revoke all on public.cc_effective_channel_delivery_areas, public.cc_effective_channel_area_backups
  from public, anon, authenticated, service_role;
grant select on public.cc_effective_channel_delivery_areas, public.cc_effective_channel_area_backups to service_role;

-- The Branch App already updates this per-area override atomically. Reuse that
-- exact key during online routing, including when a backup branch is considered.
create function private.cc_customer_delivery_branch_state(
  p_channel text, p_branch uuid, p_at timestamptz, p_check_busy boolean,
  p_now timestamptz, p_area_key text, p_normalized_area text
) returns jsonb
language plpgsql stable set search_path = ''
as $function$
declare
  settings jsonb;
  area_key text := p_area_key;
begin
  select s.value -> b.legacy_name into settings
  from public.cc_branches_core b
  join public.cc_live_state s on s.key = 'cc6_branch_load'
  where b.id = p_branch;

  if area_key is null then
    select coalesce(a->>'key', a->>'id') into area_key
    from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(settings->'areaAssignments')='array'
      then settings->'areaAssignments' else '[]'::jsonb end) a
    where private.cc_area_norm(a->>'area') = p_normalized_area
    limit 1;
  end if;

  if settings -> 'areaOverrides' -> area_key ->> 'closed' = 'true' then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'area closed by branch');
  end if;
  return private.cc_customer_channel_branch_state(p_channel,p_branch,'delivery',p_at,p_check_busy,p_now);
end
$function$;

revoke all on function private.cc_customer_delivery_branch_state(text,uuid,timestamptz,boolean,timestamptz,text,text)
  from public, anon, authenticated;
grant execute on function private.cc_customer_delivery_branch_state(text,uuid,timestamptz,boolean,timestamptz,text,text) to service_role;

do $migration$
declare
  definition text;
  primary_call constant text := 'p_channel_code, route_row.primary_branch_id, ''delivery'', dt, check_busy, p_now';
  backup_call constant text := 'p_channel_code, b.id, ''delivery'', dt, check_busy, p_now';
begin
  definition := pg_get_functiondef('public.cc_route_customer_channel_order_secure(text,text,text,timestamptz,timestamptz)'::regprocedure);
  if strpos(definition,'from public.cc_channel_delivery_areas')=0
     or strpos(definition,'from public.cc_channel_area_backups backup')=0
     or strpos(definition,primary_call)=0 or strpos(definition,backup_call)=0 then
    raise exception 'Unexpected online delivery route source';
  end if;
  definition := replace(definition,'from public.cc_channel_delivery_areas','from public.cc_effective_channel_delivery_areas');
  definition := replace(definition,'from public.cc_channel_area_backups backup','from public.cc_effective_channel_area_backups backup');
  definition := replace(definition,'private.cc_customer_channel_branch_state(','private.cc_customer_delivery_branch_state(');
  definition := replace(definition,primary_call,
    'p_channel_code, route_row.primary_branch_id, dt, check_busy, p_now, route_row.shared_area_key, route_row.normalized_area');
  definition := replace(definition,backup_call,
    'p_channel_code, b.id, dt, check_busy, p_now, route_row.shared_area_key, route_row.normalized_area');
  execute definition;

  definition := pg_get_functiondef('public.cc_customer_public_bootstrap_v2(text)'::regprocedure);
  if strpos(definition,'from public.cc_channel_delivery_areas area')=0 then
    raise exception 'Unexpected public delivery catalog source';
  end if;
  execute replace(definition,'from public.cc_channel_delivery_areas area','from public.cc_effective_channel_delivery_areas area');
end
$migration$;

-- Route and backup changes are already projected in the route write transaction.
-- Update the Branch App assignment list in that transaction, while preserving the
-- branch's current closures and delays even if a toggle was saved concurrently.
create function private.cc_sync_shared_area_assignments()
returns trigger language plpgsql security definer set search_path = ''
as $function$
declare
  load_state jsonb;
  previous_state jsonb;
  physical_branch text;
  assignments jsonb;
begin
  if pg_catalog.jsonb_typeof(new.value) is distinct from 'array' then
    raise exception 'Delivery area settings must be an array';
  end if;
  select value into load_state from public.cc_live_state where key='cc6_branch_load' for update;
  if pg_catalog.jsonb_typeof(load_state) is distinct from 'object' then return new; end if;
  previous_state := load_state;

  for physical_branch in select legacy_name from public.cc_branches_core where active loop
    select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'key', coalesce(nullif(area->>'id',''),area->>'area',area->>'name'),
      'id', coalesce(nullif(area->>'id',''),area->>'area',area->>'name'),
      'area', coalesce(area->>'area',area->>'name'),
      'primaryBranch', area->>'branch', 'role', case when area->>'branch'=physical_branch then 'primary' else 'backup' end,
      'backupRank', case when area->>'branch'<>physical_branch then backup.rank end,
      'fee', case when coalesce(area->>'fee','') ~ '^[0-9]{1,12}(\.[0-9]{1,4})?$' then (area->>'fee')::numeric else 0 end,
      'eta', case when coalesce(area->>'eta','') ~ '^[0-9]{1,8}$' then greatest(1,least(360,(area->>'eta')::integer)) else 45 end
    ) order by position),'[]'::jsonb) into assignments
    from pg_catalog.jsonb_array_elements(new.value) with ordinality as routes(area,position)
    left join lateral (
      select case when pg_catalog.jsonb_typeof(value)='string' then ordinality::integer
        when coalesce(value->>'rank','') ~ '^[0-9]{1,8}$' then greatest(1,(value->>'rank')::integer)
        else 1 end as rank
      from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(area->'backups')='array'
        then area->'backups' else '[]'::jsonb end) with ordinality
      where coalesce(value->>'branch',value#>>'{}')=physical_branch
      limit 1
    ) backup on true
    where coalesce(nullif(area->>'id',''),area->>'area',area->>'name') is not null
      and (area->>'branch'=physical_branch or backup.rank is not null);

    load_state := pg_catalog.jsonb_set(load_state,array[physical_branch],
      coalesce(load_state->physical_branch,'{}'::jsonb) || pg_catalog.jsonb_build_object('areaAssignments',assignments));
  end loop;
  if load_state is distinct from previous_state then
    update public.cc_live_state set value=load_state, updated_at=pg_catalog.clock_timestamp(),
      updated_by_user_id=new.updated_by_user_id, updated_by_label=new.updated_by_label,
      updated_by_role=new.updated_by_role where key='cc6_branch_load';
  end if;
  return new;
end
$function$;
revoke all on function private.cc_sync_shared_area_assignments() from public, anon, authenticated;
create trigger cc_zz_sync_shared_area_assignments
after insert or update of value on public.cc_live_state
for each row when (new.key='cc6_area_routes')
execute function private.cc_sync_shared_area_assignments();

-- Drafts are separate from operational routing and keyed to the durable area ID.
create table public.cc_delivery_area_boundaries (
  route_id uuid primary key references public.cc_area_routes_core(id) on delete cascade,
  vertices jsonb not null,
  updated_at timestamptz not null,
  updated_by uuid,
  constraint cc_delivery_boundary_array check (pg_catalog.jsonb_typeof(vertices)='array')
);
alter table public.cc_delivery_area_boundaries enable row level security;
revoke all on public.cc_delivery_area_boundaries from public, anon, authenticated, service_role;
grant select on public.cc_delivery_area_boundaries to service_role;

create function public.cc_save_delivery_boundary_v1(
  p_area_key text, p_vertices jsonb, p_expected_updated_at timestamptz, p_actor uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  route uuid;
  previous timestamptz;
  vertex jsonb;
  points point[] := array[]::point[];
  n integer;
  i integer;
  j integer;
  next_i integer;
  next_j integer;
  doubled_area double precision := 0;
  saved public.cc_delivery_area_boundaries;
begin
  if pg_catalog.jsonb_typeof(p_vertices) is distinct from 'array' then raise exception 'Invalid boundary'; end if;
  n := pg_catalog.jsonb_array_length(p_vertices);
  if (n > 0 and n < 3) or n > 128 then raise exception 'A boundary needs 3 to 128 points'; end if;
  for vertex in select value from pg_catalog.jsonb_array_elements(p_vertices) loop
    if pg_catalog.jsonb_typeof(vertex) <> 'array' or pg_catalog.jsonb_array_length(vertex) <> 2
       or pg_catalog.jsonb_typeof(vertex->0) <> 'number' or pg_catalog.jsonb_typeof(vertex->1) <> 'number'
       or (vertex->>0)::numeric not between -180 and 180 or (vertex->>1)::numeric not between -85 and 85 then
      raise exception 'Invalid boundary point';
    end if;
    points := pg_catalog.array_append(points, pg_catalog.point((vertex->>0)::double precision,(vertex->>1)::double precision));
  end loop;
  for i in 1..n loop
    next_i := (i % n)+1;
    doubled_area := doubled_area + (points[i])[0]*(points[next_i])[1] - (points[next_i])[0]*(points[i])[1];
    for j in i+1..n loop
      next_j := (j % n)+1;
      if points[i] ~= points[j] then raise exception 'Boundary points must be distinct'; end if;
      if j<>next_i and next_j<>i and
         pg_catalog.lseg(points[i],points[next_i]) ?# pg_catalog.lseg(points[j],points[next_j]) then
        raise exception 'Boundary edges cannot cross';
      end if;
    end loop;
  end loop;
  if n>0 and abs(doubled_area)<0.000000000001 then raise exception 'Boundary must enclose an area'; end if;

  select id into route from public.cc_area_routes_core where legacy_id=p_area_key and active for update;
  if route is null then raise exception 'Delivery area was not found'; end if;
  select updated_at into previous from public.cc_delivery_area_boundaries where route_id=route;
  if previous is distinct from p_expected_updated_at then raise exception 'Boundary changed. Reopen the map before saving.'; end if;
  insert into public.cc_delivery_area_boundaries(route_id,vertices,updated_at,updated_by)
  values(route,p_vertices,pg_catalog.clock_timestamp(),p_actor)
  on conflict(route_id) do update set vertices=excluded.vertices, updated_at=excluded.updated_at, updated_by=excluded.updated_by
  returning * into saved;
  return pg_catalog.jsonb_build_object('vertices',saved.vertices,'updatedAt',saved.updated_at);
end
$function$;
revoke all on function public.cc_save_delivery_boundary_v1(text,jsonb,timestamptz,uuid) from public, anon, authenticated;
grant execute on function public.cc_save_delivery_boundary_v1(text,jsonb,timestamptz,uuid) to service_role;
