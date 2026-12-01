const fs = require('fs');
const path = require('path');

const root = __dirname;
const platform = path.resolve(root, '..', '..');
const read = file => fs.readFileSync(file, 'utf8');
const web = name => read(path.join(root, name));
const backend = name => read(path.join(platform, 'backend-supabase', name));
const requireText = (source, value, label) => {
  if (!source.includes(value)) throw new Error(`Missing ${label}: ${value}`);
};

const html = web('index.html');
const app = web('app.js');
const css = web('styles.css');
const i18n = web('i18n.js');
const customerAdmin = web('customer_channel_admin.js');
const customerApi = backend(path.join('functions', 'city-center-customer-api', 'index.ts'));
const publicApi = backend(path.join('functions', 'city-center-customer-public-api', 'index.ts'));
const adminApi = backend(path.join('functions', 'city-center-customer-admin-api', 'index.ts'));
const channelMigration = backend(path.join('migrations', '20260902145910_customer_web_channel_config.sql'));
const indexMigration = backend(path.join('migrations', '20260902145923_customer_web_channel_fk_indexes.sql'));
const orderMigration = backend(path.join('migrations', '20260902145936_customer_channel_normalized_order_create.sql'));

const sidebar = html.match(/<nav class="admin-tabs cc-admin-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
const groups = [...sidebar.matchAll(/<summary>([^<]+)<\/summary>/g)].map(match=>match[1].replace('&amp;', '&'));
const expectedGroups = ['Menu','Branches & Delivery','Online Ordering','Staff & Order Rules','Change History'];
if (JSON.stringify(groups)!==JSON.stringify(expectedGroups)) throw new Error('Admin settings groups changed');
for (const route of ['home','branch','areas','pos','modifiers','audit','settings','users']) {
  requireText(sidebar, `data-atab="${route}"`, 'Staff Portal settings route');
}
for (const route of ['history','overview']) {
  requireText(sidebar, `data-customer-channel-tab="${route}"`, 'Online Ordering settings route');
}
if (sidebar.includes('data-customer-channel-tab="menu"')) throw new Error('Online catalog belongs in Menu & Prices');
if (sidebar.includes('data-customer-channel-tab="modifiers"')) throw new Error('Online modifiers belong in Modifiers');
for (const marker of ['id="menuCatalog"','id="editItemCallCenter"','id="editItemWebsite"']) {
  requireText(html, marker, 'Unified Menu & Prices catalog');
}
for (const panel of ['modifierChannelCatalog','modifierSharedCatalog','modifierOnlineCatalog','modifierWebsiteAssignments']) {
  requireText(html, `id="${panel}"`, 'Modifiers catalog workspace');
}
for (const panel of ['branchSettingsList','branchWebsiteSettings','deliverySharedPanel','areaRoutingFields','areaWebsiteSettings','deliverySettingsPanel','deliveryChannelHost','branchResponseTimeoutPanel']) {
  requireText(html, `id="${panel}"`, 'Branches and Delivery workspace');
}

for (const marker of [
  'id="adminSidebarToggle"', 'id="adminNavigation"', 'cc-admin-nav-collapsed',
  'setAdminSidebarCollapsed', 'id="adminSidebarLauncher"', 'id="adminSidebarBackdrop"',
  'id="adminCustomerChannel"', 'customer_channel_admin.js?v=',
]) requireText(`${html}\n${app}\n${css}`, marker, 'expandable customer admin navigation');

for (const marker of [
  'Admin Home', 'Online Ordering', 'Menu', 'Delivery Settings', 'Delivery Providers',
  'Expand menu', 'Collapse menu',
]) requireText(`${html}\n${i18n}`, marker, 'aligned bilingual admin label');

for (const marker of [
  '<span>STAGING</span>', 'Cannot reach the Staging server. Please try again.',
  'Signed in, but the Staging data could not be loaded. Please try again.', "content:'تجريبي'",
]) requireText(`${html}\n${app}\n${css}\n${i18n}`, marker, 'unambiguous Staging environment wording');

for (const marker of [
  'https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-customer-admin-api',
  "request('bootstrap')", 'async function adminBootstrap()', 'cc_channel_admin_audit',
]) requireText(`${customerAdmin}\n${adminApi}`, marker, 'Staging customer-channel administration');

for (const source of [html, app, customerAdmin, customerApi, publicApi, adminApi]) {
  if (source.includes('mwlathgxxzhgawtxreqa')) throw new Error('Live project reference found');
  if (source.includes('gbqoatngsvpzgduijngq')) throw new Error('Deleted Staging project reference found');
}

for (const marker of [
  'create table if not exists public.cc_channel_menu_items',
  'create table if not exists public.cc_channel_delivery_areas',
  'create table if not exists public.cc_channel_delivery_providers',
  'cc_quote_customer_channel_order_secure',
]) requireText(channelMigration, marker, 'independent customer channel schema');

requireText(indexMigration, 'cc_channel_menu_items_source_idx', 'customer channel index migration');
for (const marker of [
  'alter table public.cc_orders', 'add column if not exists customer_id uuid',
  "add column if not exists source_code text not null default 'call_center'",
  'create or replace function public.cc_create_customer_channel_order_v1',
  "'order_created'", 'insert into public.cc_order_events',
  ') to service_role;',
]) requireText(orderMigration, marker, 'normalized customer order path');

if (!/revoke all on function public\.cc_create_customer_channel_order_v1\([\s\S]*?from public, anon, authenticated;/i.test(orderMigration)) {
  throw new Error('Customer order RPC must be inaccessible to browser roles');
}
requireText(customerApi, 'cc_create_customer_channel_order_v1', 'Customer API normalized create call');
if (customerApi.includes('cc_create_order_atomic')) throw new Error('Legacy atomic order creation is not allowed for new Customer Web orders');
requireText(publicApi, 'cc_customer_public_bootstrap_v2', 'channel-specific public bootstrap');

console.log('PASS v10.74 isolated Customer Web channel and aligned admin navigation.');
