alter table public.cc_modifier_groups_shared
  add column sales_channels text not null default 'both'
  check (sales_channels in ('call', 'website', 'both'));

create table public.cc_website_modifier_assignments (
  channel_code text not null default 'customer_web' check (channel_code = 'customer_web'),
  item_id uuid not null,
  group_id uuid not null references public.cc_modifier_groups_shared(id) on delete cascade,
  mode text not null check (mode in ('include', 'hide')),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  primary key (channel_code, item_id, group_id),
  foreign key (channel_code, item_id)
    references public.cc_channel_menu_items(channel_code, id) on delete cascade
);
create index cc_website_modifier_assignments_group_idx
  on public.cc_website_modifier_assignments(group_id);
alter table public.cc_website_modifier_assignments enable row level security;
revoke all on public.cc_website_modifier_assignments from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.cc_website_modifier_assignments to service_role;

create function private.cc_check_modifier_call_scope()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.cc_modifier_groups_shared g
             where g.id = new.group_id and g.sales_channels = 'website') then
    raise exception 'Website-only modifier groups cannot be assigned to Call Center items.';
  end if;
  return new;
end
$$;
revoke all on function private.cc_check_modifier_call_scope() from public, anon, authenticated;
create trigger cc_check_modifier_call_scope
before insert or update of group_id on public.cc_menu_item_modifier_groups_shared
for each row execute function private.cc_check_modifier_call_scope();

-- The website keeps the same public group and option IDs when choosing
-- between implicit inheritance and an explicit assignment.
create or replace view public.cc_effective_channel_modifier_groups
with (security_invoker = true) as
with effective_assignment as (
  select listing.channel_code, listing.id as item_id, assignment.group_id,
         assignment.sort_order, assignment.is_active
  from public.cc_channel_menu_items listing
  join public.cc_menu_items_core item on item.id = listing.source_item_id and item.legacy_present
  join public.cc_menu_item_modifier_groups_shared assignment on assignment.item_id = item.id
  join public.cc_modifier_groups_shared shared on shared.id = assignment.group_id
  left join public.cc_website_modifier_assignments override
    on override.channel_code = listing.channel_code and override.item_id = listing.id
   and override.group_id = assignment.group_id
  where listing.channel_code <> 'customer_web'
     or (shared.sales_channels <> 'call' and override.mode is null)
  union all
  select override.channel_code, override.item_id, override.group_id, shared.sort_order, true
  from public.cc_website_modifier_assignments override
  join public.cc_modifier_groups_shared shared on shared.id = override.group_id
  where override.mode = 'include' and shared.sales_channels <> 'call'
)
select link.channel_code,
       coalesce(alias.id, md5('cc-online-mod-group/' || link.item_id || '/' || shared.id)::uuid) as id,
       alias.source_group_id, link.item_id, link.sort_order,
       shared.name_en, coalesce(nullif(shared.name_ar, ''), alias.name_ar) as name_ar,
       shared.selection_type, shared.required, shared.min_select, shared.max_select,
       (shared.is_active and link.is_active) as is_active,
       coalesce(alias.created_at, shared.created_at) as created_at, shared.updated_at,
       shared.id as shared_group_id, true as uses_shared_rules
from effective_assignment link
join public.cc_modifier_groups_shared shared on shared.id = link.group_id
left join lateral (
  select candidate.id, candidate.source_group_id, candidate.name_ar, candidate.created_at
  from public.cc_channel_modifier_groups candidate
  where candidate.channel_code = link.channel_code and candidate.item_id = link.item_id
    and candidate.shared_group_id = shared.id
  order by candidate.is_active desc, candidate.id limit 1
) alias on true
union all
select legacy.channel_code, legacy.id, legacy.source_group_id, legacy.item_id, legacy.sort_order,
       legacy.name_en, legacy.name_ar, legacy.selection_type, legacy.required, legacy.min_select, legacy.max_select,
       legacy.is_active, legacy.created_at, legacy.updated_at, legacy.shared_group_id, false
from public.cc_channel_modifier_groups legacy
join public.cc_channel_menu_items listing on listing.channel_code = legacy.channel_code and listing.id = legacy.item_id
left join public.cc_menu_items_core item on item.id = listing.source_item_id and item.legacy_present
left join public.cc_modifier_groups_shared shared on shared.id = legacy.shared_group_id
left join public.cc_website_modifier_assignments override
  on override.channel_code = listing.channel_code and override.item_id = listing.id
 and override.group_id = legacy.shared_group_id
where legacy.shared_group_id is null
   or (item.id is null and (listing.channel_code <> 'customer_web'
       or (shared.sales_channels <> 'call' and override.mode is null)));

-- Include the scope in both catalog representations consumed by web clients.
do $scope_fields$
declare
  definition text;
  before_field text;
begin
  definition := pg_catalog.pg_get_functiondef('public.cc_shared_modifier_catalog_snapshot()'::regprocedure);
  before_field := 'select g.id,g.code,g.name_en';
  if strpos(definition, before_field) = 0 or strpos(definition, '''id'',code,''nameEn'',name_en') = 0 then
    raise exception 'Unexpected shared modifier catalog projection.';
  end if;
  definition := replace(definition, before_field, 'select g.id,g.code,g.sales_channels,g.name_en');
  execute replace(definition, '''id'',code,''nameEn'',name_en', '''id'',code,''salesChannels'',sales_channels,''nameEn'',name_en');

  definition := pg_catalog.pg_get_functiondef('private.cc_materialize_shared_modifiers(timestamptz,uuid,text,text)'::regprocedure);
  before_field := '''nameEn'', g.name_en,';
  if strpos(definition, before_field) = 0 then
    raise exception 'Unexpected materialized modifier catalog projection.';
  end if;
  execute replace(definition, before_field, '''salesChannels'', g.sales_channels, ''nameEn'', g.name_en,');

  definition := pg_catalog.pg_get_functiondef('public.cc_replace_shared_modifier_catalog(jsonb,jsonb,uuid,text,text)'::regprocedure);
  before_field := 'max_select,is_active,sort_order,updated_at)';
  if strpos(definition, before_field) = 0
     or strpos(definition, 'coalesce(nullif(g->>''sort'','''')::integer,idx-1),nowv)') = 0 then
    raise exception 'Unexpected shared modifier catalog write.';
  end if;
  definition := replace(definition, before_field, 'max_select,is_active,sort_order,updated_at,sales_channels)');
  execute replace(definition,
    'coalesce(nullif(g->>''sort'','''')::integer,idx-1),nowv)',
    'coalesce(nullif(g->>''sort'','''')::integer,idx-1),nowv,coalesce(nullif(g->>''salesChannels'',''''),''both''))');
end
$scope_fields$;

create function public.cc_modifier_channel_overview()
returns jsonb language sql stable set search_path = '' as $$
  select public.cc_shared_modifier_catalog_snapshot() || jsonb_build_object(
    'websiteItems', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', item.id, 'sku', item.sku, 'callSku', core.sku,
        'nameEn', item.name_en, 'nameAr', item.name_ar, 'active', item.is_active
      ) order by item.sort_order, item.name_en, item.id)
      from public.cc_channel_menu_items item
      left join public.cc_menu_items_core core on core.id = item.source_item_id and core.legacy_present
      where item.channel_code = 'customer_web'
    ), '[]'::jsonb),
    'websiteAssignments', coalesce((
      select jsonb_agg(jsonb_build_object('code', g.code, 'itemId', a.item_id, 'mode', a.mode))
      from public.cc_website_modifier_assignments a
      join public.cc_modifier_groups_shared g on g.id = a.group_id
    ), '[]'::jsonb),
    'legacyWebsiteGroups', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', g.id, 'itemId', g.item_id, 'nameEn', g.name_en,
        'nameAr', g.name_ar, 'active', g.is_active
      ) order by g.sort_order, g.name_en, g.id)
      from public.cc_effective_channel_modifier_groups g
      where g.channel_code = 'customer_web' and not g.uses_shared_rules
    ), '[]'::jsonb)
  )
$$;

create function public.cc_create_scoped_modifier_group(
  p_code text, p_name_en text, p_name_ar text, p_channels text,
  p_actor_user_id uuid, p_actor_label text
)
returns jsonb language plpgsql set search_path = '' as $$
declare
  saved public.cc_modifier_groups_shared%rowtype;
begin
  if p_code is null or p_code !~ '^mg_[0-9a-f-]{36}$'
     or coalesce(length(btrim(p_name_en)), 0) not between 1 and 160
     or length(coalesce(btrim(p_name_ar), '')) > 160
     or p_channels is null or p_channels not in ('call', 'website', 'both') then
    raise exception 'Enter a valid modifier group name and sales channel.';
  end if;

  insert into public.cc_modifier_groups_shared(code, name_en, name_ar, sales_channels, sort_order)
  values (p_code, btrim(p_name_en), nullif(btrim(p_name_ar), ''), p_channels,
          coalesce((select max(g.sort_order) from public.cc_modifier_groups_shared g), -1) + 1)
  on conflict (code) do nothing
  returning * into saved;

  if found then
    perform private.cc_materialize_shared_modifiers(now(), p_actor_user_id, p_actor_label, 'Admin');
  else
    select g.* into saved from public.cc_modifier_groups_shared g where g.code = p_code;
    if saved.name_en is distinct from btrim(p_name_en)
       or saved.name_ar is distinct from nullif(btrim(p_name_ar), '')
       or saved.sales_channels is distinct from p_channels then
      raise exception 'The modifier group changed. Reload the catalog and try again.' using errcode = '40001';
    end if;
  end if;
  return jsonb_build_object('code', saved.code);
end
$$;

create function public.cc_set_website_modifier_assignment(
  p_code text, p_item_id uuid, p_mode text, p_expected text, p_actor_user_id uuid
)
returns jsonb language plpgsql set search_path = '' as $$
declare
  target uuid;
  previous text;
begin
  if p_mode is null or p_mode not in ('inherit', 'include', 'hide')
     or p_expected is null or p_expected not in ('inherit', 'include', 'hide') then
    raise exception 'Choose a valid website assignment.';
  end if;

  select id into target from public.cc_modifier_groups_shared
  where code = p_code and sales_channels <> 'call' for key share;
  if not found then raise exception 'This modifier group is unavailable on the website.'; end if;

  perform 1 from public.cc_channel_menu_items
  where channel_code = 'customer_web' and id = p_item_id for key share;
  if not found then raise exception 'Website item could not be found.'; end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('website-modifier:' || target || ':' || p_item_id, 0));
  select mode into previous from public.cc_website_modifier_assignments
  where channel_code = 'customer_web' and item_id = p_item_id and group_id = target;
  previous := coalesce(previous, 'inherit');
  if previous = p_mode then return jsonb_build_object('mode', previous); end if;
  if previous <> p_expected then
    raise exception 'This website assignment changed. Reload and try again.' using errcode = '40001';
  end if;

  if p_mode = 'inherit' then
    delete from public.cc_website_modifier_assignments
    where channel_code = 'customer_web' and item_id = p_item_id and group_id = target;
  else
    insert into public.cc_website_modifier_assignments(channel_code, item_id, group_id, mode, updated_by)
    values ('customer_web', p_item_id, target, p_mode, p_actor_user_id)
    on conflict (channel_code, item_id, group_id) do update
      set mode = excluded.mode, updated_at = now(), updated_by = excluded.updated_by;
  end if;
  return jsonb_build_object('mode', p_mode);
end
$$;

revoke all on function public.cc_modifier_channel_overview(),
  public.cc_create_scoped_modifier_group(text, text, text, text, uuid, text),
  public.cc_set_website_modifier_assignment(text, uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.cc_modifier_channel_overview(),
  public.cc_create_scoped_modifier_group(text, text, text, text, uuid, text),
  public.cc_set_website_modifier_assignment(text, uuid, text, text, uuid) to service_role;
