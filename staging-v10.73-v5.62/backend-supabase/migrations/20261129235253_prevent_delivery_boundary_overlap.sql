begin;

create extension if not exists postgis with schema extensions;

create function private.cc_delivery_boundary_geometry(vertices jsonb)
returns extensions.geometry
language sql immutable strict set search_path = ''
as $function$
  select extensions.st_geomfromgeojson(pg_catalog.jsonb_build_object(
    'type','Polygon','coordinates',pg_catalog.jsonb_build_array(vertices || pg_catalog.jsonb_build_array(vertices->0))
  ));
$function$;

create function private.cc_delivery_boundary_conflicts(selected_route uuid, vertices jsonb)
returns jsonb
language plpgsql stable set search_path = ''
as $function$
declare
  outline extensions.geometry;
  conflicts jsonb;
begin
  if pg_catalog.jsonb_array_length(vertices) < 3 then
    raise exception 'Save a boundary with at least three points before publishing';
  end if;
  outline := private.cc_delivery_boundary_geometry(vertices);
  if not extensions.st_isvalid(outline,0) or extensions.st_isempty(outline) then
    raise exception 'The delivery boundary must enclose an area without crossing itself';
  end if;

  with published as materialized (
    select r.legacy_id, r.area, coalesce(nullif(a.name_en,''),r.area) as name_en,
      coalesce(nullif(a.name_ar,''),r.area) as name_ar,
      extensions.st_collectionextract(extensions.st_makevalid(private.cc_delivery_boundary_geometry(b.published_vertices)),3) as shape
    from public.cc_delivery_area_boundaries b
    join public.cc_area_routes_core r on r.id=b.route_id
    left join lateral (
      select names.name_en,names.name_ar from public.cc_channel_delivery_areas names
      where names.source_route_id=r.id and names.channel_code='customer_web'
      order by names.active desc,names.id limit 1
    ) a on true
    where b.route_id<>selected_route and b.published_at is not null
  )
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'areaKey',legacy_id,'nameEn',name_en,'nameAr',name_ar,
    'geometry',extensions.st_asgeojson(extensions.st_collectionextract(extensions.st_intersection(outline,shape),3),9,0)::jsonb
  ) order by area,legacy_id),'[]'::jsonb) into conflicts
  from published
  where outline operator(extensions.&&) shape and extensions.st_relate(outline,shape,'2********');
  return conflicts;
end
$function$;

create function public.cc_check_delivery_boundary_v1(p_area_key text, p_expected_updated_at timestamptz)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $function$
declare
  boundary public.cc_delivery_area_boundaries%rowtype;
begin
  select b.* into boundary from public.cc_delivery_area_boundaries b
    join public.cc_area_routes_core r on r.id=b.route_id
    where r.legacy_id=p_area_key and r.active;
  if not found then raise exception 'Save a boundary draft before checking overlaps'; end if;
  if boundary.updated_at is distinct from p_expected_updated_at then
    raise exception 'Boundary changed. Reopen the map before checking.';
  end if;
  return pg_catalog.jsonb_build_object('conflicts',private.cc_delivery_boundary_conflicts(boundary.route_id,boundary.vertices));
end
$function$;

create or replace function public.cc_publish_delivery_boundary_v1(
  p_area_key text, p_expected_updated_at timestamptz, p_expected_published_at timestamptz,
  p_publish boolean, p_actor uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  route uuid;
  boundary public.cc_delivery_area_boundaries%rowtype;
  outline polygon;
  conflicts jsonb;
begin
  if p_publish is null then raise exception 'Choose whether to publish the boundary'; end if;
  -- Check and publish as one transaction, including when different areas are published at the same time.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('city-center:delivery-boundary:publication',0));
  -- Draft saves also lock the area before changing its boundary.
  select id into route from public.cc_area_routes_core where legacy_id=p_area_key and active for update;
  if route is null then raise exception 'Delivery area was not found'; end if;

  select * into boundary from public.cc_delivery_area_boundaries where route_id=route;
  if not found then raise exception 'Save a boundary draft before publishing'; end if;
  if boundary.updated_at is distinct from p_expected_updated_at
     or boundary.published_at is distinct from p_expected_published_at then
    raise exception 'Boundary changed. Reopen the map before publishing.';
  end if;

  if p_publish then
    conflicts := private.cc_delivery_boundary_conflicts(route,boundary.vertices);
    if pg_catalog.jsonb_array_length(conflicts)>0 then
      raise exception 'Boundary overlaps a published delivery area' using errcode='PZ001',detail=conflicts::text;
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

revoke all on function private.cc_delivery_boundary_geometry(jsonb),
  private.cc_delivery_boundary_conflicts(uuid,jsonb), public.cc_check_delivery_boundary_v1(text,timestamptz)
  from public, anon, authenticated, service_role;
grant execute on function public.cc_check_delivery_boundary_v1(text,timestamptz) to service_role;

commit;
