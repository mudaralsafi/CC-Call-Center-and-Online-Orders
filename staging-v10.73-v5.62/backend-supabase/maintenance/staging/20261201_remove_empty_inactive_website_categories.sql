-- One-time Staging data migration for project crtaidddnnybksaupidx.
-- Export these categories for recovery first. This is outside the provisioning migrations.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

lock table public.cc_channel_menu_categories, public.cc_channel_menu_items
  in share row exclusive mode;

do $cleanup$
declare
  retired uuid[];
  removed integer;
  storefront_before jsonb;
  storefront_after jsonb;
begin
  select array_agg(category.id order by category.id) into retired
  from public.cc_channel_menu_categories category
  where category.channel_code = 'customer_web'
    and not category.is_active
    and not exists (
      select 1 from public.cc_channel_menu_items item
      where item.channel_code = category.channel_code and item.category_id = category.id
    );

  if cardinality(retired) is distinct from 20
    or md5(array_to_string(retired, ',')) is distinct from '8e20a957310795c75d5a30b73d42bfa8' then
    raise exception 'The inactive, empty website categories no longer match the Staging recovery copy.';
  end if;

  storefront_before := public.cc_customer_public_bootstrap_v2('customer_web');
  if jsonb_array_length(storefront_before->'categories') is distinct from 16
    or jsonb_array_length(storefront_before->'items') is distinct from 107 then
    raise exception 'The active Staging storefront catalog has changed.';
  end if;

  delete from public.cc_channel_menu_categories
  where channel_code = 'customer_web' and not is_active and id = any(retired);
  get diagnostics removed = row_count;

  storefront_after := public.cc_customer_public_bootstrap_v2('customer_web');
  if removed <> 20
    or (select count(*) from public.cc_channel_menu_categories where channel_code = 'customer_web') <> 16
    or (storefront_after->'categories') is distinct from (storefront_before->'categories')
    or (storefront_after->'items') is distinct from (storefront_before->'items') then
    raise exception 'Cleanup did not preserve the active Staging storefront catalog.';
  end if;
end;
$cleanup$;

commit;
