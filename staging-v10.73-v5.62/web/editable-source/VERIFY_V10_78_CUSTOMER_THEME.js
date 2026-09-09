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
const customerRoot=path.resolve(root,'../../customer-web');
const readTree=(directory)=>fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
  const target=path.join(directory,entry.name);
  if(entry.isDirectory())return ['node_modules','dist','test-results','playwright-report'].includes(entry.name)?[]:readTree(target);
  return /\.(?:css|html|js|ts|tsx)$/.test(entry.name)?[fs.readFileSync(target,'utf8')]:[];
});
const customerSource=readTree(customerRoot).join('\n');
const combined=[admin,html,css,defaults,adminApi,publicApi,migration,customerSource].join('\n');

for(const marker of [
  'Design & Text','Save Design & Text','Every Customer-Facing Text','Replace Every Logo or Symbol',
  'cc_customer_web_theme','copy_ar','copy_en','typography','colors','assets','theme-asset',
  'themeCopy','applyTheme','themeAsset','theme.type.baseSize','--font-heading','--font-body',
  'emptySearch','emptyCart','emptyOrders','emptyOffers','productPlaceholder'
])if(!combined.includes(marker))throw new Error(`Missing Customer Web theme marker: ${marker}`);

if(!/alter table public\.cc_customer_web_theme enable row level security;/i.test(migration))throw new Error('Theme table RLS is missing');
if(!/revoke all on table public\.cc_customer_web_theme from public, anon, authenticated;/i.test(migration))throw new Error('Theme table browser grants are not revoked');
if(!/role\s*!==\s*"Admin"/.test(adminApi))throw new Error('Admin role enforcement is missing');
if(!/THEME_ASSET_KEYS/.test(adminApi)||!/THEME_COLOR_KEYS/.test(adminApi))throw new Error('Theme input allowlists are missing');
if(!/version:\s*(?:4|5)/.test(publicApi))throw new Error('Public theme bootstrap version is missing');

const ar=(defaults.match(/"ar"\s*:\s*\{/g)||[]).length;
const textKeys=(defaults.match(/^\s+"[^"]+":/gm)||[]).length;
if(ar<1||textKeys<300)throw new Error(`Expected complete bilingual copy catalog, found ${textKeys} entries`);

console.log('PASS v10.78 Admin-managed Customer Web text, typography, colors, logos and icons.');
