begin;

-- A draft remains editable while the published polygon continues to serve customers.
alter table public.cc_delivery_area_boundaries
  add column published_vertices jsonb,
  add column published_outline polygon,
  add column published_at timestamptz,
  add column published_by uuid,
  add constraint cc_boundary_publication_complete check (
    (published_vertices is null and published_outline is null and published_at is null and published_by is null)
    or (published_vertices is not null and published_outline is not null and published_at is not null)
  );

create function public.cc_publish_delivery_boundary_v1(
  p_area_key text, p_expected_updated_at timestamptz, p_expected_published_at timestamptz,
  p_publish boolean, p_actor uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  route uuid;
  boundary public.cc_delivery_area_boundaries%rowtype;
  outline polygon;
begin
  if p_publish is null then raise exception 'Choose whether to publish the boundary'; end if;
  -- The draft save RPC acquires the same lock first.
  select id into route from public.cc_area_routes_core where legacy_id=p_area_key and active for update;
  if route is null then raise exception 'Delivery area was not found'; end if;

  select * into boundary from public.cc_delivery_area_boundaries where route_id=route;
  if not found then raise exception 'Save a boundary draft before publishing'; end if;
  if boundary.updated_at is distinct from p_expected_updated_at
     or boundary.published_at is distinct from p_expected_published_at then
    raise exception 'Boundary changed. Reopen the map before publishing.';
  end if;

  if p_publish then
    if pg_catalog.jsonb_array_length(boundary.vertices) < 3 then
      raise exception 'Save a boundary with at least three points before publishing';
    end if;
    select ('(' || pg_catalog.string_agg(
      pg_catalog.point((v->>0)::double precision,(v->>1)::double precision)::text, ',' order by position
    ) || ')')::polygon into outline
    from pg_catalog.jsonb_array_elements(boundary.vertices) with ordinality as points(v, position);

    update public.cc_delivery_area_boundaries
      set published_vertices=boundary.vertices, published_outline=outline,
          published_at=pg_catalog.clock_timestamp(), published_by=p_actor
      where route_id=route returning * into boundary;
  else
    update public.cc_delivery_area_boundaries
      set published_vertices=null, published_outline=null, published_at=null, published_by=null
      where route_id=route returning * into boundary;
  end if;

  return pg_catalog.jsonb_build_object('vertices',boundary.vertices,'updatedAt',boundary.updated_at,
    'publishedVertices',boundary.published_vertices,'publishedAt',boundary.published_at);
end
$function$;

create function public.cc_resolve_delivery_location_v1(
  p_channel text, p_latitude double precision, p_longitude double precision
) returns jsonb
language sql stable set search_path = ''
as $function$
  select case count(*)
    when 0 then pg_catalog.jsonb_build_object('status','outside')
    when 1 then pg_catalog.jsonb_build_object('status','matched','area',(pg_catalog.jsonb_agg(match.area))->0)
    else pg_catalog.jsonb_build_object('status','overlap')
  end
  from (
    select pg_catalog.jsonb_build_object('routingKey',a.area,'nameAr',a.name_ar,'nameEn',a.name_en,
      'deliveryFee',a.delivery_fee,'baseEta',a.base_eta_minutes) as area
    from public.cc_effective_channel_delivery_areas a
    join public.cc_delivery_area_boundaries boundary on boundary.route_id=a.source_route_id
    where a.channel_code=p_channel and a.active and boundary.published_at is not null
      and p_latitude between -85 and 85 and p_longitude between -180 and 180
      and boundary.published_outline operator(pg_catalog.@>) pg_catalog.point(p_longitude,p_latitude)
    limit 2
  ) match;
$function$;

revoke all on function public.cc_publish_delivery_boundary_v1(text,timestamptz,timestamptz,boolean,uuid),
  public.cc_resolve_delivery_location_v1(text,double precision,double precision)
  from public, anon, authenticated, service_role;
grant execute on function public.cc_publish_delivery_boundary_v1(text,timestamptz,timestamptz,boolean,uuid),
  public.cc_resolve_delivery_location_v1(text,double precision,double precision) to service_role;

create function private.cc_delivery_area_for_address(p_channel text, p_address public.cc_customer_addresses_core)
returns text language plpgsql stable set search_path = ''
as $function$
declare
  location jsonb;
  current_area text;
begin
  if p_channel <> 'customer_web' or p_address.location_source is distinct from 'customer_web_boundary' then
    return p_address.area;
  end if;

  location := public.cc_resolve_delivery_location_v1(p_channel,p_address.latitude,p_address.longitude);
  current_area := location#>>'{area,routingKey}';
  if current_area is null or private.cc_area_norm(current_area) is distinct from private.cc_area_norm(p_address.area) then
    raise exception 'Delivery map pin needs to be confirmed again';
  end if;
  return current_area;
end
$function$;
revoke all on function private.cc_delivery_area_for_address(text,public.cc_customer_addresses_core)
  from public, anon, authenticated, service_role;

-- Keep the existing quote/create pipeline, including closure, backup, and replay rules.
do $migration$
declare
  definition text;
  quote_marker constant text := 'p_channel_code, address_row.area, p_delivery_when, p_scheduled_at, p_now';
  catalog_marker constant text := 'area.active, area.provider_id, provider.code as provider_code,';
begin
  definition := pg_catalog.pg_get_functiondef(
    'public.cc_quote_customer_channel_order_secure(text,uuid,uuid,jsonb,text,timestamptz,timestamptz)'::regprocedure);
  if pg_catalog.strpos(definition,quote_marker)=0 then raise exception 'Expected delivery address routing call was not found'; end if;
  definition := pg_catalog.replace(definition,'address_row record;', 'address_row public.cc_customer_addresses_core%rowtype;');
  execute pg_catalog.replace(definition,quote_marker,
    'p_channel_code, private.cc_delivery_area_for_address(p_channel_code,address_row), p_delivery_when, p_scheduled_at, p_now');

  definition := pg_catalog.pg_get_functiondef('public.cc_customer_public_bootstrap_v2(text)'::regprocedure);
  if pg_catalog.strpos(definition,catalog_marker)=0 then raise exception 'Expected public delivery area projection was not found'; end if;
  execute pg_catalog.replace(definition,catalog_marker,
    'area.active, exists (select 1 from public.cc_delivery_area_boundaries boundary'
    ' where boundary.route_id=area.source_route_id and boundary.published_at is not null) as has_published_boundary,'
    ' area.provider_id, provider.code as provider_code,');
end
$migration$;

commit;
