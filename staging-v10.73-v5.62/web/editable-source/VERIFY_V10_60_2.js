// HISTORICAL LOCAL VERIFIER for the v10.60.2 snapshot; not a v10.73 release gate.
const assert=require('assert');
const fs=require('fs');
const path=require('path');

const root=__dirname;
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html');
const app=read('app.js');
const css=read('agent_ui_v10_57.css');
const v9=read('v9_features.js');
const agent=read('agent_ui_v10_57.js');

new Function(app);
new Function(v9);
new Function(agent);

assert(html.includes('data-admin-ui-version="10.60.2"'));
for(const asset of ['styles.css','dashboard_v10_56.css','agent_ui_v10_57.css','app.js','modifier_groups.js','area_import.js','menu_bulk.js','i18n.js','v9_features.js','agent_ui_v10_57.js']){
  assert(html.includes(`${asset}?v=10.60.2`),`${asset} cache version`);
}

const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
const duplicateIds=ids.filter((id,index)=>ids.indexOf(id)!==index);
assert.deepStrictEqual([...new Set(duplicateIds)],[],'duplicate HTML ids');

assert(!html.includes('class="page-head pos-page-head"'),'redundant POS heading row removed');
assert(!html.includes('id="menuSummary"'),'POS summary row removed');
assert(!html.includes('id="backCustomer"'),'standalone customer back button removed');
assert(app.includes("if($('backCustomer'))$('backCustomer').onclick"),'removed back button remains safely optional');
assert(app.includes("const el=$('menuSummary');if(!el"),'removed menu summary remains safely optional');

assert(app.includes('validPhone=s=>/^07\\d{9}$/.test(phoneNorm(s))'),'strict 07XXXXXXXXX validation');
assert(app.includes('phoneFormatMessage'),'single localized phone format message');
assert(app.includes('phoneRemainingMessage'),'localized remaining-digit message');
assert(app.includes("issue&&issue.focus!=='phone'"),'no duplicate top phone warning');
assert(css.includes('#customerPage .phone-suggestions{'),'phone suggestions retained');
assert(css.includes('position:relative;'),'phone suggestions stay in normal flow');

assert(css.includes('grid-template-columns:minmax(0,1.25fr) minmax(300px,.75fr)'),'last order receives more space');
for(const marker of ['customer-last-order-title','customer-last-order-number','customer-last-order-date','customer-last-order-favorite']){
  assert(app.includes(marker),marker);
  assert(css.includes(marker),`${marker} styling`);
}

assert(!app.includes('product-add-label'),'Add label removed from product cards');
assert(app.includes('<span class="product-btn-footer"><span class="price">'),'price footer remains');
assert(css.includes('min-height:118px!important'),'product cards compacted');
assert(css.includes('font-size:max(22px,1.2em)'),'product names enlarged by 20 percent');
assert(css.includes('justify-content:center'),'product names centered');
assert(app.includes("requiredModifierGroups(i)"),'modifier behavior retained');
assert(app.includes("itemAvailable(i,liveBranch)"),'availability behavior retained');

assert(app.includes('dashboard-connection-detail'),'connection detail hierarchy');
assert(app.includes("alerts ${hasAlerts?'':'empty'}"),'empty alerts compact state');
assert(css.includes('html[dir="rtl"] #branchDashboardModal .dashboard-duration-value{direction:rtl}'),'Arabic duration order');
assert(css.includes('font-size:38px'),'extra time enlarged');
assert(css.includes('.dashboard-info-section.alerts.empty'),'empty alerts compacted');

assert(v9.includes("document.body.classList.add('order-details-open')"));
assert(v9.includes("document.body.classList.remove('order-details-open')"));

console.log('PASS v10.60.2 six-fix regression checks');
