// HISTORICAL LOCAL VERIFIER for the v10.58 snapshot; not a v10.73 release gate.
const assert=require('assert');
const fs=require('fs');
const path=require('path');

const root=__dirname;
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const v9=fs.readFileSync(path.join(root,'v9_features.js'),'utf8');
const ui=fs.readFileSync(path.join(root,'agent_ui_v10_57.js'),'utf8');
const css=fs.readFileSync(path.join(root,'agent_ui_v10_57.css'),'utf8');

new Function(app);
new Function(v9);
new Function(ui);

for(const marker of ['callCenterNav','orderStepper','orderStatusTabs','complaintProgress','dashboardPage','customerPage','menuPage','reviewPage','ordersPage','deliveredOrdersPage','cancelledOrdersPage','complaintPage'])assert(html.includes(`id="${marker}"`),marker);
assert(!html.includes('data-page="orders"'),'status navigation must remain separate from the order workflow');
assert(ui.includes("event.key === 'F2'"));
assert(ui.includes("event.key === 'F4'"));
assert(v9.includes('agentStatusRow'));
assert(app.includes("const orderPages=['customer','menu','review']"));

assert(html.includes('data-admin-ui-version="10.58"'));
assert(html.includes('class="call-center-nav hidden" id="callCenterNav"'));
assert(html.indexOf('id="callCenterNav"') < html.indexOf('<main>'), 'call-center navigation must live in the global header');
assert.strictEqual((html.match(/id="callCenterNav"/g)||[]).length,1,'navigation must exist exactly once');
assert(ui.includes('syncHeaderNavigation'));
assert(ui.includes("document.body.classList.toggle('call-center-header-nav', visible)"));
assert(css.includes('grid-template-areas:"controls navigation brand"'));
assert(css.includes('#callCenterNav{grid-area:navigation'));
assert(css.includes('align-items:center;gap:10px;margin:0;padding:6px 8px'));
assert(!css.includes('#callApp .call-center-nav{display:flex'), 'old separate page navigation style must be removed');

console.log('PASS v10.58 single-row header navigation checks');
