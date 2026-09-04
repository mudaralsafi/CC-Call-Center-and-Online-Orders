const fs=require('fs');
const path=require('path');
const root=__dirname;
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const admin=read('customer_channel_admin.js');
const html=read('index.html');
const css=read('styles.css');
const defaults=read('customer_theme_defaults.js');
const backend=path.resolve(root,'../../backend-supabase');
const adminApi=fs.readFileSync(path.join(backend,'functions/city-center-customer-admin-api/index.ts'),'utf8');
const publicApi=fs.readFileSync(path.join(backend,'functions/city-center-customer-public-api/index.ts'),'utf8');
const migration=fs.readFileSync(path.join(backend,'migrations/20260904143324_customer_web_theme_settings.sql'),'utf8');
const customerRoot=path.resolve(root,'../../customer-web/public');
const customerApp=fs.readFileSync(path.join(customerRoot,'app.js'),'utf8');
const customerCss=fs.readFileSync(path.join(customerRoot,'styles.css'),'utf8');
const combined=[admin,html,css,defaults,adminApi,publicApi,migration,customerApp,customerCss].join('\n');

for(const marker of [
  'Design & Text','Save Design & Text','Every Customer-Facing Text','Replace Every Logo or Symbol',
  'cc_customer_web_theme','copy_ar','copy_en','typography','colors','assets','theme-asset',
  'themeCopy','applyTheme','applyTextScale','themeAsset','--cc-text-scale','--cc-font-family',
  'emptySearch','emptyCart','emptyOrders','emptyOffers','productPlaceholder'
])if(!combined.includes(marker))throw new Error(`Missing Customer Web theme marker: ${marker}`);

if(!/alter table public\.cc_customer_web_theme enable row level security;/i.test(migration))throw new Error('Theme table RLS is missing');
if(!/revoke all on table public\.cc_customer_web_theme from public, anon, authenticated;/i.test(migration))throw new Error('Theme table browser grants are not revoked');
if(!/role\s*!==\s*"Admin"/.test(adminApi))throw new Error('Admin role enforcement is missing');
if(!/THEME_ASSET_KEYS/.test(adminApi)||!/THEME_COLOR_KEYS/.test(adminApi))throw new Error('Theme input allowlists are missing');
if(!/version:\s*4/.test(publicApi))throw new Error('Public theme bootstrap version is missing');

const ar=(defaults.match(/"ar"\s*:\s*\{/g)||[]).length;
const textKeys=(defaults.match(/^\s+"[^"]+":/gm)||[]).length;
if(ar<1||textKeys<300)throw new Error(`Expected complete bilingual copy catalog, found ${textKeys} entries`);

console.log('PASS v10.78 Admin-managed Customer Web text, typography, colors, logos and icons.');
