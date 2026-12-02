// Design editing has moved to the customer site's own admin.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),vm=require('vm');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const html=read('index.html'),admin=read('customer_channel_admin.js'),app=read('app.js'),i18n=read('i18n.js');
const links=[...html.matchAll(/data-customer-admin-url="([^"]+)"/g)];
assert.deepEqual(links.map(([,url])=>url),[
  'https://city-center-customer-web-staging.netlify.app/admin',
  'https://city-center-customer-web-staging.netlify.app/admin/quick-settings',
]);
assert.ok(i18n.includes("'Design & Content':'التصميم والمحتوى'"));
assert.ok(i18n.includes("'Website Quick Settings':'الإعدادات السريعة للموقع'"));
assert.match(app,/function openStorefrontEditor\(shortcut=.*\)\{\s*if\(currentRole\(\)!=='Admin'\)return;[\s\S]*?window\.open\(shortcut\.dataset\.customerAdminUrl,'_blank','noopener,noreferrer'\)/);
assert.match(app,/openStorefrontEditor\(button\)/);
assert.ok(!/data-customer-channel-tab="(?:home|design)"/.test(html));
assert.ok(!/data-cc-(?:save-theme|upload-theme-asset|save-home-card|upload-home-card)/.test(admin));
assert.ok(html.includes('id="menuCatalog"')&&html.includes('id="editItemWebsite"'),'Online items must remain available in the unified Menu & Prices');
assert.ok(html.includes('id="modifierOnlineCatalog"') && html.includes('id="modifierWebsiteAssignments"'),'Online modifiers must remain available in Modifiers');
for(const tab of ['history','overview']){
  assert.ok(html.includes('data-customer-channel-tab="'+tab+'"'),tab+' must remain available');
}
for(const panel of ['branchWebsiteSettings','areaWebsiteSettings','deliveryChannelHost']){
  assert.ok(html.includes('id="'+panel+'"'),panel+' must remain available under Branches & Delivery');
}
// Website editing stays on its own site and the remaining settings tabs still resolve.
const context={window:{},document:{getElementById(){return null},addEventListener(){}},localStorage:{getItem(){return 'ar'}}};
vm.createContext(context);vm.runInContext(admin,context);
for(const tab of ['menu','modifiers','providers','history']){
  context.window.CCCustomerChannelAdmin.setTab(tab);
  assert.equal(context.window.CCCustomerChannelAdmin.getTab(),tab);
}
for(const tab of ['home','design']){
  context.window.CCCustomerChannelAdmin.setTab(tab);
  assert.equal(context.window.CCCustomerChannelAdmin.getTab(),'overview');
}
console.log('PASS both customer website editor shortcuts target Staging; operational pages and legacy-tab fallback remain safe.');
