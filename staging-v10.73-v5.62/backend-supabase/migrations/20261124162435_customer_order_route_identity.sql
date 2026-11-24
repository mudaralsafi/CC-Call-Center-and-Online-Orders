-- Accept both route identities already present in historical order snapshots.
-- Do not rewrite orders, change permissions, or loosen route/branch validation.
begin;
do $migration$
declare
  definition text;
  original text;
begin
  select pg_catalog.pg_get_functiondef('public.cc_canonicalize_order_snapshot_v1(jsonb,jsonb,text)'::regprocedure) into definition;
  original := definition;
  if pg_catalog.strpos(definition, 'where r.active = true and r.legacy_id = v_zone_id') = 0 then
    raise exception 'Expected canonical route lookup not found';
  end if;
  definition := pg_catalog.replace(definition,
    'where r.active = true and r.legacy_id = v_zone_id',
    'where r.active = true and (r.legacy_id = v_zone_id or r.id::text = v_zone_id)');
  -- A waiting-order note edit must retain the original channel prices, promotion,
  -- delivery fee and route, just like an acknowledged accepted-order note edit.
  if pg_catalog.strpos(definition, '  if v_mode = ''note'' then') = 0 then
    raise exception 'Expected note canonicalization block not found';
  end if;
  definition := pg_catalog.replace(definition, '  if v_mode = ''note'' then', $replacement$
  if v_mode = 'waiting'
     and p_before is not null
     and (v_before - 'items' - 'generalNotes' - 'stateUpdatedAt')
       = (v_order - 'items' - 'generalNotes' - 'stateUpdatedAt')
     and (select pg_catalog.jsonb_agg(x.value - 'note' order by x.ordinality)
          from pg_catalog.jsonb_array_elements(v_before -> 'items') with ordinality x)
       = (select pg_catalog.jsonb_agg(x.value - 'note' order by x.ordinality)
          from pg_catalog.jsonb_array_elements(v_order -> 'items') with ordinality x)
  then
    return (v_before - 'items' - 'generalNotes') || pg_catalog.jsonb_build_object(
      'items', v_order -> 'items', 'generalNotes', coalesce(v_order -> 'generalNotes', 'null'::jsonb)
    );
  end if;

  if v_mode = 'note' then$replacement$);
  if definition = original then raise exception 'Canonicalization patch made no changes'; end if;
  execute definition;

  select pg_catalog.pg_get_functiondef(
    'public.cc_create_customer_channel_order_v1(uuid,text,text,text,uuid,uuid,jsonb,text,text,timestamptz,text,text)'::regprocedure
  ) into definition;
  if pg_catalog.strpos(definition, 'v_zone_id := pg_catalog.btrim(coalesce(v_route ->> ''routeId'', ''''));') = 0 then
    raise exception 'Expected customer route identity not found';
  end if;
  definition := pg_catalog.replace(definition,
    'v_zone_id := pg_catalog.btrim(coalesce(v_route ->> ''routeId'', ''''));',
    $replacement$v_zone_id := pg_catalog.btrim(coalesce(v_route ->> 'routeId', ''));
    -- New independent channel areas may not have a core route. Preserve their
    -- trusted channel ID instead of introducing a new creation rejection.
    v_zone_id := coalesce((
      select coalesce(nullif(r.legacy_id, ''), r.id::text)
      from public.cc_channel_delivery_areas ca
      join public.cc_area_routes_core r on r.id = ca.source_route_id
      where ca.channel_code = v_channel_code and ca.id::text = v_zone_id and r.active
    ), v_zone_id);$replacement$);
  execute definition;
end
$migration$;
commit;
