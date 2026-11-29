const test = require('node:test');
const assert = require('node:assert/strict');
const { q, lit } = require('./postgres.cjs');

const areaKey = 'ar_demo_mansour';
const primary = 'Harithiya', backup = 'Naseem';
const boundary = [[44.31, 33.29], [44.39, 33.29], [44.38, 33.35], [44.31, 33.34]];
const onlineRoute = "public.cc_route_customer_channel_order_secure('customer_web','Mansour','now',null,'2026-11-27T10:00:00Z')";
const phoneOrder = branch => `public.cc_canonicalize_order_snapshot_v1(${lit({
  branch, zoneId: areaKey, address: { area: 'Mansour' }, phone: '07000000000',
  firstName: 'Synthetic route case', payment: 'Cash', deliveryWhen: 'now',
  items: [{ sku: 'CC-1001', qty: 1, modifiers: [] }],
})},null,'create')`;
const areaSwitch = (branch, closed) => `select public.cc_update_area_override_atomic_v1(
  ${lit(branch)},${lit(areaKey)},${lit(closed)},0,null,'Synthetic branch','Branch Manager');`;

function updateRoute(fee, eta, backups) {
  return `update cc_live_state set updated_at=clock_timestamp(),
    value=(select jsonb_agg(case when area->>'id'=${lit(areaKey)}
      then area || ${lit({ fee, eta, backups, backupMode: 'manual' })}
      else area end order by position)
      from jsonb_array_elements(value) with ordinality as routes(area,position))
    where key='cc6_area_routes';`;
}

function rejects(expression, reason) {
  return `do $case$ begin
    perform ${expression};
    raise exception 'The operation was expected to fail';
    exception when raise_exception then
      if position(${lit(reason)} in sqlerrm)=0 then raise; end if;
  end $case$;`;
}

test('shared fee, ETA and backups apply to both channels without rewriting online-specific settings', async () => {
  const result = await q(`begin;
    ${updateRoute(0, 53, [{ branch: backup, rank: 1 }])}
    create temp table customer_catalog as select public.cc_customer_public_bootstrap_v2('customer_web') as payload;
    select jsonb_build_object(
      'call_fee',${phoneOrder(primary)}->'deliveryFee', 'call_eta',${phoneOrder(primary)}->'eta',
      'online_fee',${onlineRoute}->'deliveryFee', 'online_eta',${onlineRoute}->'eta',
      'provider',${onlineRoute}->'provider',
      'catalog', (select jsonb_build_array(area->'delivery_fee',area->'base_eta_minutes') from customer_catalog,
        jsonb_array_elements(payload->'areas') area where area->>'area'='Mansour'),
      'backup_assigned',exists(select 1 from cc_live_state,
        jsonb_array_elements(value->${lit(backup)}->'areaAssignments') entry
        where key='cc6_branch_load' and entry->>'key'=${lit(areaKey)} and entry->>'role'='backup'));
    rollback;`);
  assert.deepEqual(result, { call_fee: 0, call_eta: 53, online_fee: 0, online_eta: 53,
    provider: 'City Center Delivery', catalog: [0, 53], backup_assigned: true });
});

test('the existing branch switch closes an area in both channels and opening it restores the primary', async () => {
  const result = await q(`begin;
    ${updateRoute(2000, 45, [{ branch: backup, rank: 1 }])}
    ${areaSwitch(primary, true)}
    ${rejects(phoneOrder(primary), 'closed this delivery area')}
    create temp table fallback as select ${onlineRoute} as result;
    ${areaSwitch(backup, true)}
    create temp table all_closed as select ${onlineRoute} as result;
    ${updateRoute(2500, 48, [{ branch: backup, rank: 1 }])}
    create temp table after_edit as select ${onlineRoute} as result;
    ${areaSwitch(primary, false)}
    create temp table after_open as select ${onlineRoute} as result;
    update cc_channel_branches set accepting_orders=false
    where channel_code='customer_web' and branch_id=(select id from cc_branches_core where legacy_name=${lit(primary)});
    select jsonb_build_object(
      'fallback',(select result->>'branch' from fallback),
      'closed_result',(select result->>'error' from all_closed),
      'preserved_after_edit',(select result->>'error' from after_edit),
      'primary_reason',(select result#>>'{attempts,0,reason}' from fallback),
      'unrelated_area',(public.cc_route_customer_channel_order_secure('customer_web','Karrada','now',null,'2026-11-27T10:00:00Z')->>'ok')::boolean,
      'reopened',(select result->>'branch' from after_open),
      'online_paused',${onlineRoute}->>'error',
      'call_reopened',${phoneOrder(primary)}->>'branch');
    rollback;`);
  assert.deepEqual(result, { fallback: backup, closed_result: 'NO_BRANCH_AVAILABLE', preserved_after_edit: 'NO_BRANCH_AVAILABLE',
    primary_reason: 'area closed by branch', reopened: primary, online_paused: 'NO_BRANCH_AVAILABLE',
    call_reopened: primary, unrelated_area: true });
});

test('the drawing draft is tied to the same area, checks shape and edit version, and never changes routing', async () => {
  const malformed = [[44.31, 33.29], [44.39, 33.35], [44.38, 33.29], [44.31, 33.34]];
  const save = (shape, timestamp = 'null') => `public.cc_save_delivery_boundary_v1(${lit(areaKey)},${lit(shape)},${timestamp},null)`;
  const result = await q(`begin;
    ${rejects(save(malformed), 'Boundary edges cannot cross')}
    create temp table draft as select ${save(boundary)} as saved;
    ${rejects(save(boundary), 'Boundary changed')}
    ${areaSwitch(primary, true)}
    create temp table closed as select ${onlineRoute} as result;
    select ${save([], "(select (saved->>'updatedAt')::timestamptz from draft)")};
    select jsonb_build_object(
      'saved', (select saved->'vertices' from draft),
      'cleared', (select area.vertices from cc_delivery_area_boundaries area
        join cc_area_routes_core r on r.id=area.route_id where r.legacy_id=${lit(areaKey)}),
      'same_route', ${onlineRoute}=(select result from closed),
      'private', not has_table_privilege('authenticated','cc_delivery_area_boundaries','select'));
    rollback;`);
  assert.deepEqual(result, { saved: boundary, cleared: [], same_route: true, private: true });
});

test('a published sample pin routes to the backup during a primary closure and returns to the primary on reopening', async () => {
  const inside = "public.cc_resolve_delivery_location_v1('customer_web',33.32,44.35)";
  const outside = "public.cc_resolve_delivery_location_v1('customer_web',33.47,44.57)";
  const quote = "public.cc_quote_customer_channel_order_secure('customer_web','d543746d-3dc2-425a-bcd5-0df32d3f43f3','d8aff313-a66c-47ca-a4b6-960c62312040','[{\"sku\":\"CC-1001\",\"qty\":1}]','now',null,'2026-11-27T10:00:00Z')";
  const originalDraft = "(select (saved->>'updatedAt')::timestamptz from boundary_draft)";
  const publishedAt = "(select (saved->>'publishedAt')::timestamptz from boundary_publication)";
  const publish = (draft, version, on = true) =>
    `public.cc_publish_delivery_boundary_v1(${lit(areaKey)},${draft},${version},${on},null)`;
  const result = await q(`begin;
    ${updateRoute(2000, 45, [{ branch: backup, rank: 1 }])}
    insert into cc_customers_core(id,phone,normalized_phone,first_name,last_name)
      values('d543746d-3dc2-425a-bcd5-0df32d3f43f3','07000000000','qa-map-customer','Synthetic','Customer');
    insert into cc_customer_addresses_core(id,customer_id,area,street,latitude,longitude,location_source)
      values('d8aff313-a66c-47ca-a4b6-960c62312040','d543746d-3dc2-425a-bcd5-0df32d3f43f3','Mansour','Sample street',33.32,44.35,'customer_web_boundary');
    create temp table boundary_draft as select public.cc_save_delivery_boundary_v1(${lit(areaKey)},${lit(boundary)},null,null) as saved;
    create temp table before_publish as select ${inside} as location;
    ${rejects(quote, 'Delivery map pin needs to be confirmed again')}
    create temp table boundary_publication as select ${publish(originalDraft, 'null')} as saved;
    ${rejects(publish(originalDraft, 'null'), 'Boundary changed')}
    create temp table boundary_catalog as select public.cc_customer_public_bootstrap_v2('customer_web') as data;
    create temp table primary_quote as select ${quote} as result;
    ${areaSwitch(primary, true)}
    create temp table backup_quote as select ${quote} as result;
    ${areaSwitch(backup, true)}
    ${rejects(quote, 'No customer-web branch')}
    ${areaSwitch(primary, false)}
    create temp table reopened_quote as select ${quote} as result;
    create temp table cleared_draft as select public.cc_save_delivery_boundary_v1(${lit(areaKey)},'[]',${originalDraft},null) as saved;
    ${rejects(publish(originalDraft, publishedAt), 'Boundary changed')}
    create temp table after_draft_change as select ${inside} as location;
    select ${publish("(select (saved->>'updatedAt')::timestamptz from cleared_draft)", publishedAt, false)};
    ${rejects(quote, 'Delivery map pin needs to be confirmed again')}
    select jsonb_build_object(
      'draft_status',(select location->>'status' from before_publish),
      'public_coverage',(select entry->'has_published_boundary' from boundary_catalog,jsonb_array_elements(data->'areas') entry where entry->>'area'='Mansour'),
      'outside',${outside}->>'status',
      'area',(select location#>>'{area,routingKey}' from after_draft_change),
      'primary',(select result#>>'{route,branch}' from primary_quote),
      'backup',(select result#>>'{route,branch}' from backup_quote),
      'reopened',(select result#>>'{route,branch}' from reopened_quote),
      'unpublished',${inside}->>'status',
      'private',not has_function_privilege('authenticated','public.cc_resolve_delivery_location_v1(text,double precision,double precision)','execute'));
    rollback;`);
  assert.deepEqual(result, {
    draft_status: 'outside', public_coverage: true, outside: 'outside', area: 'Mansour',
    primary, backup, reopened: primary, unpublished: 'outside', private: true,
  });
});

test('overlapping published areas return an ambiguous pin instead of selecting either area', async () => {
  const result = await q(`begin;
    create temp table map_drafts as
      select area_key, public.cc_save_delivery_boundary_v1(area_key,${lit(boundary)},null,null) as saved
      from (values (${lit(areaKey)}), ('ar_demo_karrada')) areas(area_key);
    select public.cc_publish_delivery_boundary_v1(area_key,(saved->>'updatedAt')::timestamptz,null,true,null) from map_drafts;
    select public.cc_resolve_delivery_location_v1('customer_web',33.32,44.35);
    rollback;`);
  assert.deepEqual(result, { status: 'overlap' });
});
