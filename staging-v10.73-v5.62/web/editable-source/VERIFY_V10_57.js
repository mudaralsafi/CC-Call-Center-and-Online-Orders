// LIVE-ONLY HISTORICAL VERIFIER. Excluded from the Staging test command.
// It delegates to VERIFY_V10_48.js, which intentionally asserts historical Live identity.
const assert=require('assert');
const fs=require('fs');
const path=require('path');

require('./VERIFY_V10_48.js');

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
assert(!html.includes('data-page="orders"'), 'status navigation must not be mixed into the order workflow');
assert(html.includes('data-order-status="waiting"'));
assert(html.includes('data-order-status="active"'));
assert(html.includes('data-order-status="delivered"'));
assert(html.includes('data-order-status="cancelled"'));
assert(ui.includes("event.key === 'F2'"));
assert(ui.includes("event.key === 'F4'"));
assert(v9.includes('agentStatusRow'));
assert(v9.includes('agent-order-table'));
assert(css.includes('#complaintPage .complaint-grid'));
assert(css.includes('#menuPage .pos'));
assert(css.includes('#reviewPage .review-grid'));
assert(css.includes('#callApp .agent-order-table'));
assert(app.includes("const orderPages=['customer','menu','review']"));

console.log('PASS v10.57 call-center agent UI checks');
