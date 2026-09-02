// HISTORICAL LOCAL VERIFIER for the v10.59 snapshot; not a v10.73 release gate.
const assert=require('assert');
const fs=require('fs');
const path=require('path');

const root=__dirname;
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html');
const app=read('app.js');
const v9=read('v9_features.js');
const ui=read('agent_ui_v10_57.js');
const css=read('agent_ui_v10_57.css');
const i18n=read('i18n.js');

new Function(app);
new Function(v9);
new Function(ui);
new Function(i18n);

assert(html.includes('data-admin-ui-version="10.59"'));
assert(html.includes('agent_ui_v10_57.css?v=10.59.0'));
for(const asset of ['app.js','modifier_groups.js','area_import.js','menu_bulk.js','i18n.js','v9_features.js','agent_ui_v10_57.js']){
 assert(html.includes(`${asset}?v=10.59.0`),`${asset} cache version`);
}

for(const marker of ['callCenterNav','callBranchStatusPanel','dashboardNewOrder','dashboardComplaint','dashboardViewAllOrders','dashboardActiveKpi','dashboardDeliveredKpi','dashboardCancelledKpi','customerNextBar','toMenu','lastOrderInfo','vip','blacklist','searchProduct','categoryList','productGrid','cartLines','toReview','branchDashboardModal']){
 assert(html.includes(`id="${marker}"`),marker);
}

const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
const duplicateIds=ids.filter((id,index)=>ids.indexOf(id)!==index);
assert.deepStrictEqual([...new Set(duplicateIds)],[],'duplicate HTML ids');

assert(!html.includes('<h2>Branch Status</h2>'));
assert(html.includes('class="customer-page-actions"'));
assert(html.indexOf('id="toMenu"')<html.indexOf('id="customerPhoneCard"'),'next button belongs in the top action row');
assert(html.includes('class="customer-history-summary"'));
assert(html.includes('VIP Customer'));
assert(html.includes('placeholder="Search for an item"'));
assert(html.includes('id="toReview">Review Order'));

assert(css.includes('#callCenterNav .call-nav-button{border-color:#cfd8e5'));
assert(css.includes('grid-template-columns:repeat(6,minmax(0,1fr))!important'));
assert(css.includes('#dashboardPage .call-branch-tile{min-height:142px!important'));
assert(css.includes('#branchDashboardModal .dashboard-info-metric.extra-time strong'));
assert(css.includes('#customerPage .customer-flag-controls'));
assert(css.includes('#menuPage .product-btn .pname'));
assert(css.includes('#menuPage .cart-qty-control'));
assert(css.includes('#menuPage #categoryList'));

assert(app.includes("const review=$('toReview')"));
assert(app.includes('product-qty-badge'));
assert(app.includes('cart-qty-control'));
assert(app.includes("dashboardText('اتصال جهاز الفرع','Branch device connection')"));
assert(app.includes('window.confirm(message)'));
assert(v9.includes('dashboard-cancel-meta'));
assert(v9.includes("replace(/^ألغي بعد\\s*/,'تم الإلغاء بعد ')"));
assert(v9.includes("replace(/^تم خلال\\s*/,'تم التوصيل خلال ')"));
assert(i18n.includes("'Failed Deliveries':'تعذر التوصيل'"));
assert(i18n.includes("'Search for an item':'ابحث عن مادة'"));

console.log('PASS v10.59 consolidated call-center UI checks');
