const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { q, lit } = require('./postgres.cjs');

test('category creation supports one or both channels with a durable link for both', async () => {
  const callId = randomUUID(), websiteId = randomUUID(), linkedId = randomUUID();
  const result = await q(`
    begin;
    set local role service_role;
    create temp table scenario as
    select id as actor from public.cc_users where active and role = 'Admin' limit 1;
    select public.cc_admin_create_menu_category_v1(${lit(callId)}, 'QA staff category', 'call', '', '', actor) from scenario;
    select public.cc_admin_create_menu_category_v1(${lit(websiteId)}, 'QA website category', 'website', 'تصنيف الموقع', 'QA website category', actor) from scenario;
    select public.cc_admin_create_menu_category_v1(${lit(linkedId)}, 'QA linked category', 'both', 'تصنيف القناتين', 'QA linked category', actor) from scenario;
    create temp table creation as select jsonb_build_object(
      'call_only', exists (select 1 from public.cc_menu_categories_core where id = ${lit(callId)} and legacy_present)
        and not exists (select 1 from public.cc_channel_menu_categories where id = ${lit(callId)}),
      'website_only', exists (select 1 from public.cc_channel_menu_categories where id = ${lit(websiteId)} and source_category_id is null)
        and not exists (select 1 from public.cc_menu_categories_core where id = ${lit(websiteId)}),
      'both_linked', exists (select 1 from public.cc_channel_menu_categories where id = ${lit(linkedId)} and source_category_id = ${lit(linkedId)}),
      'replayed', (public.cc_admin_create_menu_category_v1(${lit(linkedId)}, 'QA linked category', 'both',
        'تصنيف القناتين', 'QA linked category', (select actor from scenario))->>'replayed')::boolean
    ) as data;
    select public.cc_admin_rename_call_category_v1('QA linked category', 'QA renamed category', actor) from scenario;
    select data || jsonb_build_object('link_preserved_after_rename', exists (
      select 1 from public.cc_menu_categories_core core join public.cc_channel_menu_categories site on site.source_category_id = core.id
      where core.id = ${lit(linkedId)} and core.legacy_name = 'QA renamed category' and core.legacy_present
        and site.name_en = 'QA linked category'
    )) from creation;
    rollback;
  `);
  assert.deepEqual(result, { call_only: true, website_only: true, both_linked: true, replayed: true, link_preserved_after_rename: true });
});

test('a Call Center rename follows the enabled website language and preserves the independent category and translation', async () => {
  const result = await q(`
    begin;
    create temp table prior as
    select i.id,i.category_id from public.cc_channel_menu_items i
    where channel_code = 'customer_web' and sku = 'CC-1001';
    update public.cc_channel_menu_items set
      name_ar = 'ترجمة خاصة للموقع', use_main_name_ar = false, use_main_name_en = true
    where channel_code = 'customer_web' and sku = 'CC-1001';
    update public.cc_live_state
    set value = (select jsonb_agg(case when item->>'sku' = 'CC-1001'
      then item || '{"name":"Renamed from staff","nameEn":"Renamed from staff"}'::jsonb else item end order by pos)
      from jsonb_array_elements(value) with ordinality as menu(item,pos)), updated_at = clock_timestamp()
    where key = 'cc74_menu';
    select jsonb_build_object(
      'english', listing.name_en,
      'arabic', listing.name_ar,
      'website_category_preserved', listing.category_id is not distinct from prior.category_id
    ) from public.cc_effective_channel_menu_items listing join prior on listing.id = prior.id
    where listing.channel_code = 'customer_web';
    rollback;
  `);
  assert.deepEqual(result, { english: 'Renamed from staff', arabic: 'ترجمة خاصة للموقع', website_category_preserved: true });
});
