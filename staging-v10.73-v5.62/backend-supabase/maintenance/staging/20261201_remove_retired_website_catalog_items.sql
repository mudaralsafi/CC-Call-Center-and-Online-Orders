-- One-time Staging data migration for project crtaidddnnybksaupidx.
-- Run only after exporting the candidate listings and their dependent availability,
-- modifier groups and modifier options. Kept outside the provisioning migrations.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

lock table public.cc_menu_items_core, public.cc_channel_menu_items,
  public.cc_channel_item_availability, public.cc_channel_modifier_groups,
  public.cc_channel_modifier_options in share row exclusive mode;

do $cleanup$
declare
  retired uuid[];
  removed integer;
  storefront_before jsonb;
begin
  select array_agg(item.id order by item.id) into retired
  from public.cc_channel_menu_items item
  join public.cc_menu_items_core core on core.id = item.source_item_id
  where item.channel_code = 'customer_web'
    and not item.is_active
    and not core.legacy_present;

  if cardinality(retired) is distinct from 142
    or md5(array_to_string(retired, ',')) is distinct from '31340cb2904fa945327771f73f10d56f' then
    raise exception 'The retired catalog no longer matches the reviewed Staging records.';
  end if;

  if (select count(*) from public.cc_channel_item_availability
      where channel_code = 'customer_web' and item_id = any(retired)) <> 852
    or (select count(*) from public.cc_channel_modifier_groups
        where channel_code = 'customer_web' and item_id = any(retired)) <> 119
    or (select count(*) from public.cc_channel_modifier_options opt
        join public.cc_channel_modifier_groups grp on grp.channel_code = opt.channel_code and grp.id = opt.group_id
        where grp.channel_code = 'customer_web' and grp.item_id = any(retired)) <> 504 then
    raise exception 'The retired catalog settings no longer match the recovery copy.';
  end if;

  storefront_before := public.cc_customer_public_bootstrap_v2('customer_web')->'items';
  if jsonb_array_length(storefront_before) is distinct from 107 then
    raise exception 'The active Staging storefront catalog has changed.';
  end if;

  -- Foreign keys remove settings owned by these listings. Archived Call Center
  -- items and stored order snapshots use separate tables.
  delete from public.cc_channel_menu_items
  where channel_code = 'customer_web' and not is_active and id = any(retired);
  get diagnostics removed = row_count;

  if removed <> 142
    or (select count(*) from public.cc_channel_menu_items where channel_code = 'customer_web') <> 107
    or (public.cc_customer_public_bootstrap_v2('customer_web')->'items') is distinct from storefront_before then
    raise exception 'Cleanup did not preserve the active Staging storefront catalog.';
  end if;
end;
$cleanup$;

commit;
