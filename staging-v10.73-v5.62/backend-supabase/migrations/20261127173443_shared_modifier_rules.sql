-- Keep existing storefront IDs as aliases. Remove aliases when the underlying shared
-- modifier is deleted so it cannot come back as an independent storefront choice.
alter table public.cc_channel_modifier_groups add column shared_group_id uuid references public.cc_modifier_groups_shared(id) on delete cascade;
alter table public.cc_channel_modifier_options add column shared_option_id uuid references public.cc_modifier_options_shared(id) on delete cascade;

update public.cc_channel_modifier_groups online
set shared_group_id = shared.id
from public.cc_menu_modifier_groups_core original
join public.cc_modifier_groups_shared shared on shared.code = original.legacy_payload->>'id'
where online.source_group_id = original.id;

update public.cc_channel_modifier_options online
set shared_option_id = shared.id
from public.cc_menu_modifier_options_core original
join public.cc_modifier_options_shared shared on shared.code = original.legacy_payload->>'id',
     public.cc_channel_modifier_groups online_group
where online.source_option_id = original.id
  and online_group.channel_code = online.channel_code
  and online_group.id = online.group_id
  and online_group.shared_group_id = shared.group_id;

create index cc_channel_modifier_groups_shared_alias_idx
  on public.cc_channel_modifier_groups(channel_code,item_id,shared_group_id)
  where shared_group_id is not null;
create index cc_channel_modifier_options_shared_alias_idx
  on public.cc_channel_modifier_options(channel_code,group_id,shared_option_id)
  where shared_option_id is not null;

create view public.cc_effective_channel_modifier_groups
with (security_invoker = true)
as
select listing.channel_code,
       coalesce(alias.id, md5('cc-online-mod-group/' || listing.id || '/' || shared.id)::uuid) as id,
       alias.source_group_id, listing.id as item_id, assignment.sort_order,
       shared.name_en, coalesce(nullif(shared.name_ar,''),alias.name_ar) as name_ar,
       shared.selection_type, shared.required, shared.min_select, shared.max_select,
       (shared.is_active and assignment.is_active) as is_active,
       coalesce(alias.created_at,shared.created_at) as created_at, shared.updated_at,
       shared.id as shared_group_id, true as uses_shared_rules
from public.cc_channel_menu_items listing
join public.cc_menu_items_core item on item.id=listing.source_item_id and item.legacy_present
join public.cc_menu_item_modifier_groups_shared assignment on assignment.item_id=item.id
join public.cc_modifier_groups_shared shared on shared.id=assignment.group_id
left join lateral (
  select candidate.id,candidate.source_group_id,candidate.name_ar,candidate.created_at
  from public.cc_channel_modifier_groups candidate
  where candidate.channel_code=listing.channel_code and candidate.item_id=listing.id
    and candidate.shared_group_id=shared.id
  order by candidate.is_active desc,candidate.id limit 1
) alias on true
union all
select legacy.channel_code,legacy.id,legacy.source_group_id,legacy.item_id,legacy.sort_order,
       legacy.name_en,legacy.name_ar,legacy.selection_type,legacy.required,legacy.min_select,legacy.max_select,
       legacy.is_active,legacy.created_at,legacy.updated_at,legacy.shared_group_id,false
from public.cc_channel_modifier_groups legacy
join public.cc_channel_menu_items listing on listing.channel_code=legacy.channel_code and listing.id=legacy.item_id
left join public.cc_menu_items_core item on item.id=listing.source_item_id and item.legacy_present
where legacy.shared_group_id is null or item.id is null;

create view public.cc_effective_channel_modifier_options
with (security_invoker = true)
as
select grp.channel_code,
       coalesce(alias.id, md5('cc-online-mod-option/' || grp.item_id || '/' || shared.id)::uuid) as id,
       alias.source_option_id, grp.id as group_id, shared.sort_order,
       shared.name_en, coalesce(nullif(shared.name_ar,''),alias.name_ar) as name_ar,
       shared.price_delta, shared.is_active, coalesce(alias.created_at,shared.created_at) as created_at,
       shared.updated_at, shared.id as shared_option_id, shared.code as availability_code,
       (grp.selection_type='multi' and shared.is_repeatable) as repeatable,
       case when grp.selection_type='multi' and shared.is_repeatable then shared.max_quantity else 1 end as max_quantity,
       grp.item_id, true as uses_shared_rules
from public.cc_effective_channel_modifier_groups grp
join public.cc_modifier_options_shared shared on shared.group_id=grp.shared_group_id
left join lateral (
  select candidate.id,candidate.source_option_id,candidate.name_ar,candidate.created_at
  from public.cc_channel_modifier_options candidate
  where candidate.channel_code=grp.channel_code and candidate.group_id=grp.id
    and candidate.shared_option_id=shared.id
  order by candidate.is_active desc,candidate.id limit 1
) alias on true
where grp.uses_shared_rules
union all
select legacy.channel_code,legacy.id,legacy.source_option_id,legacy.group_id,legacy.sort_order,
       legacy.name_en,legacy.name_ar,legacy.price_delta,legacy.is_active,legacy.created_at,legacy.updated_at,
       legacy.shared_option_id,shared.code,
       (grp.selection_type='multi' and coalesce(shared.is_repeatable,false)),
       case when grp.selection_type='multi' and shared.is_repeatable then shared.max_quantity else 1 end,
       grp.item_id,false
from public.cc_channel_modifier_options legacy
join public.cc_effective_channel_modifier_groups grp on grp.channel_code=legacy.channel_code and grp.id=legacy.group_id
left join public.cc_modifier_options_shared shared on shared.id=legacy.shared_option_id
where not grp.uses_shared_rules;

revoke all on public.cc_effective_channel_modifier_groups,public.cc_effective_channel_modifier_options
  from public,anon,authenticated,service_role;
grant select on public.cc_effective_channel_modifier_groups,public.cc_effective_channel_modifier_options to service_role;

create function private.cc_customer_modifier_selection(p_channel text,p_item uuid,p_branch uuid,p_selected jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $function$
declare
  branch_options jsonb := '{}'::jsonb;
  choice record;
  selected_option record;
  grp record;
  group_counts jsonb := '{}'::jsonb;
  selected_count integer;
  unit_extra numeric := 0;
  lines jsonb := '[]'::jsonb;
begin
  if p_branch is not null then
    select coalesce(state.value->branch.legacy_name,'{}'::jsonb) into branch_options
    from public.cc_branches_core branch left join public.cc_live_state state on state.key='cc6_modifier_avail'
    where branch.id=p_branch;
  end if;

  for choice in
    select value::uuid as id,count(*)::integer as quantity
    from pg_catalog.jsonb_array_elements_text(p_selected) with ordinality as entries(value,position)
    group by value::uuid order by min(position)
  loop
    select opt.*,coalesce(nullif(opt.name_ar,''),opt.name_en) as receipt_name
    into selected_option
    from public.cc_effective_channel_modifier_options opt
    join public.cc_effective_channel_modifier_groups g on g.channel_code=opt.channel_code and g.id=opt.group_id and g.is_active
    where opt.channel_code=p_channel and opt.item_id=p_item and opt.id=choice.id and opt.is_active;
    if not found then raise exception 'A selected modifier is no longer available for this item.'; end if;
    if choice.quantity > selected_option.max_quantity then
      raise exception 'Too many portions of modifier %.', selected_option.receipt_name;
    end if;
    if branch_options->>selected_option.availability_code = 'false' then
      raise exception 'A selected modifier is unavailable at branch: %', selected_option.receipt_name;
    end if;
    selected_count := coalesce((group_counts->>selected_option.group_id::text)::integer,0)+choice.quantity;
    group_counts := pg_catalog.jsonb_set(group_counts,array[selected_option.group_id::text],pg_catalog.to_jsonb(selected_count));
    unit_extra := unit_extra + selected_option.price_delta * choice.quantity;
    lines := lines || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
      'optionId',selected_option.id::text,
      'name',selected_option.receipt_name,'price',selected_option.price_delta,
      'quantity',choice.quantity,'repeatable',selected_option.repeatable
    ));
  end loop;

  for grp in
    select id,name_ar,name_en,min_select,max_select from public.cc_effective_channel_modifier_groups
    where channel_code=p_channel and item_id=p_item and is_active
  loop
    selected_count := coalesce((group_counts->>grp.id::text)::integer,0);
    if selected_count < grp.min_select or selected_count > grp.max_select then
      raise exception 'invalid choices for %',coalesce(nullif(grp.name_ar,''),grp.name_en);
    end if;
  end loop;
  return pg_catalog.jsonb_build_object('modifiers',lines,'total',unit_extra);
exception when invalid_text_representation then
  raise exception 'Invalid modifier option.';
end
$function$;

revoke all on function private.cc_customer_modifier_selection(text,uuid,uuid,jsonb)
  from public,anon,authenticated;
grant execute on function private.cc_customer_modifier_selection(text,uuid,uuid,jsonb) to service_role;

-- Reuse the installed order quote, price inheritance and routing. Replace the existing
-- modifier parsing block only, and publish those same choices in the storefront catalog.
do $migration$
declare
  definition text;
  start_at integer;
  end_at integer;
  catalog_option_fields constant text := 'select id, group_id, sort_order, name_en, name_ar, price_delta';
begin
  definition := pg_get_functiondef('private.cc_quote_customer_channel_items(text,uuid,jsonb)'::regprocedure);
  start_at := strpos(definition, '    modifiers := ''[]''::jsonb;');
  end_at := strpos(definition, '    unit_value := menu_item.price + modifier_total;');
  if start_at=0 or end_at<=start_at or strpos(definition,'  modifiers jsonb;')=0 then
    raise exception 'Unexpected online quote source';
  end if;
  definition := overlay(definition placing
    E'    modifier_selection := private.cc_customer_modifier_selection(p_channel_code, menu_item.id, p_branch_id, selected_options);\n    modifiers := modifier_selection->''modifiers'';\n    modifier_total := (modifier_selection->>''total'')::numeric;\n\n'
    from start_at for end_at-start_at);
  definition := replace(definition,'  modifiers jsonb;','  modifiers jsonb; modifier_selection jsonb;');
  execute definition;

  definition := pg_get_functiondef('public.cc_customer_public_bootstrap_v2(text)'::regprocedure);
  if strpos(definition,'from public.cc_channel_modifier_groups')=0
    or strpos(definition,'from public.cc_channel_modifier_options')=0
    or strpos(definition,catalog_option_fields)=0 then raise exception 'Unexpected online catalog source'; end if;
  definition := replace(definition,'from public.cc_channel_modifier_groups','from public.cc_effective_channel_modifier_groups');
  definition := replace(definition,'from public.cc_channel_modifier_options','from public.cc_effective_channel_modifier_options');
  definition := replace(definition,catalog_option_fields,catalog_option_fields || ', repeatable, max_quantity');
  execute definition;

  definition := pg_get_functiondef('public.cc_canonicalize_order_snapshot_v1(jsonb,jsonb,text)'::regprocedure);
  if strpos(definition,'''quantity'', v_mod_quantity')=0 then
    raise exception 'Unexpected Call Center modifier snapshot source';
  end if;
  execute replace(definition,'''quantity'', v_mod_quantity','''quantity'', v_mod_quantity, ''repeatable'', v_option_repeatable');
end
$migration$;
