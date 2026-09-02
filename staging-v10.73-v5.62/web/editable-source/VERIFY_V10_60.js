// HISTORICAL LOCAL VERIFIER for the v10.60.1 snapshot; not a v10.73 release gate.
const assert=require('assert');
const fs=require('fs');
const path=require('path');

const root=__dirname;
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html');
const app=read('app.js');
const css=read('agent_ui_v10_57.css');
const v9=read('v9_features.js');

new Function(app);
new Function(v9);

assert(html.includes('data-admin-ui-version="10.60.1"'));
for(const asset of ['styles.css','dashboard_v10_56.css','agent_ui_v10_57.css','app.js','modifier_groups.js','area_import.js','menu_bulk.js','i18n.js','v9_features.js','agent_ui_v10_57.js']){
 assert(html.includes(`${asset}?v=10.60.1`),`${asset} cache version`);
}

for(const marker of ['menuPage','searchProduct','posBranchChip','categoryList','posCategoryTitle','itemCount','productGrid','cartLines','qtyTotal','subtotal','generalNotes','toReview']){
 assert(html.includes(`id="${marker}"`),marker);
}

const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
const duplicateIds=ids.filter((id,index)=>ids.indexOf(id)!==index);
assert.deepStrictEqual([...new Set(duplicateIds)],[],'duplicate HTML ids');

assert(html.includes('class="categories pos-category-strip"'));
assert(!html.includes('<aside class="categories"><div class="panel-title">Categories</div>'));
assert(html.indexOf('id="searchProduct"')<html.indexOf('id="categoryList"'));
assert(html.indexOf('id="categoryList"')<html.indexOf('id="productGrid"'));
assert(css.includes('grid-template-columns:repeat(8,minmax(0,1fr))'));
assert(css.includes('grid-template-columns:repeat(3,minmax(0,1fr))'));
assert(css.includes('#menuPage .product-btn-footer'));
assert(css.includes('#menuPage .cart-lines{flex:1;min-height:0;overflow:auto'));
assert(app.includes("dashboardText('نتائج البحث','Search results')"));
assert(app.includes('product-btn-footer'));
assert(app.includes('requiredModifierGroups(i)'));
assert(app.includes('itemAvailable(i,liveBranch)'));
assert(app.includes('product-qty-badge'));
assert(app.includes('cart-qty-control'));
assert(html.includes('maxlength="11" pattern="07[0-9]{9}"'));
assert(!html.includes('<small>Priority customer</small>'));
assert(!html.includes('<small>Restricted customer</small>'));
assert(html.includes('class="customer-flag-icon"'));
assert(app.includes("validPhone=s=>/^07\\d{9}$/.test(phoneNorm(s))"));
assert(app.includes("if(!validPhone(p))return{message:'Enter exactly 11 digits in the format 07XXXXXXXXX.'"));
assert(css.includes('#customerPage .phone-suggestions{'));
assert(css.includes('position:relative;'));
assert(css.includes('#orderDetailsModal{z-index:5200}'));
assert(v9.includes("document.body.classList.add('order-details-open')"));
assert(v9.includes("document.body.classList.remove('order-details-open')"));

console.log('PASS v10.60.1 ordering and customer-page checks');
