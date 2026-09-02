begin;

-- Repeat configuration belongs to the shared catalog. Per-item projections keep
-- an immutable copy in legacy_payload so historic orders remain self-contained.
alter table public.cc_modifier_options_shared
  add column if not exists is_repeatable boolean not null default false,
  add column if not exists max_quantity integer not null default 1;

do $constraint$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.cc_modifier_options_shared'::pg_catalog.regclass
      and conname = 'cc_modifier_options_shared_max_quantity_check'
  ) then
    alter table public.cc_modifier_options_shared
      add constraint cc_modifier_options_shared_max_quantity_check
      check (max_quantity between 1 and 99);
  end if;
end
$constraint$;

create or replace function private.cc_materialize_shared_modifiers(
  p_at timestamptz default pg_catalog.now(),
  p_actor_user_id uuid default null,
  p_actor_label text default null,
  p_actor_role text default 'Admin'
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_groups jsonb := '[]'::jsonb;
  v_assignments jsonb := '{}'::jsonb;
  v_root jsonb := '{}'::jsonb;
  v_item record;
  v_item_groups jsonb;
begin
  select coalesce(pg_catalog.jsonb_agg(
    pg_catalog.jsonb_build_object(
      'id', g.code,
      'sort', g.sort_order,
      'type', g.selection_type,
      'active', g.is_active,
      'nameEn', g.name_en,
      'nameAr', coalesce(g.name_ar,''),
      'required', g.required,
      'minSelect', g.min_select,
      'maxSelect', g.max_select,
      'options', coalesce((
        select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'id', o.code,
          'sort', o.sort_order,
          'price', o.price_delta,
          'active', o.is_active,
          'nameEn', o.name_en,
          'nameAr', coalesce(o.name_ar,''),
          'repeatable', o.is_repeatable,
          'maxQuantity', case when o.is_repeatable then o.max_quantity else 1 end
        ) order by o.sort_order, o.name_en)
        from public.cc_modifier_options_shared o
        where o.group_id = g.id
      ), '[]'::jsonb)
    ) order by g.sort_order, g.name_en
  ), '[]'::jsonb)
  into v_groups
  from public.cc_modifier_groups_shared g;

  select coalesce(pg_catalog.jsonb_object_agg(i.sku, coalesce(x.ids,'[]'::jsonb)), '{}'::jsonb)
  into v_assignments
  from public.cc_menu_items_core i
  left join lateral (
    select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(g.code) order by l.sort_order, g.sort_order, g.name_en) as ids
    from public.cc_menu_item_modifier_groups_shared l
    join public.cc_modifier_groups_shared g on g.id = l.group_id
    where l.item_id = i.id and l.is_active
  ) x on true
  where i.legacy_present;

  v_root := pg_catalog.jsonb_build_object(
    '__modifier_groups_version', 3,
    '__modifier_backend', 'normalized_shared_v1',
    '__modifier_groups', v_groups,
    '__modifier_assignments', v_assignments
  );

  for v_item in select id, sku from public.cc_menu_items_core where legacy_present loop
    select coalesce(pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', g.code,
        'name', g.name_en,
        'nameAr', coalesce(g.name_ar,''),
        'type', g.selection_type,
        'required', g.required,
        'minSelect', g.min_select,
        'maxSelect', g.max_select,
        'options', coalesce((
          -- Keep the historical per-SKU projection byte-shape compatible for
          -- older clients. New repeat metadata lives in __modifier_groups.
          select pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_array(o.name_en, o.price_delta)
            order by o.sort_order, o.name_en
          )
          from public.cc_modifier_options_shared o
          where o.group_id = g.id and o.is_active
        ), '[]'::jsonb)
      ) order by l.sort_order, g.sort_order, g.name_en
    ), '[]'::jsonb)
    into v_item_groups
    from public.cc_menu_item_modifier_groups_shared l
    join public.cc_modifier_groups_shared g on g.id = l.group_id
    where l.item_id = v_item.id and l.is_active and g.is_active;
    v_root := pg_catalog.jsonb_set(v_root, array[v_item.sku], coalesce(v_item_groups,'[]'::jsonb), true);
  end loop;

  insert into public.cc_live_state(key,value,updated_at,updated_by_user_id,updated_by_label,updated_by_role)
  values('cc74_item_mods',v_root,p_at,p_actor_user_id,p_actor_label,p_actor_role)
  on conflict(key) do update set
    value=excluded.value,
    updated_at=excluded.updated_at,
    updated_by_user_id=excluded.updated_by_user_id,
    updated_by_label=excluded.updated_by_label,
    updated_by_role=excluded.updated_by_role;

  return v_root;
end
$function$;

revoke all on function private.cc_materialize_shared_modifiers(timestamptz,uuid,text,text)
  from public, anon, authenticated;
grant execute on function private.cc_materialize_shared_modifiers(timestamptz,uuid,text,text)
  to service_role;

create or replace function public.cc_shared_modifier_catalog_snapshot()
returns jsonb
language sql
security definer
set search_path = ''
as $function$
with group_rows as (
  select g.id,g.code,g.name_en,g.name_ar,g.selection_type,g.required,g.min_select,g.max_select,g.is_active,g.sort_order,
    coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'id',o.code,'nameEn',o.name_en,'nameAr',coalesce(o.name_ar,''),'price',o.price_delta,
      'repeatable',o.is_repeatable,'maxQuantity',case when o.is_repeatable then o.max_quantity else 1 end,
      'active',o.is_active,'sort',o.sort_order
    ) order by o.sort_order,o.name_en) from public.cc_modifier_options_shared o where o.group_id=g.id),'[]'::jsonb) as options
  from public.cc_modifier_groups_shared g
), assignments as (
  select coalesce(pg_catalog.jsonb_object_agg(i.sku,coalesce(x.ids,'[]'::jsonb)),'{}'::jsonb) as obj
  from public.cc_menu_items_core i
  left join lateral (
    select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(g.code) order by l.sort_order,g.sort_order,g.name_en) ids
    from public.cc_menu_item_modifier_groups_shared l
    join public.cc_modifier_groups_shared g on g.id=l.group_id
    where l.item_id=i.id and l.is_active
  ) x on true
  where i.legacy_present
)
select pg_catalog.jsonb_build_object(
  'version',2,
  'groups',coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'id',code,'nameEn',name_en,'nameAr',coalesce(name_ar,''),'type',selection_type,'required',required,
    'minSelect',min_select,'maxSelect',max_select,'active',is_active,'sort',sort_order,'options',options
  ) order by sort_order,name_en) from group_rows),'[]'::jsonb),
  'assignments',(select obj from assignments),
  'updatedAt',pg_catalog.now()
)
$function$;

revoke all on function public.cc_shared_modifier_catalog_snapshot()
  from public, anon, authenticated;
grant execute on function public.cc_shared_modifier_catalog_snapshot()
  to service_role;

create or replace function public.cc_replace_shared_modifier_catalog(
  p_groups jsonb,
  p_assignments jsonb,
  p_actor_user_id uuid default null,
  p_actor_label text default null,
  p_actor_role text default 'Admin'
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  g jsonb; o jsonb; e record; code_text text; option_code text;
  gid uuid; itemid uuid; groupid uuid; idx integer; oidx integer; nowv timestamptz:=pg_catalog.now();
  typ text; req boolean; minv integer; maxv integer; pricev numeric; repeatv boolean; optionmax integer;
begin
  if pg_catalog.jsonb_typeof(coalesce(p_groups,'[]'::jsonb)) <> 'array' then raise exception 'groups must be an array'; end if;
  if pg_catalog.jsonb_typeof(coalesce(p_assignments,'{}'::jsonb)) <> 'object' then raise exception 'assignments must be an object'; end if;

  create temporary table if not exists _cc_seen_groups(code text primary key) on commit drop;
  truncate _cc_seen_groups;
  idx:=0;
  for g in select value from pg_catalog.jsonb_array_elements(coalesce(p_groups,'[]'::jsonb)) loop
    idx:=idx+1;
    code_text:=pg_catalog.btrim(coalesce(g->>'id',g->>'code',''));
    if code_text='' then raise exception 'Modifier group code/id is required'; end if;
    if pg_catalog.btrim(coalesce(g->>'nameEn',g->>'name',''))='' then raise exception 'English group name is required for %',code_text; end if;
    typ:=case when pg_catalog.lower(coalesce(g->>'type','multi'))='single' then 'single' else 'multi' end;
    begin req:=coalesce((g->>'required')::boolean,false); exception when others then req:=false; end;
    begin minv:=greatest(0,coalesce(nullif(g->>'minSelect','')::integer,case when req then 1 else 0 end)); exception when others then minv:=case when req then 1 else 0 end; end;
    begin maxv:=greatest(1,coalesce(nullif(g->>'maxSelect','')::integer,case when typ='single' then 1 else 99 end)); exception when others then maxv:=case when typ='single' then 1 else 99 end; end;
    if typ='single' then maxv:=1; minv:=least(minv,1); end if;
    if minv>maxv then raise exception 'Minimum selections cannot exceed maximum for %',code_text; end if;

    insert into public.cc_modifier_groups_shared(code,name_en,name_ar,selection_type,required,min_select,max_select,is_active,sort_order,updated_at)
    values(code_text,pg_catalog.btrim(coalesce(g->>'nameEn',g->>'name')),nullif(pg_catalog.btrim(coalesce(g->>'nameAr','')),''),typ,req,minv,maxv,coalesce((g->>'active')::boolean,true),coalesce(nullif(g->>'sort','')::integer,idx-1),nowv)
    on conflict(code) do update set name_en=excluded.name_en,name_ar=excluded.name_ar,selection_type=excluded.selection_type,required=excluded.required,min_select=excluded.min_select,max_select=excluded.max_select,is_active=excluded.is_active,sort_order=excluded.sort_order,updated_at=nowv
    returning id into gid;
    insert into _cc_seen_groups(code) values(code_text) on conflict do nothing;

    create temporary table if not exists _cc_seen_options(code text primary key) on commit drop;
    truncate _cc_seen_options;
    oidx:=0;
    for o in select value from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(g->'options')='array' then g->'options' else '[]'::jsonb end) loop
      oidx:=oidx+1;
      option_code:=pg_catalog.btrim(coalesce(o->>'id',o->>'code',''));
      if option_code='' then option_code:=code_text||'_OPT_'||oidx::text; end if;
      if pg_catalog.btrim(coalesce(o->>'nameEn',o->>'name',''))='' then raise exception 'English option name is required for group %',code_text; end if;
      begin pricev:=greatest(0,coalesce(nullif(o->>'price','')::numeric,0)); exception when others then pricev:=0; end;
      begin repeatv:=typ='multi' and coalesce((o->>'repeatable')::boolean,false); exception when others then repeatv:=false; end;
      begin optionmax:=case when repeatv then greatest(2,least(99,coalesce(nullif(o->>'maxQuantity','')::integer,2))) else 1 end; exception when others then optionmax:=case when repeatv then 2 else 1 end; end;
      insert into public.cc_modifier_options_shared(group_id,code,name_en,name_ar,price_delta,is_repeatable,max_quantity,is_active,sort_order,updated_at)
      values(gid,option_code,pg_catalog.btrim(coalesce(o->>'nameEn',o->>'name')),nullif(pg_catalog.btrim(coalesce(o->>'nameAr','')),''),pricev,repeatv,optionmax,coalesce((o->>'active')::boolean,true),coalesce(nullif(o->>'sort','')::integer,oidx-1),nowv)
      on conflict(group_id,code) do update set name_en=excluded.name_en,name_ar=excluded.name_ar,price_delta=excluded.price_delta,is_repeatable=excluded.is_repeatable,max_quantity=excluded.max_quantity,is_active=excluded.is_active,sort_order=excluded.sort_order,updated_at=nowv;
      insert into _cc_seen_options(code) values(option_code) on conflict do nothing;
    end loop;
    delete from public.cc_modifier_options_shared x where x.group_id=gid and not exists(select 1 from _cc_seen_options s where s.code=x.code);
  end loop;

  delete from public.cc_modifier_groups_shared x where not exists(select 1 from _cc_seen_groups s where s.code=x.code);
  delete from public.cc_menu_item_modifier_groups_shared where true;

  for e in select key,value from pg_catalog.jsonb_each(coalesce(p_assignments,'{}'::jsonb)) loop
    select id into itemid from public.cc_menu_items_core where sku=e.key and legacy_present limit 1;
    if itemid is null then raise exception 'Unknown menu SKU in modifier assignments: %',e.key; end if;
    if pg_catalog.jsonb_typeof(e.value)<>'array' then raise exception 'Assignments for % must be an array',e.key; end if;
    idx:=0;
    for code_text in select value #>> '{}' from pg_catalog.jsonb_array_elements(e.value) loop
      idx:=idx+1;
      select id into groupid from public.cc_modifier_groups_shared where code=code_text;
      if groupid is null then raise exception 'Unknown modifier group code in assignments: %',code_text; end if;
      insert into public.cc_menu_item_modifier_groups_shared(item_id,group_id,sort_order,is_active,updated_at)
      values(itemid,groupid,idx-1,true,nowv)
      on conflict(item_id,group_id) do update set sort_order=excluded.sort_order,is_active=true,updated_at=nowv;
    end loop;
  end loop;

  perform private.cc_materialize_shared_modifiers(nowv,p_actor_user_id,p_actor_label,p_actor_role);
  return public.cc_shared_modifier_catalog_snapshot();
end
$function$;

revoke all on function public.cc_replace_shared_modifier_catalog(jsonb,jsonb,uuid,text,text)
  from public, anon, authenticated;
grant execute on function public.cc_replace_shared_modifier_catalog(jsonb,jsonb,uuid,text,text)
  to service_role;

-- Extend the authoritative order canonicalizer without duplicating its full
-- state-machine body. Every replacement is guarded so an unexpected deployed
-- definition aborts the migration rather than silently weakening validation.
do $canonicalizer$
declare
  v_definition text;
  v_old text;
  v_new text;
begin
  select pg_catalog.pg_get_functiondef(
    'public.cc_canonicalize_order_snapshot_v1(jsonb,jsonb,text)'::pg_catalog.regprocedure
  ) into v_definition;
  if v_definition is null then raise exception 'order canonicalizer is missing'; end if;

  if pg_catalog.strpos(v_definition, 'v_mod_quantity integer;') = 0 then
    v_old := E'  v_mod_name text;\n  v_option_input text;';
    v_new := E'  v_mod_name text;\n  v_mod_quantity integer;\n  v_option_repeatable boolean;\n  v_option_max_quantity integer;\n  v_option_input text;';
    if pg_catalog.strpos(v_definition,v_old)=0 then raise exception 'canonicalizer modifier declarations changed unexpectedly'; end if;
    v_definition:=pg_catalog.replace(v_definition,v_old,v_new);
  end if;

  if pg_catalog.strpos(v_definition, 'invalid modifier quantity') = 0 then
    v_old := E'      v_option_input := pg_catalog.btrim(coalesce(v_mod ->> \'optionId\', \'\'));\n      v_mod_name := pg_catalog.btrim(coalesce(v_mod ->> \'name\', \'\'));';
    v_new := E'      v_option_input := pg_catalog.btrim(coalesce(v_mod ->> \'optionId\', \'\'));\n      v_mod_name := pg_catalog.btrim(coalesce(v_mod ->> \'name\', \'\'));\n      if coalesce(v_mod ->> \'quantity\', v_mod ->> \'qty\', \'1\') !~ \'^[0-9]+$\' then\n        raise exception \'invalid modifier quantity for %\', coalesce(nullif(v_mod_name, \'\'), nullif(v_option_input, \'\'), v_sku);\n      end if;\n      v_mod_quantity := coalesce(v_mod ->> \'quantity\', v_mod ->> \'qty\', \'1\')::integer;\n      if v_mod_quantity < 1 or v_mod_quantity > 99 then\n        raise exception \'invalid modifier quantity for %\', coalesce(nullif(v_mod_name, \'\'), nullif(v_option_input, \'\'), v_sku);\n      end if;';
    if pg_catalog.strpos(v_definition,v_old)=0 then raise exception 'canonicalizer modifier parser changed unexpectedly'; end if;
    v_definition:=pg_catalog.replace(v_definition,v_old,v_new);
  end if;

  if pg_catalog.strpos(v_definition, 'v_option_repeatable') = 0 then
    raise exception 'canonicalizer repeatable declarations were not installed';
  end if;

  v_old := E'      select o.id, o.group_id, o.price_delta,\n             coalesce(nullif(o.name_ar, \'\'), o.name_en)\n        into v_option_id, v_group_id, v_delta, v_mod_name';
  v_new := E'      select o.id, o.group_id, o.price_delta,\n             coalesce(nullif(o.name_ar, \'\'), o.name_en),\n             case when pg_catalog.lower(coalesce(o.legacy_payload ->> \'repeatable\', \'false\')) = \'true\' then true else false end,\n             case when coalesce(o.legacy_payload ->> \'maxQuantity\', \'\') ~ \'^[0-9]+$\' then greatest(1, least(99, (o.legacy_payload ->> \'maxQuantity\')::integer)) else 1 end\n        into v_option_id, v_group_id, v_delta, v_mod_name, v_option_repeatable, v_option_max_quantity';
  if pg_catalog.strpos(v_definition,'into v_option_id, v_group_id, v_delta, v_mod_name, v_option_repeatable')=0 then
    if pg_catalog.strpos(v_definition,v_old)=0 then raise exception 'canonicalizer modifier lookup changed unexpectedly'; end if;
    v_definition:=pg_catalog.replace(v_definition,v_old,v_new);
  end if;

  v_old := E'      if v_option_id is null then raise exception \'unknown modifier % for SKU %\', coalesce(nullif(v_option_input, \'\'), nullif(v_mod_name, \'\'), \'(blank)\'), v_sku; end if;';
  v_new := v_old || E'\n      if exists (select 1 from pg_catalog.jsonb_array_elements(v_mods) existing where existing ->> \'optionId\' = v_option_id::text) then raise exception \'modifier % was submitted more than once\', v_mod_name; end if;\n      if v_mod_quantity > 1 and not v_option_repeatable then raise exception \'modifier % cannot be repeated\', v_mod_name; end if;\n      if v_mod_quantity > v_option_max_quantity then raise exception \'modifier % exceeds its maximum quantity of %\', v_mod_name, v_option_max_quantity; end if;';
  if pg_catalog.strpos(v_definition,'exceeds its maximum quantity')=0 then
    if pg_catalog.strpos(v_definition,v_old)=0 then raise exception 'canonicalizer unknown-modifier guard changed unexpectedly'; end if;
    v_definition:=pg_catalog.replace(v_definition,v_old,v_new);
  end if;

  v_old := E'      v_unit := v_unit + v_delta;';
  v_new := E'      v_unit := v_unit + (v_delta * v_mod_quantity);';
  if pg_catalog.strpos(v_definition,v_new)=0 then
    if pg_catalog.strpos(v_definition,v_old)=0 then raise exception 'canonicalizer modifier pricing changed unexpectedly'; end if;
    v_definition:=pg_catalog.replace(v_definition,v_old,v_new);
  end if;

  v_old := E'          \'name\', v_mod_name,\n          \'price\', v_delta';
  v_new := E'          \'name\', v_mod_name,\n          \'price\', v_delta,\n          \'quantity\', v_mod_quantity';
  if pg_catalog.strpos(v_definition,E'''quantity'', v_mod_quantity')=0 then
    if pg_catalog.strpos(v_definition,v_old)=0 then raise exception 'canonicalizer modifier snapshot changed unexpectedly'; end if;
    v_definition:=pg_catalog.replace(v_definition,v_old,v_new);
  end if;

  v_old := E'      select count(*) into v_selected_count\n      from pg_catalog.jsonb_array_elements(v_mods) sm';
  v_new := E'      select coalesce(sum(greatest(1, coalesce(nullif(sm ->> \'quantity\', \'\')::integer, 1))), 0)::integer into v_selected_count\n      from pg_catalog.jsonb_array_elements(v_mods) sm';
  if pg_catalog.strpos(v_definition,'sum(greatest(1, coalesce(nullif(sm ->> ''quantity''')=0 then
    if pg_catalog.strpos(v_definition,v_old)=0 then raise exception 'canonicalizer group-count validation changed unexpectedly'; end if;
    v_definition:=pg_catalog.replace(v_definition,v_old,v_new);
  end if;

  execute v_definition;
end
$canonicalizer$;

revoke all on function public.cc_canonicalize_order_snapshot_v1(jsonb,jsonb,text)
  from public, anon, authenticated;

-- Existing catalog values remain binary. Re-materialization adds explicit
-- defaults and refreshes the per-item validation projections atomically.
do $refresh$
begin
  perform private.cc_materialize_shared_modifiers(pg_catalog.now(),null,'Repeatable modifier migration','Admin');
end
$refresh$;

commit;
