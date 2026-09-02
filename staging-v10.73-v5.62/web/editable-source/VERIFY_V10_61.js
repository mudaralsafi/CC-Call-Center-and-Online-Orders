// HISTORICAL LOCAL VERIFIER for the v10.61 snapshot; not a v10.73 release gate.
const assert=require('assert');
const fs=require('fs');
const path=require('path');

const root=__dirname;
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html');
const app=read('app.js');
const css=read('agent_ui_v10_57.css');
const i18n=read('i18n.js');
const v9=read('v9_features.js');
const agent=read('agent_ui_v10_57.js');

new Function(app);
new Function(i18n);
new Function(v9);
new Function(agent);

assert(html.includes('data-admin-ui-version="10.61.0"'));
for(const asset of ['styles.css','dashboard_v10_56.css','agent_ui_v10_57.css','app.js','modifier_groups.js','area_import.js','menu_bulk.js','i18n.js','v9_features.js','agent_ui_v10_57.js']){
  assert(html.includes(`${asset}?v=10.61.0`),`${asset} cache version`);
}

const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
const duplicateIds=ids.filter((id,index)=>ids.indexOf(id)!==index);
assert.deepStrictEqual([...new Set(duplicateIds)],[],'duplicate HTML ids');

assert(html.includes('<label>Customer Phone Number</label>'),'clear complaint phone label');
assert(i18n.includes("'Customer Phone Number':'رقم هاتف الزبون'"),'Arabic complaint phone label');
assert(!html.includes('Enter a customer phone number first.'),'initial complaint helper removed');
assert(!app.includes("root.innerHTML='<div class=\"helper\">Enter a customer phone number first.</div>'"),'runtime complaint helper removed');
assert(app.includes("if(!state.complaintCustomerPhone){root.innerHTML='';return}"),'empty complaint state remains stable');

assert(!html.includes('id="repeatLast"'),'repeat-last option removed');
assert(app.includes("if($('repeatLast'))$('repeatLast').onclick=repeatLast"),'repeat-last binding safely optional');

assert(css.includes('grid-template-areas:"customer orders details submit"'),'four complaint columns');
assert(css.includes('#complaintPage .complaint-submit-column{position:static;top:auto}'),'complaint columns align equally');
assert(css.includes('#menuPage .pos-catalog .product-grid{\n grid-template-columns:repeat(4,minmax(0,1fr));'),'four POS item columns');

assert(css.includes('#customerPage .customer-key-metrics{\n grid-template-columns:repeat(4,minmax(0,1fr));'),'four customer metric columns');
assert(css.includes('body #customerPage .customer-history-summary'),'customer summary final specificity');
assert(css.includes('grid-template-columns:repeat(3,minmax(0,1fr))'),'balanced last-order and flag cards');
assert(css.includes('#customerPage .customer-flag-controls{display:contents}'),'flag cards share the customer summary row');
assert(css.includes('#customerPage .address-workspace{\n grid-template-columns:repeat(2,minmax(0,1fr));'),'balanced address workspace');
assert(app.includes('orderPlacedNumericDate'),'clear numeric last-order date');
assert(app.includes("$('metricSpend').setAttribute('dir','ltr')"),'stable lifetime-spend direction');

console.log('PASS v10.61 new-fix-list regression checks');
