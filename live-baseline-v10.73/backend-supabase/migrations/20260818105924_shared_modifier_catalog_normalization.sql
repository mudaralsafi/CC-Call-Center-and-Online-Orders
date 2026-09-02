-- Exported from the LIVE Supabase migration history.
-- Version: 20260818105924
-- Name: shared_modifier_catalog_normalization

create table if not exists public.cc_modifier_groups_shared (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_en text not null,
  name_ar text,
  selection_type text not null default 'multi' check (selection_type in ('single','multi')),
  required boolean not null default false,
  min_select integer not null default 0 check (min_select >= 0),
  max_select integer not null default 99 check (max_select >= 1),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cc_modifier_options_shared (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.cc_modifier_groups_shared(id) on delete cascade,
  code text not null,
  name_en text not null,
  name_ar text,
  price_delta numeric not null default 0 check (price_delta >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(group_id, code)
);

create table if not exists public.cc_menu_item_modifier_groups_shared (
  item_id uuid not null references public.cc_menu_items_core(id) on delete cascade,
  group_id uuid not null references public.cc_modifier_groups_shared(id) on delete cascade,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key(item_id, group_id)
);

create index if not exists idx_cc_modifier_options_shared_group on public.cc_modifier_options_shared(group_id, sort_order);
create index if not exists idx_cc_menu_item_modifier_groups_shared_group on public.cc_menu_item_modifier_groups_shared(group_id, item_id);
create index if not exists idx_cc_menu_item_modifier_groups_shared_item on public.cc_menu_item_modifier_groups_shared(item_id, sort_order);

revoke all on public.cc_modifier_groups_shared from anon, authenticated;
revoke all on public.cc_modifier_options_shared from anon, authenticated;
revoke all on public.cc_menu_item_modifier_groups_shared from anon, authenticated;

create or replace function private.cc_materialize_shared_modifiers(
  p_at timestamptz default now(),
  p_actor_user_id uuid default null,
  p_actor_label text default null,
  p_actor_role text default 'Admin'
) returns jsonb
language plpgsql
security definer
set search_path to 'public','private','pg_catalog'
as $$
declare
  v_groups jsonb := '[]'::jsonb;
  v_assignments jsonb := '{}'::jsonb;
  v_root jsonb := '{}'::jsonb;
  v_item record;
  v_item_groups jsonb;
begin
  select coalesce(jsonb_agg(
    jsonb_build_object(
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
        select jsonb_agg(jsonb_build_object(
          'id', o.code,
          'sort', o.sort_order,
          'price', o.price_delta,
          'active', o.is_active,
          'nameEn', o.name_en,
          'nameAr', coalesce(o.name_ar,'')
        ) order by o.sort_order, o.name_en)
        from public.cc_modifier_options_shared o
        where o.group_id=g.id
      ), '[]'::jsonb)
    ) order by g.sort_order, g.name_en
  ), '[]'::jsonb)
  into v_groups
  from public.cc_modifier_groups_shared g;

  select coalesce(jsonb_object_agg(i.sku, coalesce(x.ids,'[]'::jsonb)), '{}'::jsonb)
  into v_assignments
  from public.cc_menu_items_core i
  left join lateral (
    select jsonb_agg(to_jsonb(g.code) order by l.sort_order, g.sort_order, g.name_en) as ids
    from public.cc_menu_item_modifier_groups_shared l
    join public.cc_modifier_groups_shared g on g.id=l.group_id
    where l.item_id=i.id and l.is_active
  ) x on true
  where i.legacy_present;

  v_root := jsonb_build_object(
    '__modifier_groups_version', 3,
    '__modifier_backend', 'normalized_shared_v1',
    '__modifier_groups', v_groups,
    '__modifier_assignments', v_assignments
  );

  for v_item in select id,sku from public.cc_menu_items_core where legacy_present loop
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', g.code,
        'name', g.name_en,
        'nameAr', coalesce(g.name_ar,''),
        'type', g.selection_type,
        'required', g.required,
        'minSelect', g.min_select,
        'maxSelect', g.max_select,
        'options', coalesce((
          select jsonb_agg(jsonb_build_array(o.name_en, o.price_delta) order by o.sort_order, o.name_en)
          from public.cc_modifier_options_shared o
          where o.group_id=g.id and o.is_active
        ), '[]'::jsonb)
      ) order by l.sort_order, g.sort_order, g.name_en
    ), '[]'::jsonb)
    into v_item_groups
    from public.cc_menu_item_modifier_groups_shared l
    join public.cc_modifier_groups_shared g on g.id=l.group_id
    where l.item_id=v_item.id and l.is_active and g.is_active;
    v_root := jsonb_set(v_root, array[v_item.sku], coalesce(v_item_groups,'[]'::jsonb), true);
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
end $$;

create or replace function public.cc_shared_modifier_catalog_snapshot()
returns jsonb
language sql
security definer
set search_path to 'public','private','pg_catalog'
as $$
with group_rows as (
  select g.id,g.code,g.name_en,g.name_ar,g.selection_type,g.required,g.min_select,g.max_select,g.is_active,g.sort_order,
    coalesce((select jsonb_agg(jsonb_build_object(
      'id',o.code,'nameEn',o.name_en,'nameAr',coalesce(o.name_ar,''),'price',o.price_delta,
      'active',o.is_active,'sort',o.sort_order
    ) order by o.sort_order,o.name_en) from public.cc_modifier_options_shared o where o.group_id=g.id),'[]'::jsonb) as options
  from public.cc_modifier_groups_shared g
), assignments as (
  select coalesce(jsonb_object_agg(i.sku,coalesce(x.ids,'[]'::jsonb)),'{}'::jsonb) as obj
  from public.cc_menu_items_core i
  left join lateral (
    select jsonb_agg(to_jsonb(g.code) order by l.sort_order,g.sort_order,g.name_en) ids
    from public.cc_menu_item_modifier_groups_shared l
    join public.cc_modifier_groups_shared g on g.id=l.group_id
    where l.item_id=i.id and l.is_active
  ) x on true
  where i.legacy_present
)
select jsonb_build_object(
  'version',1,
  'groups',coalesce((select jsonb_agg(jsonb_build_object(
    'id',code,'nameEn',name_en,'nameAr',coalesce(name_ar,''),'type',selection_type,'required',required,
    'minSelect',min_select,'maxSelect',max_select,'active',is_active,'sort',sort_order,'options',options
  ) order by sort_order,name_en) from group_rows),'[]'::jsonb),
  'assignments',(select obj from assignments),
  'updatedAt',now()
)
$$;

create or replace function public.cc_replace_shared_modifier_catalog(
  p_groups jsonb,
  p_assignments jsonb,
  p_actor_user_id uuid default null,
  p_actor_label text default null,
  p_actor_role text default 'Admin'
) returns jsonb
language plpgsql
security definer
set search_path to 'public','private','pg_catalog'
as $$
declare
  g jsonb; o jsonb; e record; code_text text; option_code text;
  gid uuid; itemid uuid; groupid uuid; idx integer; oidx integer; nowv timestamptz:=now();
  typ text; req boolean; minv integer; maxv integer; pricev numeric;
begin
  if jsonb_typeof(coalesce(p_groups,'[]'::jsonb)) <> 'array' then raise exception 'groups must be an array'; end if;
  if jsonb_typeof(coalesce(p_assignments,'{}'::jsonb)) <> 'object' then raise exception 'assignments must be an object'; end if;

  create temporary table if not exists _cc_seen_groups(code text primary key) on commit drop;
  truncate _cc_seen_groups;
  idx:=0;
  for g in select value from jsonb_array_elements(coalesce(p_groups,'[]'::jsonb)) loop
    idx:=idx+1;
    code_text:=trim(coalesce(g->>'id',g->>'code',''));
    if code_text='' then raise exception 'Modifier group code/id is required'; end if;
    if trim(coalesce(g->>'nameEn',g->>'name',''))='' then raise exception 'English group name is required for %',code_text; end if;
    typ:=case when lower(coalesce(g->>'type','multi'))='single' then 'single' else 'multi' end;
    begin req:=coalesce((g->>'required')::boolean,false); exception when others then req:=false; end;
    begin minv:=greatest(0,coalesce(nullif(g->>'minSelect','')::integer,case when req then 1 else 0 end)); exception when others then minv:=case when req then 1 else 0 end; end;
    begin maxv:=greatest(1,coalesce(nullif(g->>'maxSelect','')::integer,case when typ='single' then 1 else 99 end)); exception when others then maxv:=case when typ='single' then 1 else 99 end; end;
    if typ='single' then maxv:=1; minv:=least(minv,1); end if;
    if minv>maxv then raise exception 'Minimum selections cannot exceed maximum for %',code_text; end if;

    insert into public.cc_modifier_groups_shared(code,name_en,name_ar,selection_type,required,min_select,max_select,is_active,sort_order,updated_at)
    values(code_text,trim(coalesce(g->>'nameEn',g->>'name')),nullif(trim(coalesce(g->>'nameAr','')),''),typ,req,minv,maxv,coalesce((g->>'active')::boolean,true),coalesce(nullif(g->>'sort','')::integer,idx-1),nowv)
    on conflict(code) do update set name_en=excluded.name_en,name_ar=excluded.name_ar,selection_type=excluded.selection_type,required=excluded.required,min_select=excluded.min_select,max_select=excluded.max_select,is_active=excluded.is_active,sort_order=excluded.sort_order,updated_at=nowv
    returning id into gid;
    insert into _cc_seen_groups(code) values(code_text) on conflict do nothing;

    create temporary table if not exists _cc_seen_options(code text primary key) on commit drop;
    truncate _cc_seen_options;
    oidx:=0;
    for o in select value from jsonb_array_elements(case when jsonb_typeof(g->'options')='array' then g->'options' else '[]'::jsonb end) loop
      oidx:=oidx+1;
      option_code:=trim(coalesce(o->>'id',o->>'code',''));
      if option_code='' then option_code:=code_text||'_OPT_'||oidx::text; end if;
      if trim(coalesce(o->>'nameEn',o->>'name',''))='' then raise exception 'English option name is required for group %',code_text; end if;
      begin pricev:=greatest(0,coalesce(nullif(o->>'price','')::numeric,0)); exception when others then pricev:=0; end;
      insert into public.cc_modifier_options_shared(group_id,code,name_en,name_ar,price_delta,is_active,sort_order,updated_at)
      values(gid,option_code,trim(coalesce(o->>'nameEn',o->>'name')),nullif(trim(coalesce(o->>'nameAr','')),''),pricev,coalesce((o->>'active')::boolean,true),coalesce(nullif(o->>'sort','')::integer,oidx-1),nowv)
      on conflict(group_id,code) do update set name_en=excluded.name_en,name_ar=excluded.name_ar,price_delta=excluded.price_delta,is_active=excluded.is_active,sort_order=excluded.sort_order,updated_at=nowv;
      insert into _cc_seen_options(code) values(option_code) on conflict do nothing;
    end loop;
    delete from public.cc_modifier_options_shared x where x.group_id=gid and not exists(select 1 from _cc_seen_options s where s.code=x.code);
  end loop;

  delete from public.cc_modifier_groups_shared x where not exists(select 1 from _cc_seen_groups s where s.code=x.code);
  delete from public.cc_menu_item_modifier_groups_shared;

  for e in select key,value from jsonb_each(coalesce(p_assignments,'{}'::jsonb)) loop
    select id into itemid from public.cc_menu_items_core where sku=e.key and legacy_present limit 1;
    if itemid is null then raise exception 'Unknown menu SKU in modifier assignments: %',e.key; end if;
    if jsonb_typeof(e.value)<>'array' then raise exception 'Assignments for % must be an array',e.key; end if;
    idx:=0;
    for code_text in select value #>> '{}' from jsonb_array_elements(e.value) loop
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
end $$;

revoke all on function public.cc_shared_modifier_catalog_snapshot() from public, anon, authenticated;
revoke all on function public.cc_replace_shared_modifier_catalog(jsonb,jsonb,uuid,text,text) from public, anon, authenticated;
grant execute on function public.cc_shared_modifier_catalog_snapshot() to service_role;
grant execute on function public.cc_replace_shared_modifier_catalog(jsonb,jsonb,uuid,text,text) to service_role;

-- Backfill the new normalized catalog from the v10.33 shared metadata when available.
do $$
declare root jsonb; g jsonb; o jsonb; e record; gid uuid; iid uuid; grpid uuid; idx int; oidx int; gcode text; ocode text;
begin
  if exists(select 1 from public.cc_modifier_groups_shared limit 1) then return; end if;
  select value into root from public.cc_live_state where key='cc74_item_mods';
  if root is null or jsonb_typeof(root->'__modifier_groups')<>'array' then return; end if;
  idx:=0;
  for g in select value from jsonb_array_elements(root->'__modifier_groups') loop
    idx:=idx+1; gcode:=coalesce(nullif(g->>'id',''),'legacy_group_'||idx::text);
    insert into public.cc_modifier_groups_shared(code,name_en,name_ar,selection_type,required,min_select,max_select,is_active,sort_order,updated_at)
    values(gcode,coalesce(nullif(g->>'nameEn',''),nullif(g->>'name',''),'Modifier Group'),nullif(g->>'nameAr',''),case when lower(coalesce(g->>'type','multi'))='single' then 'single' else 'multi' end,coalesce((g->>'required')::boolean,false),greatest(0,coalesce(nullif(g->>'minSelect','')::int,case when coalesce((g->>'required')::boolean,false) then 1 else 0 end)),greatest(1,coalesce(nullif(g->>'maxSelect','')::int,case when lower(coalesce(g->>'type','multi'))='single' then 1 else 99 end)),coalesce((g->>'active')::boolean,true),coalesce(nullif(g->>'sort','')::int,idx-1),now()) returning id into gid;
    oidx:=0;
    for o in select value from jsonb_array_elements(case when jsonb_typeof(g->'options')='array' then g->'options' else '[]'::jsonb end) loop
      oidx:=oidx+1; ocode:=coalesce(nullif(o->>'id',''),gcode||'_OPT_'||oidx::text);
      insert into public.cc_modifier_options_shared(group_id,code,name_en,name_ar,price_delta,is_active,sort_order,updated_at)
      values(gid,ocode,coalesce(nullif(o->>'nameEn',''),nullif(o->>'name',''),'Option'),nullif(o->>'nameAr',''),greatest(0,coalesce(nullif(o->>'price','')::numeric,0)),coalesce((o->>'active')::boolean,true),coalesce(nullif(o->>'sort','')::int,oidx-1),now());
    end loop;
  end loop;
  if jsonb_typeof(root->'__modifier_assignments')='object' then
    for e in select key,value from jsonb_each(root->'__modifier_assignments') loop
      select id into iid from public.cc_menu_items_core where sku=e.key and legacy_present limit 1;
      if iid is null or jsonb_typeof(e.value)<>'array' then continue; end if;
      idx:=0;
      for gcode in select value #>> '{}' from jsonb_array_elements(e.value) loop
        idx:=idx+1;select id into grpid from public.cc_modifier_groups_shared where code=gcode;
        if grpid is not null then insert into public.cc_menu_item_modifier_groups_shared(item_id,group_id,sort_order,is_active) values(iid,grpid,idx-1,true) on conflict do nothing; end if;
      end loop;
    end loop;
  end if;
  perform private.cc_materialize_shared_modifiers(now(),null,'Migration backfill','Admin');
end $$;

