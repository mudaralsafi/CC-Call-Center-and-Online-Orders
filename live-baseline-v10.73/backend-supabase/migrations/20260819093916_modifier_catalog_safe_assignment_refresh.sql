-- Exported from the LIVE Supabase migration history.
-- Version: 20260819093916
-- Name: modifier_catalog_safe_assignment_refresh

create or replace function public.cc_replace_shared_modifier_catalog(p_groups jsonb,p_assignments jsonb,p_actor_user_id uuid default null,p_actor_label text default null,p_actor_role text default 'Admin')
returns jsonb language plpgsql security definer set search_path to 'public','private','pg_catalog' as $function$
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
  delete from public.cc_menu_item_modifier_groups_shared where true;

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
end
$function$;
revoke execute on function public.cc_replace_shared_modifier_catalog(jsonb,jsonb,uuid,text,text) from public, anon, authenticated;
grant execute on function public.cc_replace_shared_modifier_catalog(jsonb,jsonb,uuid,text,text) to service_role;

