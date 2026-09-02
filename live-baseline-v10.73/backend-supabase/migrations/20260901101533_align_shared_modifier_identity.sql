begin;

-- Keep the per-item validation catalog aligned with the shared modifier
-- catalog consumed by the web application.  The previous materializer wrote
-- only [English name, price] into the legacy projection, which discarded the
-- stable option code and Arabic label.  Arabic orders therefore could not be
-- matched by either id or name.
create or replace function private.cc_sync_modifiers(
  p_value jsonb,
  p_at timestamptz
) returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  e record;
  item uuid;
  g jsonb;
  go integer;
  gid uuid;
  o jsonb;
  oo integer;
  typ text;
  req boolean;
  pd numeric;
  minv integer;
  maxv integer;
  v_groups jsonb := coalesce(p_value -> '__modifier_groups', '[]'::jsonb);
  v_assignments jsonb := coalesce(p_value -> '__modifier_assignments', '{}'::jsonb);
  v_group_code text;
begin
  if pg_catalog.jsonb_typeof(p_value) <> 'object' then return; end if;

  -- Version 3 shared catalog: preserve stable group/option codes and both
  -- localized names inside legacy_payload while maintaining existing UUIDs.
  if pg_catalog.jsonb_typeof(v_groups) = 'array'
     and pg_catalog.jsonb_typeof(v_assignments) = 'object'
     and pg_catalog.jsonb_array_length(v_groups) > 0 then
    for e in select key, value from pg_catalog.jsonb_each(v_assignments) loop
      item := null;
      select id into item
      from public.cc_menu_items_core
      where sku = e.key
      limit 1;
      if item is null then continue; end if;

      update public.cc_menu_modifier_groups_core
      set is_active = false, updated_at = p_at
      where item_id = item;

      go := 0;
      for v_group_code in
        select value #>> '{}'
        from pg_catalog.jsonb_array_elements(
          case when pg_catalog.jsonb_typeof(e.value) = 'array' then e.value else '[]'::jsonb end
        )
      loop
        g := null;
        select value into g
        from pg_catalog.jsonb_array_elements(v_groups)
        where value ->> 'id' = v_group_code
        limit 1;
        if g is null or coalesce((g ->> 'active')::boolean, true) = false then continue; end if;

        go := go + 1;
        typ := case when pg_catalog.lower(coalesce(g ->> 'type', 'multi')) = 'single' then 'single' else 'multi' end;
        begin req := coalesce((g ->> 'required')::boolean, false); exception when others then req := false; end;
        begin minv := greatest(0, coalesce(nullif(g ->> 'minSelect', '')::integer, case when req then 1 else 0 end)); exception when others then minv := case when req then 1 else 0 end; end;
        begin maxv := greatest(1, coalesce(nullif(g ->> 'maxSelect', '')::integer, case when typ = 'single' then 1 else 99 end)); exception when others then maxv := case when typ = 'single' then 1 else 99 end; end;
        if typ = 'single' then minv := least(minv, 1); maxv := 1; end if;

        insert into public.cc_menu_modifier_groups_core(
          item_id, sort_order, name_en, name_ar, selection_type, required,
          min_select, max_select, is_active, updated_at, legacy_payload
        ) values (
          item, go,
          coalesce(nullif(pg_catalog.btrim(g ->> 'nameEn'), ''), nullif(pg_catalog.btrim(g ->> 'name'), ''), 'Options'),
          nullif(pg_catalog.btrim(g ->> 'nameAr'), ''), typ, req, minv, maxv,
          true, p_at, g
        )
        on conflict(item_id, sort_order) do update set
          name_en = excluded.name_en,
          name_ar = excluded.name_ar,
          selection_type = excluded.selection_type,
          required = excluded.required,
          min_select = excluded.min_select,
          max_select = excluded.max_select,
          is_active = true,
          updated_at = excluded.updated_at,
          legacy_payload = excluded.legacy_payload;

        select id into gid
        from public.cc_menu_modifier_groups_core
        where item_id = item and sort_order = go;

        update public.cc_menu_modifier_options_core
        set is_active = false, updated_at = p_at
        where group_id = gid;

        oo := 0;
        for o in
          select value
          from pg_catalog.jsonb_array_elements(
            case when pg_catalog.jsonb_typeof(g -> 'options') = 'array' then g -> 'options' else '[]'::jsonb end
          )
          where coalesce((value ->> 'active')::boolean, true)
        loop
          oo := oo + 1;
          begin pd := greatest(0, coalesce(nullif(o ->> 'price', '')::numeric, 0)); exception when others then pd := 0; end;
          insert into public.cc_menu_modifier_options_core(
            group_id, sort_order, name_en, name_ar, price_delta,
            is_active, updated_at, legacy_payload
          ) values (
            gid, oo,
            coalesce(nullif(pg_catalog.btrim(o ->> 'nameEn'), ''), nullif(pg_catalog.btrim(o ->> 'name'), ''), 'Option'),
            nullif(pg_catalog.btrim(o ->> 'nameAr'), ''), pd,
            true, p_at, o
          )
          on conflict(group_id, sort_order) do update set
            name_en = excluded.name_en,
            name_ar = excluded.name_ar,
            price_delta = excluded.price_delta,
            is_active = true,
            updated_at = excluded.updated_at,
            legacy_payload = excluded.legacy_payload;
        end loop;
      end loop;
    end loop;
    return;
  end if;

  -- Compatibility path for installations that still have only the old
  -- per-item array format.
  for e in select key, value from pg_catalog.jsonb_each(p_value) loop
    item := null;
    select id into item from public.cc_menu_items_core where sku = e.key;
    if item is null then continue; end if;
    update public.cc_menu_modifier_groups_core set is_active = false, updated_at = p_at where item_id = item;
    go := 0;
    for g in select value from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(e.value) = 'array' then e.value else '[]'::jsonb end) loop
      go := go + 1;
      typ := case when pg_catalog.lower(coalesce(g ->> 'type', 'multi')) = 'single' then 'single' else 'multi' end;
      begin req := coalesce((g ->> 'required')::boolean, false); exception when others then req := false; end;
      begin minv := greatest(0, coalesce(nullif(g ->> 'minSelect', '')::integer, case when req then 1 else 0 end)); exception when others then minv := case when req then 1 else 0 end; end;
      begin maxv := greatest(1, coalesce(nullif(g ->> 'maxSelect', '')::integer, case when typ = 'single' then 1 else 99 end)); exception when others then maxv := case when typ = 'single' then 1 else 99 end; end;
      if typ = 'single' then minv := least(minv, 1); maxv := 1; end if;
      insert into public.cc_menu_modifier_groups_core(item_id, sort_order, name_en, name_ar, selection_type, required, min_select, max_select, is_active, updated_at, legacy_payload)
      values(item, go, coalesce(g ->> 'name', 'Options'), nullif(g ->> 'nameAr', ''), typ, req, minv, maxv, true, p_at, g)
      on conflict(item_id, sort_order) do update set name_en = excluded.name_en, name_ar = excluded.name_ar, selection_type = excluded.selection_type, required = excluded.required, min_select = excluded.min_select, max_select = excluded.max_select, is_active = true, updated_at = excluded.updated_at, legacy_payload = excluded.legacy_payload;
      select id into gid from public.cc_menu_modifier_groups_core where item_id = item and sort_order = go;
      update public.cc_menu_modifier_options_core set is_active = false, updated_at = p_at where group_id = gid;
      oo := 0;
      for o in select value from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(g -> 'options') = 'array' then g -> 'options' else '[]'::jsonb end) loop
        oo := oo + 1;
        begin pd := coalesce(nullif(o ->> 1, '')::numeric, 0); exception when others then pd := 0; end;
        insert into public.cc_menu_modifier_options_core(group_id, sort_order, name_en, price_delta, is_active, updated_at, legacy_payload)
        values(gid, oo, coalesce(o ->> 0, 'Option'), pd, true, p_at, o)
        on conflict(group_id, sort_order) do update set name_en = excluded.name_en, price_delta = excluded.price_delta, is_active = true, updated_at = excluded.updated_at, legacy_payload = excluded.legacy_payload;
      end loop;
    end loop;
  end loop;
end
$function$;

revoke all on function private.cc_sync_modifiers(jsonb,timestamptz)
  from public, anon, authenticated;

-- The web client submits the stable shared option code.  Teach the existing
-- canonicalizer to resolve that code in addition to its UUID/name fallbacks.
-- Using a guarded replacement keeps this patch focused and fails closed if a
-- different validator version is encountered.
do $migration$
declare
  v_definition text;
  v_old text := $old$         and (
           o.id::text = v_option_input
           or pg_catalog.lower(o.name_en) = pg_catalog.lower(v_mod_name)
           or pg_catalog.lower(coalesce(o.name_ar, '')) = pg_catalog.lower(v_mod_name)
         )$old$;
  v_new text := $new$         and (
           o.id::text = v_option_input
           or coalesce(o.legacy_payload ->> 'id', '') = v_option_input
           or pg_catalog.lower(o.name_en) = pg_catalog.lower(v_mod_name)
           or pg_catalog.lower(coalesce(o.name_ar, '')) = pg_catalog.lower(v_mod_name)
         )$new$;
  v_error_old text := $old_error$if v_option_id is null then raise exception 'unknown modifier % for SKU %', v_mod_name, v_sku; end if;$old_error$;
  v_error_new text := $new_error$if v_option_id is null then raise exception 'unknown modifier % for SKU %', coalesce(nullif(v_option_input, ''), nullif(v_mod_name, ''), '(blank)'), v_sku; end if;$new_error$;
begin
  select pg_catalog.pg_get_functiondef(
    'public.cc_canonicalize_order_snapshot_v1(jsonb,jsonb,text)'::pg_catalog.regprocedure
  ) into v_definition;
  if v_definition is null then raise exception 'order canonicalizer is missing'; end if;

  if pg_catalog.strpos(v_definition, 'coalesce(o.legacy_payload ->> ''id'', '''') = v_option_input') = 0 then
    if pg_catalog.strpos(v_definition, v_old) = 0 then
      raise exception 'order canonicalizer modifier resolver has an unexpected definition';
    end if;
    v_definition := pg_catalog.replace(v_definition, v_old, v_new);
  end if;
  if pg_catalog.strpos(v_definition, v_error_old) > 0 then
    v_definition := pg_catalog.replace(v_definition, v_error_old, v_error_new);
  end if;
  execute v_definition;
end
$migration$;

revoke all on function public.cc_canonicalize_order_snapshot_v1(jsonb,jsonb,text)
  from public, anon, authenticated;

-- Repair the current catalog immediately without changing order data.
do $backfill$
declare
  v_value jsonb;
  v_at timestamptz;
begin
  select value, updated_at into v_value, v_at
  from public.cc_live_state
  where key = 'cc74_item_mods';
  if v_value is not null then
    perform private.cc_sync_modifiers(v_value, coalesce(v_at, pg_catalog.now()));
  end if;
end
$backfill$;

commit;
