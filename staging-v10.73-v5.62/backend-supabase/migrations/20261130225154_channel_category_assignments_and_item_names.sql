-- A linked website item can follow the main name independently in each language.
alter table public.cc_channel_menu_items
  add column use_main_name_ar boolean not null default false,
  add column use_main_name_en boolean not null default false;

update public.cc_channel_menu_items online
set use_main_name_ar = coalesce(online.name_ar = shared.name_en, false),
    use_main_name_en = online.name_en = shared.name_en
from public.cc_menu_items_core shared
where shared.id = online.source_item_id and shared.legacy_present
  and (online.name_ar = shared.name_en or online.name_en = shared.name_en);

create or replace view public.cc_effective_channel_menu_items
with (security_invoker = true)
as
select
  online.channel_code,
  online.id,
  online.source_item_id,
  online.sku,
  online.category_id,
  case when online.use_main_name_en then coalesce(shared.name_en, online.name_en) else online.name_en end as name_en,
  case when online.use_main_name_ar then coalesce(shared.name_en, online.name_ar) else online.name_ar end as name_ar,
  online.description_en,
  online.description_ar,
  coalesce(online.price_override, shared.price, online.price) as price,
  online.image_url,
  online.allow_item_notes,
  online.sort_order,
  online.is_active,
  online.created_at,
  online.updated_at,
  case when shared.legacy_present then shared.sku end as base_sku,
  case when shared.legacy_present then shared.price end as base_price,
  online.price_override,
  online.use_main_name_ar,
  online.use_main_name_en
from public.cc_channel_menu_items online
left join public.cc_menu_items_core shared on shared.id = online.source_item_id;

-- Read the original string so quotes and backslashes in category names round-trip.
create or replace function private.cc_sync_categories(p_value jsonb, p_at timestamptz)
returns void language plpgsql security definer set search_path = ''
as $function$
begin
  if jsonb_typeof(p_value) <> 'array' then return; end if;
  update public.cc_menu_categories_core
  set legacy_present = false, is_active = false, updated_at = p_at where legacy_present;

  insert into public.cc_menu_categories_core
    (legacy_name, name_en, sort_order, is_active, legacy_present, updated_at)
  select name, name, position::integer, true, true, p_at
  from (
    select distinct on (name) name, position
    from jsonb_array_elements_text(p_value) with ordinality as entry(name, position)
    where name <> ''
    order by name, position desc
  ) categories
  on conflict (legacy_name) do update set
    sort_order = excluded.sort_order, is_active = true, legacy_present = true, updated_at = excluded.updated_at;
end;
$function$;

-- The Call Center projection and the website row are committed together for Both.
create function public.cc_admin_create_menu_category_v1(
  p_id uuid, p_name text, p_channels text, p_name_ar text, p_name_en text, p_actor uuid
) returns jsonb language plpgsql security invoker set search_path = ''
as $function$
declare
  original public.cc_live_state%rowtype;
  call_category public.cc_menu_categories_core%rowtype;
  website_category public.cc_channel_menu_categories%rowtype;
  call_selected boolean := p_channels in ('call', 'both');
  site_selected boolean := p_channels in ('website', 'both');
begin
  if not exists (select 1 from public.cc_users where id = p_actor and active and role = 'Admin') then
    raise exception 'Admin permission required' using errcode = '42501';
  end if;
  p_name := btrim(coalesce(p_name, ''));
  p_name_ar := btrim(coalesce(p_name_ar, ''));
  p_name_en := btrim(coalesce(p_name_en, ''));
  if p_id is null or p_channels is null or p_channels not in ('call', 'website', 'both')
    or char_length(p_name) not between 1 and 160
    or (site_selected and (p_name_ar !~ '[ء-ي]' or char_length(p_name_ar) > 160 or char_length(p_name_en) not between 1 and 160)) then
    raise exception 'Enter a valid category name.' using errcode = '22023';
  end if;

  select * into strict original from public.cc_live_state where key = 'cc76_categories' for update;

  if site_selected then
    select * into website_category from public.cc_channel_menu_categories
    where channel_code = 'customer_web' and id = p_id;
    if found then
      if website_category.legacy_name = p_name and website_category.name_ar = p_name_ar
        and website_category.name_en = p_name_en and website_category.is_active
        and (website_category.source_category_id is not null) = call_selected then
        return jsonb_build_object('category', to_jsonb(website_category), 'replayed', true,
          'callCategories', case when call_selected then jsonb_build_object('value', original.value, 'updated_at', original.updated_at) end);
      end if;
      raise exception 'That website category already exists.' using errcode = '23505';
    end if;
    if exists (select 1 from public.cc_channel_menu_categories
      where channel_code = 'customer_web'
        and (lower(legacy_name) = lower(p_name) or lower(name_ar) = lower(p_name_ar) or lower(name_en) = lower(p_name_en))) then
      raise exception 'That website category already exists.' using errcode = '23505';
    end if;
  end if;

  if call_selected then
    if exists (select 1 from jsonb_array_elements_text(original.value) as entry(name) where lower(name) = lower(p_name)) then
      if not site_selected and exists (select 1 from public.cc_menu_categories_core
        where id = p_id and legacy_present and legacy_name = p_name) then
        return jsonb_build_object('callCategories', jsonb_build_object('value', original.value, 'updated_at', original.updated_at), 'replayed', true);
      end if;
      raise exception 'That Call Center category already exists.' using errcode = '23505';
    end if;

    insert into public.cc_menu_categories_core (id, legacy_name, name_en)
    values (p_id, p_name, p_name)
    on conflict (legacy_name) do nothing;
    update public.cc_live_state
    set value = original.value || jsonb_build_array(p_name), updated_at = clock_timestamp(),
      updated_by_role = 'Admin', updated_by_user_id = p_actor
    where key = 'cc76_categories'
    returning * into original;
    select * into strict call_category from public.cc_menu_categories_core where legacy_name = p_name and legacy_present;
  end if;

  if site_selected then
    insert into public.cc_channel_menu_categories (channel_code, id, source_category_id, legacy_name, name_ar, name_en, sort_order)
    values ('customer_web', p_id, call_category.id, p_name, p_name_ar, p_name_en,
      (select coalesce(max(sort_order), 0) + 1 from public.cc_channel_menu_categories where channel_code = 'customer_web'))
    returning * into website_category;
  end if;
  return jsonb_build_object(
    'category', case when site_selected then to_jsonb(website_category) end,
    'callCategories', case when call_selected then jsonb_build_object('value', original.value, 'updated_at', original.updated_at) end
  );
end;
$function$;

revoke all on function public.cc_admin_create_menu_category_v1(uuid, text, text, text, text, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.cc_admin_create_menu_category_v1(uuid, text, text, text, text, uuid) to service_role;

-- A staff rename updates staff assignments while retaining the link to the
-- existing website category and its own label and assignments.
create function public.cc_admin_rename_call_category_v1(p_previous text, p_name text, p_actor uuid)
returns jsonb language plpgsql security invoker set search_path = ''
as $function$
declare
  categories public.cc_live_state%rowtype;
  menu public.cc_live_state%rowtype;
  original_id uuid;
  replacement_id uuid;
begin
  if not exists (select 1 from public.cc_users where id = p_actor and active and role = 'Admin') then
    raise exception 'Admin permission required' using errcode = '42501';
  end if;
  p_name := btrim(coalesce(p_name, ''));
  if char_length(p_name) not between 1 and 160 then
    raise exception 'Enter a valid category name.' using errcode = '22023';
  end if;
  select * into strict categories from public.cc_live_state where key = 'cc76_categories' for update;
  select * into strict menu from public.cc_live_state where key = 'cc74_menu' for update;
  if not (categories.value ? p_previous) then
    raise exception 'Category changed. Reload before editing.' using errcode = '40001';
  end if;
  if exists (select 1 from jsonb_array_elements_text(categories.value) as entry(name)
    where name <> p_previous and lower(name) = lower(p_name)) then
    raise exception 'That Call Center category already exists.' using errcode = '23505';
  end if;

  select id into strict original_id from public.cc_menu_categories_core where legacy_name = p_previous and legacy_present;
  select id into replacement_id from public.cc_menu_categories_core where legacy_name = p_name;
  if replacement_id is null then
    update public.cc_menu_categories_core set legacy_name = p_name, name_en = p_name where id = original_id;
  elsif replacement_id <> original_id then
    update public.cc_channel_menu_categories set source_category_id = replacement_id
    where channel_code = 'customer_web' and source_category_id = original_id;
  end if;

  update public.cc_live_state
  set value = (select jsonb_agg(case when name = p_previous then to_jsonb(p_name) else to_jsonb(name) end order by position)
    from jsonb_array_elements_text(categories.value) with ordinality as entry(name, position)),
    updated_at = clock_timestamp(), updated_by_role = 'Admin', updated_by_user_id = p_actor
  where key = 'cc76_categories' returning * into categories;

  update public.cc_live_state
  set value = (select coalesce(jsonb_agg(case when item->>'category' = p_previous
    then jsonb_set(item, '{category}', to_jsonb(p_name)) else item end order by position), '[]'::jsonb)
    from jsonb_array_elements(menu.value) with ordinality as entry(item, position)),
    updated_at = clock_timestamp(), updated_by_role = 'Admin', updated_by_user_id = p_actor
  where key = 'cc74_menu' returning * into menu;

  return jsonb_build_object('callCategories', jsonb_build_object('value', categories.value, 'updated_at', categories.updated_at),
    'callMenu', jsonb_build_object('value', menu.value, 'updated_at', menu.updated_at));
end;
$function$;

revoke all on function public.cc_admin_rename_call_category_v1(text, text, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.cc_admin_rename_call_category_v1(text, text, uuid) to service_role;
