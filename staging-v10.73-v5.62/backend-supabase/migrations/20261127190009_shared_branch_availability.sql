-- The Android Branch App sends a heartbeat every 10 seconds. Keep its
-- existing 30-second tolerance and use the same database clock for routing.
create function private.cc_device_heartbeat_grace_seconds()
returns integer language sql immutable set search_path = ''
as $function$ select 30 $function$;

create function private.cc_device_heartbeat_is_recent(p_seen_at timestamptz, p_now timestamptz)
returns boolean language sql immutable set search_path = ''
as $function$
  select coalesce(p_seen_at > '1970-01-01 00:00:00+00'::timestamptz and
    p_seen_at >= p_now - pg_catalog.make_interval(secs => private.cc_device_heartbeat_grace_seconds()), false)
$function$;

create function private.cc_branch_device_online_at(p_branch text, p_now timestamptz)
returns boolean language sql stable set search_path = ''
as $function$
  select exists (
    select 1 from public.cc_branch_device_heartbeats h
    where h.branch=p_branch and private.cc_device_heartbeat_is_recent(h.last_seen_at,p_now)
  )
$function$;

revoke all on function private.cc_device_heartbeat_grace_seconds(),
  private.cc_device_heartbeat_is_recent(timestamptz,timestamptz),
  private.cc_branch_device_online_at(text,timestamptz) from public,anon,authenticated;

create function public.cc_branch_device_health_snapshot_v1()
returns jsonb language sql stable security definer set search_path = ''
as $function$
  with snapshot_time as (select pg_catalog.statement_timestamp() as seen_now),
  configured as (
    select distinct pg_catalog.btrim(branch) as branch
    from public.cc_live_state s cross join lateral pg_catalog.jsonb_array_elements_text(
      case when pg_catalog.jsonb_typeof(s.value)='array' then s.value else '[]'::jsonb end
    ) entries(branch)
    where s.key='cc6_branches' and pg_catalog.btrim(branch)<>''
  )
  select pg_catalog.jsonb_build_object(
    'branches',coalesce((
      select pg_catalog.jsonb_object_agg(c.branch,pg_catalog.jsonb_build_object(
        'online',private.cc_device_heartbeat_is_recent(h.last_seen_at,t.seen_now),
        'lastSeenAt',h.last_seen_at,
        'ageSeconds',case when h.last_seen_at is not null
          then greatest(0,pg_catalog.floor(extract(epoch from t.seen_now-h.last_seen_at))) end,
        'appVersion',h.app_version,'heartbeatEnrolled',h.branch is not null,
        'source',case when h.branch is null then 'not_enrolled' else 'android_heartbeat' end
      ))
      from configured c left join public.cc_branch_device_heartbeats h on h.branch=c.branch
    ),'{}'::jsonb),
    'offlineAfterSeconds',private.cc_device_heartbeat_grace_seconds(),
    'serverTime',t.seen_now
  ) from snapshot_time t
$function$;

create function public.cc_record_branch_device_heartbeat_v1(
  p_branch text, p_device_id text, p_app_version text,p_user_id uuid,p_offline boolean
) returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  seen timestamptz;
  seen_now timestamptz := pg_catalog.clock_timestamp();
begin
  if not coalesce(private.cc_is_configured_branch(p_branch),false) then
    raise exception 'Invalid branch device';
  end if;
  if nullif(pg_catalog.btrim(p_device_id),'') is null or pg_catalog.length(p_device_id)>128 then
    raise exception 'Device ID is required';
  end if;

  if p_offline then
    -- An older handset signing out must not overwrite a different handset's
    -- current heartbeat for the same branch.
    update public.cc_branch_device_heartbeats set
      last_seen_at='1970-01-01 00:00:00+00'::timestamptz, updated_at=seen_now
    where branch=p_branch and device_id=p_device_id and updated_at<=seen_now;
    select last_seen_at into seen from public.cc_branch_device_heartbeats where branch=p_branch;
  else
    insert into public.cc_branch_device_heartbeats(branch,device_id,app_version,user_id,last_seen_at,updated_at)
    values(p_branch,p_device_id,nullif(pg_catalog.left(p_app_version,80),''),p_user_id,seen_now,seen_now)
    on conflict(branch) do update set device_id=excluded.device_id,app_version=excluded.app_version,
      user_id=excluded.user_id,last_seen_at=excluded.last_seen_at,updated_at=excluded.updated_at
    where cc_branch_device_heartbeats.updated_at<=excluded.updated_at
    returning last_seen_at into seen;
    if not found then
      select last_seen_at into seen from public.cc_branch_device_heartbeats where branch=p_branch;
    end if;
  end if;

  return pg_catalog.jsonb_build_object(
    'ok',true,'branch',p_branch,'online',private.cc_device_heartbeat_is_recent(seen,seen_now),
    'lastSeenAt',seen,'offlineAfterSeconds',private.cc_device_heartbeat_grace_seconds()
  );
end
$function$;

revoke all on function public.cc_branch_device_health_snapshot_v1(),
  public.cc_record_branch_device_heartbeat_v1(text,text,text,uuid,boolean) from public,anon,authenticated;
grant execute on function public.cc_branch_device_health_snapshot_v1(),
  public.cc_record_branch_device_heartbeat_v1(text,text,text,uuid,boolean) to service_role;

create function private.cc_call_center_delivery_branch_state(
  p_branch uuid,p_at timestamptz,p_check_busy boolean,p_now timestamptz,p_area_key text
) returns jsonb language plpgsql stable set search_path = ''
as $function$
declare
  settings jsonb;
begin
  select s.value -> b.legacy_name into settings
  from public.cc_branches_core b join public.cc_live_state s on s.key='cc6_branch_load'
  where b.id=p_branch;
  if settings->'areaOverrides'->p_area_key->>'closed'='true' then
    return pg_catalog.jsonb_build_object('ok',false,'reason','area closed by branch');
  end if;
  return private.cc_branch_route_state(p_branch,p_at,p_check_busy,p_now);
end
$function$;

create function private.cc_route_call_center_device_fallback(p_order jsonb,p_now timestamptz)
returns jsonb language plpgsql stable set search_path = ''
as $function$
declare
  branch text := p_order->>'branch';
  planned jsonb;
  replacement text;
  history jsonb;
begin
  -- Preserve manual assignment and the legacy create contract. The existing
  -- canonicalizer still validates the selected area, items and server totals.
  if p_order->>'autoBranch' is distinct from branch or
     (p_order->'branchOverride' is not null and p_order->'branchOverride'<>'null'::jsonb) or
     nullif(pg_catalog.btrim(p_order->>'overrideReason'),'') is not null then
    return p_order;
  end if;
  planned := public.cc_route_order_secure(p_order#>>'{address,area}','now',null,p_now);
  if planned->>'ok' is distinct from 'true' then return p_order; end if;
  replacement := planned->>'branch';
  if replacement is null or replacement=branch then return p_order; end if;
  history := case when pg_catalog.jsonb_typeof(p_order->'rerouteHistory')='array'
    then p_order->'rerouteHistory' else '[]'::jsonb end;
  return p_order || pg_catalog.jsonb_build_object(
    'branch',replacement,'autoBranch',replacement,'primaryBranch',planned->>'primaryBranch',
    'rerouteReason','Branch device offline: '||branch||' → '||replacement,
    'rerouteHistory',history || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
      'from',branch,'to',replacement,'at',p_now,'reason','Branch device offline'))
  );
end
$function$;

revoke all on function private.cc_call_center_delivery_branch_state(uuid,timestamptz,boolean,timestamptz,text),
  private.cc_route_call_center_device_fallback(jsonb,timestamptz) from public,anon,authenticated;

do $migration$
declare
  definition text;
  router_anchor constant text := ' select * into s from public.cc_branch_operating_state where branch_id=p_branch_id;';
  create_anchor constant text := '  v_snapshot := public.cc_canonicalize_order_snapshot_v1(p_order, null, ''create'');';
  physical_primary constant text := 'private.cc_branch_route_state(r.primary_branch_id,dt,check_busy,p_now)';
  physical_backup constant text := 'private.cc_branch_route_state(b.id,dt,check_busy,p_now)';
begin
  -- Both the physical route planner and Online Ordering use this branch state.
  definition := pg_catalog.pg_get_functiondef('private.cc_branch_route_state(uuid,timestamptz,boolean,timestamptz)'::regprocedure);
  if pg_catalog.strpos(definition,router_anchor)=0 then raise exception 'Unexpected branch routing source'; end if;
  execute pg_catalog.replace(definition,router_anchor,
    $guard$ if not private.cc_branch_device_online_at(b.legacy_name,p_now) then
   return jsonb_build_object('ok',false,'reason','branch device offline','count',0,'max',8,'loadRatio',0);
 end if;
$guard$ || router_anchor);

  definition := pg_catalog.pg_get_functiondef('public.cc_route_order_secure(text,text,timestamptz,timestamptz)'::regprocedure);
  if pg_catalog.strpos(definition,physical_primary)=0 or pg_catalog.strpos(definition,physical_backup)=0 then
    raise exception 'Unexpected physical route planner source';
  end if;
  definition := pg_catalog.replace(definition,physical_primary,
    'private.cc_call_center_delivery_branch_state(r.primary_branch_id,dt,check_busy,p_now,r.legacy_id)');
  definition := pg_catalog.replace(definition,physical_backup,
    'private.cc_call_center_delivery_branch_state(b.id,dt,check_busy,p_now,r.legacy_id)');
  execute definition;

  -- Replays return above this check. A new Call Center order is validated after
  -- canonical pricing and before it consumes an order number.
  definition := pg_catalog.pg_get_functiondef('public.cc_create_order_v1(text,jsonb,text,uuid,text)'::regprocedure);
  if pg_catalog.strpos(definition,create_anchor)=0 then raise exception 'Unexpected Call Center create source'; end if;
  definition := pg_catalog.replace(definition,'  v_snapshot jsonb;','  v_snapshot jsonb; v_candidate jsonb;');
  execute pg_catalog.replace(definition,create_anchor,
    $guard$  v_candidate := p_order;
  if private.cc_is_configured_branch(p_order->>'branch')
    and not private.cc_branch_device_online_at(p_order->>'branch',v_now) then
    v_candidate := private.cc_route_call_center_device_fallback(p_order,v_now);
  end if;
  v_snapshot := public.cc_canonicalize_order_snapshot_v1(v_candidate, null, 'create');
  if not private.cc_branch_device_online_at(v_snapshot->>'branch',pg_catalog.clock_timestamp()) then
    raise exception using errcode='CCB01',message='The selected branch is temporarily unavailable.';
  end if;$guard$);
end
$migration$;
