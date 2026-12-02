// Real built React app, IndexedDB, refresh and dialogs. All remote traffic intercepted.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.CC_PLAYWRIGHT_MODULE || '@playwright/test');
const root=path.resolve(import.meta.dirname,'..'), dist=path.join(root,'dist');
const staff=path.resolve(root,'../web/editable-source');
const server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost'),isStaff=url.pathname.startsWith('/staff/');
  const base=isStaff?staff:dist, file=path.resolve(base,'.'+(isStaff?url.pathname.slice(6):url.pathname));
  if(file!==base&&!file.startsWith(base+path.sep)){res.writeHead(404).end();return;}
  try {
    if(isStaff&&url.pathname==='/staff/dialog-test') {
      const html=(await fs.readFile(path.join(staff,'index.html'),'utf8')).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace('<head>','<head><base href="/staff/">').replace('</body>','<script src="i18n.js"></script></body>');
      res.setHeader('Content-Type','text/html');res.end(html);return;
    }
    if(!(await fs.stat(file)).isFile())throw new Error();
    const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};
    res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file));
  }catch{res.setHeader('Content-Type','text/html');res.end(await fs.readFile(path.join(dist,'index.html')));}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const exe=process.env.CC_BROWSER_EXE||(process.platform==='win32'?'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe':undefined);
const browser=await chromium.launch(exe?{executablePath:exe,headless:true,ignoreDefaultArgs:['--headless=old'],args:['--headless=new']}:{headless:true});
const sent=[],orders=new Map();let loseResponse=true;
let extraHistory=[];
let acceptingOrders=true;
let trackingRequests=0, trackingOffline=false;
const complaints=[];let loseComplaintResponse=true;
let unavailableOnQuote='', unavailableOnSubmit='';
let deliveryUnavailable=false;
let addressCheck;
let quoteRequests=0;
let profilePause;
let customer={id:'qa-customer',firstName:'QA',lastName:'Customer',phone:'07701234567',canOrder:true};
const addresses=[
  {id:'qa-address',area:'QA',street:'QA',details:'',city:'Baghdad',label:'QA'},
  {id:'qa-address-other',area:'QA2',street:'Other street',details:'',city:'Baghdad',label:'Other address'},
];
const bootstrap={categories:[{id:'qa-cat',name_ar:'اختبار',name_en:'Test'}],items:[{id:'qa-meal',sku:'QA-1',category_id:'qa-cat',name_ar:'وجبة اختبار',name_en:'QA meal',price:5000}],modifierGroups:[{id:'qa-group',item_id:'qa-meal',name_ar:'اختيارات',name_en:'Choices',min_select:4,max_select:4}],modifierOptions:[{id:'salad',group_id:'qa-group',name_ar:'سلطة',name_en:'Salad',price_delta:0,repeatable:true,max_quantity:4},{id:'hummus',group_id:'qa-group',name_ar:'حمص',name_en:'Hummus',price_delta:0,repeatable:true,max_quantity:1}],areas:[{id:'qa-area',area:'QA',name_ar:'اختبار',name_en:'QA',delivery_fee:1000},{id:'qa-area-other',area:'QA2',name_ar:'منطقة أخرى',name_en:'Other QA area',delivery_fee:2000}],settings:{default_min_order:0},paymentMethods:['cash'],services:['delivery']};
bootstrap.branches=[
  {legacy_name:'Test branch',name_ar:'فرع الاختبار',support_phone:'+12025550101'},
  {legacy_name:'Alternate branch',name_ar:'الفرع البديل',support_phone:'+12025550102'},
  {legacy_name:'Unlisted phone',name_ar:'فرع بدون رقم',support_phone:null},
];
const context=await browser.newContext({viewport:{width:430,height:900},deviceScaleFactor:2});
context.setDefaultTimeout(8000);
const mockCustomer=async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.hostname==='127.0.0.1')return route.continue();
  if(url.hostname!=='crtaidddnnybksaupidx.supabase.co')return route.abort();
  const action=url.pathname.split('/').pop();let data={};
  if(action==='track'){
    trackingRequests++;
    if(trackingOffline)return route.abort();
    assert.ok(JSON.parse(req.postData()).orderNo,'Tracking reads one identified order');
  }
  if(action==='city-center-customer-public-api')data=bootstrap;
  else if(action==='ordering-status')data={acceptingOrders};
  else if(action==='otp'){
    assert.deepEqual(req.postDataJSON(),{phone:'+9647701234567',create_user:true});
    data={};
  }
  else if(action==='verify'){
    const body=req.postDataJSON();
    assert.deepEqual({phone:body.phone,type:body.type},{phone:'+9647701234567',type:'sms'});
    if(body.token!=='314159')return route.fulfill({status:403,json:{error_code:'otp_expired'}});
    data={access_token:'fixture-only',refresh_token:'fixture-refresh',
      expires_at:Date.now()/1000+3600,user:{id:'newly-signed-in',phone:body.phone}};
  }
  else if(action==='profile'){
    await profilePause;
    data={customer,addresses};
  }
  else if(action==='profile-update'){
    const {firstName,lastName}=JSON.parse(req.postData());
    customer={...customer,firstName,lastName};data={customer};
  }
  else if(action==='orders')data={orders:[...orders.values(),...extraHistory]};
  else if(action==='track')data={order:[...orders.values()][0]};
  else if(action==='delivery-availability'){
    const {addressId}=JSON.parse(req.postData());
    const availability=addressCheck ? await addressCheck(addressId) : {available:!deliveryUnavailable,eta:55};
    if(!availability)return route.abort();
    data={availability};
  }
  else if(action==='complaint-submit'){
    complaints.push(JSON.parse(req.postData()));
    if(loseComplaintResponse){loseComplaintResponse=false;return route.abort();}
    data={reference:'CP-42'};
  }
  else if(action==='quote'){
    if(!acceptingOrders)return route.fulfill({status:409,contentType:'application/json',body:'{"error":"Delivery channel is disabled"}'});
    quoteRequests++;
    if(deliveryUnavailable)return route.fulfill({status:409,contentType:'application/json',body:'{"error":"No customer-web branch is available"}'});
    if(unavailableOnQuote)return route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:unavailableOnQuote})});
    data={quote:{subtotal:5000,deliveryFee:1000,discount:0,finalTotal:6000,branch:'QA',eta:30}};
  }
  else if(action==='create-order'){
    if(unavailableOnSubmit)return route.fulfill({status:422,contentType:'application/json',body:JSON.stringify({error:unavailableOnSubmit})});
    const payload=JSON.parse(req.postData());sent.push(payload);
    if(!acceptingOrders&&!orders.has(payload.clientRequestId))return route.fulfill({status:422,contentType:'application/json',body:'{"error":"Delivery channel is disabled"}'});
    if(!orders.has(payload.clientRequestId))orders.set(payload.clientRequestId,{
      orderNo:12345,status:'waiting',finalTotal:6000,eta:55,
      address:{area:'Original delivery area',street:'Original delivery street',phone:'07701234567'},
      items:payload.items.map(item=>({...item,modifiers:[...new Set(item.optionIds)].map(optionId=>({
        optionId,name:{salad:'سلطة لهانة',hummus:'حمص'}[optionId],
        quantity:item.optionIds.filter(chosen=>chosen===optionId).length,
      }))})),
    });
    if(loseResponse){loseResponse=false;return route.abort();}
    data={order:orders.get(payload.clientRequestId)};
  }else return route.fulfill({status:401,contentType:'application/json',body:'{"error":"Fixture only"}'});
  return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
};
await context.route('**/*',mockCustomer);
await context.addInitScript(()=>{
  localStorage.setItem('cc.customer.session.v1',JSON.stringify({access_token:'fixture-only',expires_at:Date.now()/1000+3600,user:{id:'qa-user'}}));
});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.clock.install();
const el=id=>page.locator('[data-cc-element="'+id+'"]');
const reviewScreens=process.env.CC_COMPLAINT_REVIEW_DIR;
async function capture(name,target=page){
  if(reviewScreens){
    await target.evaluate(()=>document.fonts.ready);
    await target.screenshot({path:path.join(reviewScreens,name+'.png'),fullPage:true,animations:'disabled'});
  }
}
async function runScenarios() {
  await page.goto(base+'/menu?lang=ar');await el('menu.button.041').click();
  await el('item.button.043').nth(1).click();
  await el('item.button.043').nth(1).click(); // Its single portion still counts as one choice.
  for(let i=0;i<4;i++)await el('item.button.043').nth(0).click(); // The fourth attempt exceeds the group cap.
  await el('item.textarea.048').fill('No salt');
  await el('item.button.059').click();
  await el('shared.button.004').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:qa-user')));
  assert.deepEqual(saved.cart[0].optionIds,['salad','salad','salad','hummus']);assert.equal(saved.cart[0].note,'No salt');
  assert.equal(saved.cart[0].notes[0], '3 × سلطة، 1 × حمص');
  assert.equal(await el('cart.div.015').evaluate(element=>getComputedStyle(element).display),'block');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true,'Filled cart fits the mobile viewport');
  const notice=page.getByTestId('delivery-notice');
  await el('cart.span.007').filter({hasText:/55 دقيقة/}).waitFor();
  assert.equal(quoteRequests,0,'Checking an address never requests an order quote');
  await el('cart.button.020').click();
  await page.getByRole('heading', { name: 'قائمة الطعام', exact: true }).waitFor();
  assert.equal(await notice.getAttribute('data-visible'), 'false', 'The menu does not repeat the delivery estimate');
  await page.goto(base+'/?lang=ar');
  await el('menu.span.022').filter({hasText:'55'}).waitFor();
  let releaseFirst, primaryStarted, primaryResponse;
  const primaryInFlight=new Promise(resolve=>{primaryStarted=resolve;});
  const primaryDelayed=new Promise(resolve=>{releaseFirst=resolve;});
  addressCheck=async addressId=>{
    if(addressId==='qa-address'){
      primaryStarted();
      await primaryDelayed;
      return {available:true,eta:99};
    }
    return {available:false};
  };
  await el('menu.button.013').click();
  await page.getByRole('dialog').locator('.cc-sheet-address-select').first().click();
  await primaryInFlight;
  primaryResponse=page.waitForResponse(async response=>
    response.url().endsWith('/delivery-availability') && (await response.json()).availability?.eta===99);
  await el('menu.button.013').click();
  await page.getByRole('dialog').getByRole('button',{name:/Other address/}).first().click();
  await notice.getByText('التوصيل غير متاح حالياً لهذه المنطقة.').waitFor();
  releaseFirst();
  await primaryResponse;
  await el('shared.button.004').click();
  assert.equal(await el('cart.button.088').isDisabled(),true);
  assert.doesNotMatch(await el('cart.span.007').innerText(), /99 دقيقة/);
  assert.equal(await page.getByText(/3 × سلطة/).count(),1);
  addressCheck=()=>null;
  await notice.getByRole('button',{name:'إعادة التحقق'}).click();
  await notice.getByText('تعذر التحقق من توفر التوصيل.').waitFor();
  assert.equal(await el('cart.button.088').isEnabled(),true,'A failed precheck still allows the authoritative quote');
  addressCheck=()=>({available:true,eta:62});
  await notice.getByRole('button',{name:'إعادة التحقق'}).click();
  await el('cart.span.007').filter({hasText:'62 دقيقة'}).waitFor();
  assert.equal(quoteRequests,0);
  await page.goto(base+'/?lang=ar');
  addressCheck=()=>({available:false});
  await el('menu.button.013').click();
  await page.getByRole('dialog').locator('.cc-sheet-address-select').last().click();
  await notice.getByText('التوصيل غير متاح حالياً لهذه المنطقة.').waitFor();
  addressCheck=undefined;
  await el('menu.button.013').click();
  await page.getByRole('dialog').locator('.cc-sheet-address-select').first().click();
  await page.goto(base+'/cart?lang=ar');
  console.log('PASS: signed-in customer sees ETA before checkout, unavailable address retains cart, stale and failed checks recover, and Arabic status is translated');
  let resumeProfile;
  profilePause=new Promise(resolve=>{resumeProfile=resolve});
  try {
    await page.reload();await el('cart.button.088').waitFor();
    assert.equal(await el('cart.button.088').isDisabled(),true,'Checkout waits for the saved address after refresh');
  } finally {
    resumeProfile();
    profilePause=undefined;
  }
  assert.match(await page.locator('body').innerText(),/3 × سلطة/);
  const pauseNotice=page.locator('.cc-ordering-paused');
  const pulse=()=>page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  const readCart=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:qa-user')));
  acceptingOrders=false;
  await pulse();await pauseNotice.filter({hasText:'الطلبات أونلاين متوقفة مؤقتاً'}).waitFor();
  assert.equal(await el('cart.button.088').isDisabled(),true);
  assert.deepEqual(await readCart(),saved);
  await page.goto(base+'/menu?lang=ar');
  await pauseNotice.filter({hasText:'الطلبات أونلاين متوقفة مؤقتاً'}).waitFor();
  await el('menu.button.041').waitFor();
  await page.goto(base+'/cart?lang=ar');await pauseNotice.waitFor();
  assert.deepEqual(await readCart(),saved);
  acceptingOrders=true;
  await pulse();await pauseNotice.waitFor({state:'hidden'});
  await el('cart.button.088').click();await page.waitForURL('**/checkout');
  acceptingOrders=false;
  await pulse();await page.waitForURL('**/cart');await pauseNotice.waitFor();
  assert.equal(await el('cart.button.088').isDisabled(),true);
  assert.equal(sent.length,0);
  assert.deepEqual(await readCart(),saved);
  acceptingOrders=true;
  await pulse();await pauseNotice.waitFor({state:'hidden'});
  console.log('PASS: online ordering pause preserves the cart across reload and checkout resumes with the same details');
  await el('cart.button.088').click();
  assert.match(await el('checkout.div.010').innerText(),/\b30\b/);
  await el('checkout.button.058').click();
  await page.getByTestId('pending-order').getByRole('button').waitFor({state:'visible'});
  await page.waitForFunction(()=>!document.querySelector('[data-testid="pending-order"] button').disabled);
  assert.equal(sent.length, 1, 'Only one submission was sent before the retry');
  assert.equal(orders.size, 1, 'The server saved the order before the confirmation was lost');
  acceptingOrders=false;
  trackingOffline=true;
  await page.reload();await pauseNotice.waitFor();await page.getByTestId('pending-order').getByRole('button').click();
  await page.waitForURL('**/order-confirmed');
  acceptingOrders=true;
  await pulse();
  assert.match(await el('confirmation.div.008').innerText(),/\b55\b/);
  const originalLine=el('confirmation.div.018').filter({hasText:'وجبة اختبار'});
  await originalLine.getByRole('listitem').filter({hasText:'3 × سلطة لهانة'}).waitFor();
  await originalLine.getByRole('listitem').filter({hasText:'1 × حمص'}).waitFor();
  await originalLine.getByText('ملاحظة: No salt',{exact:true}).waitFor();
  await el('confirmation.div.014').getByText('Original delivery area',{exact:false}).waitFor();
  const originalProfileStreet=addresses[0].street;
  addresses[0].street='Updated profile street';
  const updatedProfile=page.waitForResponse(response=>response.url().endsWith('/profile'));
  await page.reload();
  await (await updatedProfile).finished();
  assert.match(await el('confirmation.div.008').innerText(),/\b55\b/);
  await originalLine.getByRole('listitem').filter({hasText:'3 × سلطة لهانة'}).waitFor();
  await originalLine.getByText('ملاحظة: No salt',{exact:true}).waitFor();
  assert.match(await el('confirmation.div.014').innerText(),/Original delivery street/);
  assert.doesNotMatch(await el('confirmation.div.014').innerText(),/Updated profile street/);
  addresses[0].street=originalProfileStreet;
  trackingOffline=false;
  await page.evaluate(() => history.replaceState({ ...history.state, scope: 'another-customer' }, ''));
  await page.reload();
  assert.equal(await el('confirmation.div.008').count(),0);
  assert.equal(await el('confirmation.div.014').count(),0);
  assert.equal(orders.size,1);assert.equal(sent.length,2);assert.deepEqual(sent[0],sent[1]);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:qa-user')).cart.length),0);
  console.log('PASS: cart/options/notes survive refresh; lost response retries one identical order after refresh');
  if (process.argv.includes('--checkout-recovery')) {
    assert.deepEqual(errors, []);
    return;
  }
  const tracked=[...orders.values()][0];
  const currentStatus=page.getByTestId('confirmed-order-status');
  await page.evaluate(orderNo=>{
    const entry=history.state;
    if(entry?.orderTracking?.no!==orderNo)throw new Error('Tracking must remember the order created by checkout');
    if(entry.scope && entry.scope!==entry.orderTracking.scope) {
      history.replaceState({...entry,scope:entry.orderTracking.scope},'');
    }
  },String(tracked.orderNo));
  const trackingStarted=page.waitForResponse(response=>response.url().endsWith('/track'));
  await page.reload();
  await currentStatus.filter({hasText:'بانتظار قبول الفرع'}).waitFor({state:'attached'});
  await (await trackingStarted).finished();
  await el('confirmation.button.020').click();
  await el('orders.div.009').getByRole('status').filter({hasText:'بانتظار قبول الفرع'}).waitFor();
  tracked.deliveryDelayed=true;
  tracked.eta=null;
  tracked.stateUpdatedAt=new Date(Date.now()+1000).toISOString();
  await page.clock.fastForward(16_000);
  const historyOrder=el('orders.div.005');
  await historyOrder.getByRole('status').filter({hasText:'تأخر طلبك.'}).waitFor();
  assert.equal(await historyOrder.getByText(/الوصول المتوقع/).count(),0);
  trackingOffline=true;
  await page.goBack();
  await currentStatus.filter({hasText:'تأخر طلبك.'}).waitFor();
  assert.equal(await el('confirmation.div.008').count(),0);
  await page.reload();
  await currentStatus.filter({hasText:'تأخر طلبك.'}).waitFor();
  await page.getByText('تعذّر تحديث حالة الطلب. نعرض آخر تحديث متاح.').waitFor();
  assert.equal(await el('confirmation.div.008').count(),0,'A delayed order must not restore its original ETA after refresh');
  trackingOffline=false;
  tracked.deliveryDelayed=false;
  tracked.eta=64;
  tracked.stateUpdatedAt=new Date(Date.now()+2000).toISOString();
  tracked.expectedAt=new Date(await page.evaluate(()=>Date.now())+62*60_000-10_000).toISOString();
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await el('confirmation.div.008').filter({hasText:'62'}).waitFor();
  assert.equal(await currentStatus.textContent(),'بانتظار قبول الفرع');
  assert.equal(orders.size,1,'A branch reassignment updates the original confirmation');
  tracked.status='accepted';
  const originalItems=tracked.items;
  tracked.items=[{
    sku:'QA-revised',name:'Branch replacement',qty:2,note:'بدون ملح',
    modifiers:[{optionId:'hummus',name:'حمص',quantity:2},{name:'بدون بصل',quantity:1}],
  },{name:'Side dish',qty:1,note:'Serve separately'}];
  await page.clock.fastForward(16_000);
  await currentStatus.filter({hasText:'قيد التحضير'}).waitFor({state:'attached'});
  const replacement=el('confirmation.div.018').filter({hasText:'2× Branch replacement'});
  await replacement.getByRole('listitem').filter({hasText:'2 × حمص'}).waitFor();
  await replacement.getByText('ملاحظة: بدون ملح',{exact:true}).waitFor();
  await el('confirmation.div.018').filter({hasText:'Side dish'}).getByText('ملاحظة: Serve separately',{exact:true}).waitFor();
  assert.equal(await replacement.getByText('Serve separately',{exact:false}).count(),0);
  assert.equal(await replacement.getByText('سلطة لهانة',{exact:false}).count(),0);
  assert.equal(await el('confirmation.div.018').filter({hasText:'وجبة اختبار'}).count(),0);
  trackingOffline=true;
  await page.reload();
  await replacement.getByRole('listitem').filter({hasText:'2 × حمص'}).waitFor();
  await replacement.getByText('ملاحظة: بدون ملح',{exact:true}).waitFor();
  assert.match(await el('confirmation.div.014').innerText(),/Original delivery street/);
  tracked.items=originalItems;
  await page.clock.fastForward(16_000);
  await page.getByText('تعذّر تحديث حالة الطلب. نعرض آخر تحديث متاح.').waitFor();
  assert.equal(await currentStatus.textContent(),'قيد التحضير');
  trackingOffline=false;
  tracked.expectedAt=new Date(await page.evaluate(()=>Date.now())+10_000).toISOString();
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await el('confirmation.div.008').filter({hasText:'1 دقيقة'}).waitFor();
  trackingOffline=true;
  const trackedBeforeDeadline=trackingRequests;
  await page.clock.fastForward(11_000);
  await page.getByRole('status').filter({hasText:'طلبك متأخر عن الوقت المتوقع.'}).waitFor();
  assert.equal(trackingRequests,trackedBeforeDeadline,'The local clock shows overdue before the next server poll');
  assert.equal(await currentStatus.textContent(),'قيد التحضير');
  assert.equal(await el('confirmation.div.008').count(),0);
  await page.getByRole('button',{name:'تواصل مع الدعم',exact:true}).waitFor();
  trackingOffline=false;
  tracked.expectedAt=new Date(await page.evaluate(()=>Date.now())+9*60_000-10_000).toISOString();
  tracked.status='dispatched';
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await currentStatus.filter({hasText:'خرج للتوصيل'}).waitFor({state:'attached'});
  await el('confirmation.div.008').filter({hasText:'9 دقيقة'}).waitFor();
  assert.equal(await page.getByText('طلبك متأخر عن الوقت المتوقع.').count(),0);
  assert.equal(await page.getByRole('button',{name:'تواصل مع الدعم',exact:true}).count(),0);
  tracked.status='delivered';
  await page.clock.fastForward(16_000);
  await currentStatus.filter({hasText:'تم التوصيل'}).waitFor({state:'attached'});
  assert.equal(await page.locator('.cc-confirmation-steps [aria-current="step"]').textContent(),'✓تم التوصيل');
  const stopped=trackingRequests;
  await page.clock.fastForward(45_000);
  assert.equal(trackingRequests,stopped,'Polling stops after delivery');
  trackingOffline=true;
  await page.reload();
  await currentStatus.filter({hasText:'تم التوصيل'}).waitFor({state:'attached'});
  assert.equal(await el('confirmation.div.008').count(),0,'Completed orders do not show an arrival estimate');
  await page.getByText('تعذّر تحديث حالة الطلب. نعرض آخر تحديث متاح.').waitFor();
  trackingOffline=false;
  tracked.status='accepted';
  tracked.expectedAt=new Date(await page.evaluate(()=>Date.now())+42*60_000-10_000).toISOString();
  await el('confirmation.button.020').click();
  await el('orders.div.009').getByRole('status').filter({hasText:'تم قبول الطلب'}).waitFor();
  await el('orders.div.005').getByText(/الوصول المتوقع · 42 دقيقة/).waitFor();
  tracked.expectedAt=new Date(await page.evaluate(()=>Date.now())-1000).toISOString();
  await page.clock.fastForward(16_000);
  await historyOrder.getByRole('status').filter({hasText:'طلبك متأخر عن الوقت المتوقع.'}).waitFor();
  await historyOrder.getByRole('status').filter({hasText:'تم قبول الطلب'}).waitFor();
  assert.equal(await historyOrder.getByText(/الوصول المتوقع/).count(),0);
  await historyOrder.getByRole('button',{name:'تواصل مع الدعم',exact:true}).click();
  await page.getByTestId('complaint-linked-order').filter({hasText:'CC-12345'}).waitFor();
  tracked.status='cancelled';
  await page.goBack();
  await el('orders.div.009').getByRole('status').filter({hasText:'تم إلغاء الطلب'}).waitFor();
  assert.equal(await el('orders.div.005').getByText(/الوصول المتوقع/).count(),0);
  await page.getByRole('button',{name:'تواصل مع الدعم',exact:true}).waitFor();
  tracked.status='failed';
  await page.goBack();
  await currentStatus.filter({hasText:'تعذّر التوصيل'}).waitFor({state:'attached'});
  assert.equal(await page.locator('.cc-confirmation-steps').count(),0);
  assert.equal(await el('confirmation.div.008').count(),0);
  await page.getByRole('button',{name:'تواصل مع الدعم',exact:true}).click();
  await page.waitForURL('**/account/complaints');
  await page.getByTestId('complaint-linked-order').filter({hasText:'CC-12345'}).waitFor();
  await page.reload();
  await page.getByTestId('complaint-linked-order').filter({hasText:'CC-12345'}).waitFor();
  await page.evaluate(()=>{
    const entry=history.state;
    history.replaceState({...entry,complaintOrder:{...entry.complaintOrder,scope:'other-account'}},'');
  });
  await page.reload();
  await page.getByRole('button',{name:'أخرى',exact:true}).waitFor();
  assert.equal(await page.getByTestId('complaint-linked-order').count(),0);
  await page.goto(base+'/orders?lang=ar');
  await el('orders.div.009').getByRole('status').filter({hasText:'تعذر التوصيل'}).waitFor();
  tracked.status='accepted';
  await page.reload();
  await historyOrder.getByRole('status').filter({hasText:'طلبك متأخر عن الوقت المتوقع.'}).waitFor();
  tracked.status='waiting';
  tracked.deliveryDelayed=true;
  tracked.eta=null;
  await page.reload();
  await el('orders.div.009').getByRole('status').filter({hasText:'تأخر طلبك.'}).waitFor();
  assert.equal(await historyOrder.getByText(/الوصول المتوقع/).count(),0);
  tracked.deliveryDelayed=false;
  tracked.eta=64;
  console.log('PASS: a delay hides the old ETA on both screens, survives an offline refresh and clears when a new ETA arrives');
  console.log('PASS: overdue orders show linked support on both screens and Confirmation refreshes items and keeps the saved address');
  console.log('PASS: tracking advances on both screens, recovers from a dropped connection, stops after delivery and offers support for terminal failures');
  tracked.status='accepted';
  tracked.expectedAt=null;
  tracked.createdAt='2026-12-02T09:00:00Z';
  tracked.acceptedAt='2026-12-02T09:03:00Z';
  tracked.branch='Test branch';
  orders.set('archived-for-order-links',{
    orderNo:'CC-987',status:'delivered',finalTotal:8500,
    address:{street:'Archived delivery street',area:'QA'},
    items:[{
      name_snapshot:'Archived meal',quantity:2,unit_price:4000,item_note:'Archive note',
      modifiers_snapshot:[
        {option_id:'retired-salad',name:'سلطة لهانة',qty:1},
        {option_id:'retired-salad',name:'سلطة لهانة',qty:2},
        {option_id:'retired-hummus',name:'حمص'},
      ],
    }],
  });
  const trackLinkedOrder=async route=>{
    const request=route.request();
    const requested=String(JSON.parse(request.postData()).orderNo);
    const order=[...orders.values()].find(entry=>String(entry.orderNo)===requested);
    if(!order || request.headers().authorization==='Bearer other-account-fixture')
      return route.fulfill({status:404,contentType:'application/json',body:'{"error":"Order not found"}'});
    return route.fulfill({contentType:'application/json',body:JSON.stringify({order})});
  };
  await context.route('**/track',trackLinkedOrder);
  await page.goto(base+'/orders?lang=ar');
  const activeLink=historyOrder.filter({hasText:'CC-12345'}).getByRole('link',{name:'تتبّع الطلب',exact:true});
  const completedLink=historyOrder.filter({hasText:'CC-987'}).getByRole('link',{name:'عرض الطلب',exact:true});
  assert.equal(await activeLink.getAttribute('href'),'/orders/12345');
  assert.equal(await completedLink.getAttribute('href'),'/orders/CC-987');
  await activeLink.click();
  await page.waitForURL('**/orders/12345');
  await page.getByRole('heading',{name:'جارٍ تحضير طلبك'}).waitFor();
  await page.getByText('02/12/2026 · 12:00',{exact:true}).waitFor();
  await page.getByText('Original delivery street',{exact:true}).waitFor();
  const timeline = page.getByRole('list',{name:'حالة الطلب'});
  assert.equal(await timeline.getByRole('listitem').count(),4);
  await timeline.getByText('12:00',{exact:true}).waitFor();
  await page.getByText('يتابع طلبك فرع الاختبار').waitFor();
  const callBranch=page.getByRole('link',{name:'اتصل بالمطعم'});
  assert.equal(await callBranch.getAttribute('href'),'tel:+12025550101');
  await capture('H02-order-detail-active');
  for (const [state,title,image] of [
    ['waiting','تم استلام طلبك','H07-order-detail-received'],
    ['accepted','جارٍ تحضير طلبك','S13-tracking-preparing'],
    ['dispatched','طلبك في الطريق','H09-order-detail-onway'],
    ['cancelled','ملغي','H04-order-detail-cancelled'],
  ]) {
    tracked.status=state;
    if (state==='waiting') tracked.branch='Unlisted phone';
    if (state==='accepted') tracked.branch='Test branch';
    if (state==='dispatched') tracked.branch='Alternate branch';
    await page.clock.fastForward(16_000);
    await page.getByText(title,{exact:true}).first().waitFor();
    if (state==='waiting') {
      await page.getByText('يتابع طلبك فرع بدون رقم').waitFor();
      assert.equal(await callBranch.count(),0);
    }
    if (state==='dispatched') assert.equal(await callBranch.getAttribute('href'),'tel:+12025550102');
    await capture(image);
    if (state==='dispatched') await capture('S14-tracking-on-the-way');
  }
  console.log('PASS tracking hides Call for a branch without a number and dials the newly assigned branch after a transfer');
  tracked.status='accepted';
  await page.reload();
  await page.getByRole('heading',{name:'جارٍ تحضير طلبك'}).waitFor();
  await page.goBack();
  await activeLink.waitFor();
  const newTab=await context.newPage();
  await newTab.goto(base+await completedLink.getAttribute('href'));
  await newTab.getByText('Archived meal',{exact:true}).waitFor();
  await newTab.getByText('×2',{exact:true}).waitFor();
  await newTab.getByText('8,000 د.ع',{exact:true}).waitFor();
  await newTab.getByText('Archived delivery street',{exact:false}).waitFor();
  await newTab.getByRole('listitem').filter({hasText:'3 × سلطة لهانة'}).waitFor();
  await newTab.getByRole('listitem').filter({hasText:'1 × حمص'}).waitFor();
  await newTab.getByText(/(?:Note|ملاحظة): Archive note/).waitFor();
  assert.equal(await newTab.locator('[data-cc-element="confirmation.div.008"]').count(),0);
  await capture('H03-order-detail-delivered',newTab);
  await newTab.close();

  const linkGuest=await browser.newContext({viewport:{width:430,height:900}});
  await linkGuest.route('**/*',mockCustomer);
  await linkGuest.route('**/track',trackLinkedOrder);
  const linked=await linkGuest.newPage();
  try {
    await linked.goto(base+'/orders/CC-987?lang=ar');
    await linked.waitForURL('**/sign-in?order=CC-987');
    await linked.reload();
    await linked.locator('input[autocomplete="tel-national"]').fill('0770 123 4567');
    await linked.getByRole('button',{name:'أرسل الرمز',exact:true}).click();
    await linked.waitForURL('**/verify-phone?order=CC-987');
    await linked.reload();
    await linked.waitForURL('**/sign-in?order=CC-987');
    await linked.locator('input[autocomplete="tel-national"]').fill('0770 123 4567');
    await linked.getByRole('button',{name:'أرسل الرمز',exact:true}).click();
    await linked.locator('input[autocomplete="one-time-code"]').fill('314159');
    await linked.getByRole('button',{name:'تحقّق وابدأ',exact:true}).click();
    await linked.waitForURL('**/orders/CC-987');
    await linked.getByText('Archived meal',{exact:true}).waitFor();

    const accountTab=await linkGuest.newPage();
    await accountTab.goto(base+'/menu');
    await accountTab.evaluate(()=>localStorage.setItem('cc.customer.session.v1',JSON.stringify({
      access_token:'other-account-fixture',expires_at:Date.now()/1000+3600,user:{id:'different-qa-account'},
    })));
    const blocked=linked.getByRole('status').filter({hasText:'هذا الطلب غير متاح لهذا الحساب.'});
    await blocked.waitFor();
    assert.equal(await linked.getByText('Archived delivery street',{exact:false}).count(),0);
    assert.equal(await linked.getByText('Archived meal',{exact:true}).count(),0);
    await linked.goto(base+'/orders/missing-order');
    await blocked.waitFor();
  } finally {
    await linkGuest.close();
    await context.unroute('**/track',trackLinkedOrder);
  }
  orders.delete('archived-for-order-links');
  console.log('PASS: Order History opens the right active or completed order after refresh, in a new tab and after sign-in, while other accounts are blocked.');
  console.log('PASS: saved portions and per-item notes appear after checkout, approval, offline refresh and reopening a historical order.');
  if (process.argv.includes('--order-tracking')) {
    assert.deepEqual(errors, []);
    return;
  }

  const historyRows=Array.from({length:105},(_,i)=>{
    const orderNo=String(51105-i);
    const createdAt=new Date(Date.UTC(2026,10,27,12)-i*60_000).toISOString();
    return {
      orderNo,createdAt,stateUpdatedAt:createdAt,
      historyPosition:{at:createdAt,source:i%2,id:orderNo},
      status:i===0?'accepted':i===65?'waiting':'delivered',finalTotal:6000,
    };
  });
  let failOlderPage=true;
  const pagedHistory=async route=>{
    if(route.request().method()!=='POST')return route.fallback();
    const {cursor,refreshOrderNos=[]}=JSON.parse(route.request().postData());
    if(cursor&&failOlderPage){
      failOlderPage=false;
      return route.fulfill({status:503,contentType:'application/json',body:'{"error":"Temporary outage"}'});
    }
    const start=cursor?historyRows.findIndex(row=>row.historyPosition.id===cursor.id)+1:0;
    const page=historyRows.slice(start,start+50);
    return route.fulfill({contentType:'application/json',body:JSON.stringify({
      orders:page,nextCursor:start+50<historyRows.length?page.at(-1).historyPosition:null,
      updates:historyRows.filter(row=>refreshOrderNos.includes(row.orderNo)),
    })});
  };
  const pagedDetail=async route=>{
    if(route.request().method()!=='POST')return route.fallback();
    const {orderNo}=JSON.parse(route.request().postData());
    const order=historyRows.find(row=>row.orderNo===String(orderNo));
    return route.fulfill({contentType:'application/json',body:JSON.stringify({order})});
  };
  await context.route('**/orders',pagedHistory);
  await context.route('**/track',pagedDetail);
  try {
    await page.goto(base+'/orders?lang=en');
    const more=page.getByRole('button',{name:'Show more',exact:true});
    await more.waitFor();
    assert.equal(await historyOrder.count(),50);
    await more.click();
    await page.getByRole('status').filter({hasText:'Could not load older orders.'}).waitFor();
    assert.equal(await historyOrder.count(),50);
    await more.click();
    const olderActive=historyOrder.filter({hasText:'CC-51040'});
    await olderActive.getByRole('status').filter({hasText:'Waiting for branch acceptance'}).waitFor();
    assert.equal(await historyOrder.count(),100);

    const olderOrder=historyRows[65];
    olderOrder.status='accepted';
    olderOrder.stateUpdatedAt='2026-11-28T13:00:00Z';
    historyRows.unshift({
      ...historyRows[0],orderNo:'51106',createdAt:'2026-11-28T12:00:00Z',
      historyPosition:{at:'2026-11-28T12:00:00Z',source:1,id:'51106'},
    });
    const headRefresh=page.waitForResponse(response=>response.url().endsWith('/orders') &&
      response.request().method()==='POST' && !JSON.parse(response.request().postData()).cursor);
    await page.clock.fastForward(16_000);
    await (await headRefresh).finished();
    await historyOrder.first().getByText('CC-51106',{exact:true}).waitFor();
    await olderActive.getByRole('status').filter({hasText:'Accepted'}).waitFor();
    assert.equal(await historyOrder.count(),101);

    await more.click();
    const oldest=historyOrder.filter({hasText:'CC-51001'});
    const openOldest=oldest.getByRole('link',{name:'View order',exact:true});
    await openOldest.waitFor();
    const numbers=await el('orders.span.007').allTextContents();
    assert.equal(numbers.length,106);
    assert.equal(new Set(numbers).size,106);
    assert.equal(numbers.at(-1),'CC-51001');
    assert.equal(await more.count(),0);
    await oldest.getByRole('button',{name:'Order again',exact:true}).waitFor();
    await openOldest.click();
    await page.waitForURL('**/orders/51001');
    await currentStatus.filter({hasText:'Delivered'}).waitFor({state:'attached'});
    await page.goBack();
    await oldest.waitFor();
    assert.equal(await historyOrder.count(),106);
  } finally {
    await context.unroute('**/orders',pagedHistory);
    await context.unroute('**/track',pagedDetail);
  }
  console.log('PASS: customer history loads beyond 50, retries a page, keeps loaded orders during live refresh, and opens an older order.');

  // IndexedDB transaction prevents simultaneous tabs choosing different submissions.
  const second=await context.newPage();await second.goto(base);
  const attempts=await Promise.all([page,second].map((p,i)=>p.evaluate(i=>window.CustomerSubmission.begin('multi-tab',{clientRequestId:'tab-'+i,items:[i]},{cart:[],orderNote:'',promo:''}),i)));
  assert.deepEqual(attempts[0].payload,attempts[1].payload);await second.close();
  await page.evaluate(async key=>{
    await window.CustomerSubmission.confirm('multi-tab',key,{order:{orderNo:1}});
    await window.CustomerSubmission.finish('multi-tab',key);
    await window.CustomerSubmission.confirm('multi-tab',key,{order:{orderNo:1}});
    if(await window.CustomerSubmission.peek('multi-tab'))throw new Error('Late confirmation resurrected a finished submission');
  },attempts[0].payload.clientRequestId);
  console.log('PASS: two tabs share one durable submission');
  const statuses=[
    ['waiting','بانتظار قبول الفرع','Waiting for branch acceptance'],
    ['accepted','تم قبول الطلب','Accepted'],
    ['dispatched','خرج للتوصيل','Out for delivery'],
    ['delivered','تم التوصيل','Delivered'],
    ['failed','تعذر التوصيل','Delivery failed'],
    ['cancelled','تم إلغاء الطلب','Order cancelled'],
    ['Out-For-Delivery','خرج للتوصيل','Out for delivery'],
    ['تعذر التوصيل','تعذر التوصيل','Delivery failed'],
    ['unknown_backend_status','حالة الطلب غير متاحة','Order status unavailable'],
  ];
  extraHistory=statuses.map(([status],index)=>({orderNo:13000+index,status,branch:'Naseem',finalTotal:6000}));
  for(const [lang,column] of [['ar',1],['en',2]]){
    await page.goto(base+'/orders?lang='+lang);
    for(const [index,labels] of statuses.entries()){
      const row=el('orders.div.005').filter({hasText:'CC-'+(13000+index)});
      const summary=row.locator('[data-cc-element="orders.div.009"]');
      await summary.getByRole('status').filter({ hasText: labels[column] }).waitFor();
      assert.match(await summary.innerText(), /Naseem/);
    }
  }
  extraHistory=[];
  console.log('PASS: customer order history translates all statuses, legacy aliases and unknown values in Arabic and English');
  await page.goto(base+'/orders?lang=en');
  await el('orders.button.013').first().click();
  await page.waitForURL('**/cart');
  const repeated=await page.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:qa-user')));
  assert.deepEqual(repeated.cart[0].optionIds,['salad','salad','salad','hummus']);
  assert.equal(repeated.cart[0].note,'No salt');
  const mixedOrder={
    orderNo:13201,status:'delivered',finalTotal:1,
    items:[{sku:'legacy',name_snapshot:'Outdated import',quantity:7}],
    confirmedItems:[
      {sku:'QA-1',qty:2,note:'Keep this note',unitPrice:1,modifiers:[
        {optionId:'salad',quantity:3},{optionId:'hummus',quantity:1},
      ]},
      {sku:'retired-sku',name:'Retired dish',qty:1},
      {sku:'QA-1',name:'Saved special',qty:2,note:'For the kitchen',modifiers:[
        {optionId:'salad',quantity:2},{optionId:'hummus',quantity:1},{optionId:'retired-option',quantity:1},
      ]},
    ],
  };
  const retiredOrder={orderNo:13202,status:'delivered',finalTotal:4000,
    items:[{sku:'retired-sku',name_snapshot:'Another retired dish',quantity:2}]};
  const partial=await browser.newContext({viewport:{width:430,height:900}});
  await partial.route('**/*',mockCustomer);
  const ordersForReorder=[mixedOrder,retiredOrder];
  await partial.route('**/orders',route=>route.request().method()==='POST'
    ? route.fulfill({json:{orders:ordersForReorder}}) : route.fallback());
  await partial.route('**/track',route=>route.fulfill({json:{order:ordersForReorder.find(
    order=>String(order.orderNo)===String(JSON.parse(route.request().postData()).orderNo),
  )}}));
  let partialQuote;
  await partial.route('**/quote',route=>{
    partialQuote=JSON.parse(route.request().postData());
    return route.fulfill({json:{quote:{subtotal:25000,deliveryFee:1000,discount:0,finalTotal:26000,branch:'QA',eta:30}}});
  });
  await partial.addInitScript(()=>{
    localStorage.setItem('cc.customer.session.v1',JSON.stringify({
      access_token:'fixture-only',expires_at:Date.now()/1000+3600,user:{id:'partial-owner'},
    }));
    if(sessionStorage.getItem('partial-initialized'))return;
    sessionStorage.setItem('partial-initialized','yes');
    localStorage.setItem('cc.customer.cart.v1:partial-owner',JSON.stringify({
      cart:[{itemKey:'qa-meal',name:'Already in cart',qty:1,unit:5000,note:'Existing note',notes:['Existing note'],
        optionIds:['salad','salad','salad','salad']}],orderNote:'Original cart note',promo:'',
    }));
  });
  const partialPage=await partial.newPage();
  const partialElement=id=>partialPage.locator('[data-cc-element="'+id+'"]');
  const draftState=()=>partialPage.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:partial-owner')));
  try {
    await partialPage.goto(base+'/orders?lang=en');
    await partialElement('orders.div.005').filter({hasText:'CC-13201'}).getByRole('button',{name:'Order again',exact:true}).click();
    await partialPage.waitForURL('**/cart');
    const reviewPanel=partialPage.getByRole('region',{name:'Items that weren’t added'});
    const changedItem=reviewPanel.getByRole('listitem').filter({hasText:'Saved special'});
    const retiredItem=reviewPanel.getByRole('listitem').filter({hasText:'Retired dish'});
    await changedItem.waitFor();
    assert.equal(await retiredItem.getByRole('button',{name:'Review item'}).count(),0);
    let draft=await draftState();
    assert.deepEqual(draft.cart.map(line=>[line.qty,line.unit,line.note]),[[1,5000,'Existing note'],[2,5000,'Keep this note']]);
    assert.deepEqual(draft.cart[1].optionIds,['salad','salad','salad','hummus']);
    assert.equal(draft.orderNote,'Original cart note');

    await partialPage.reload();
    await changedItem.getByRole('button',{name:'Review item'}).click();
    await partialElement('item.span.025').filter({hasText:'3 of 4 chosen'}).waitFor();
    assert.equal(await partialElement('item.span.056').innerText(),'2');
    assert.equal(await partialElement('item.textarea.048').inputValue(),'For the kitchen');
    assert.equal(await partialElement('item.button.059').isDisabled(),true);
    await partialPage.reload();
    await partialElement('item.span.025').filter({hasText:'3 of 4 chosen'}).waitFor();
    await partialElement('item.button.043').first().click();
    await partialElement('item.button.059').click();
    await partialPage.waitForURL('**/cart');
    assert.equal(await changedItem.count(),0);
    await retiredItem.getByRole('button',{name:'Skip item'}).click();
    assert.equal(await reviewPanel.count(),0);
    draft=await draftState();
    assert.equal(draft.cart.length,3);
    assert.equal(draft.cart[2].qty,2);
    assert.equal(draft.cart[2].note,'For the kitchen');
    assert.deepEqual(draft.cart[2].optionIds,['salad','salad','salad','hummus']);

    await partialElement('shared.button.020').click();
    await partialElement('orders.div.005').filter({hasText:'CC-13202'}).getByRole('button',{name:'Order again',exact:true}).click();
    await reviewPanel.getByText('2 × Another retired dish',{exact:true}).waitFor();
    assert.deepEqual((await draftState()).cart,draft.cart);
    await partialElement('cart.button.088').click();
    await partialPage.waitForURL('**/checkout');
    assert.deepEqual(partialQuote.items.map(line=>[line.sku,line.qty,line.note]),[
      ['QA-1',1,'Existing note'],['QA-1',2,'Keep this note'],['QA-1',2,'For the kitchen'],
    ]);
    assert.ok(partialQuote.items.every(line=>!line.optionIds.includes('retired-option')));
  } finally {
    await partial.close();
  }
  console.log('PASS: partial reorder preserves exact items and the existing cart, then reviews changed options at current prices.');

  const cartEditContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await cartEditContext.route('**/*', mockCustomer);
  await cartEditContext.route('**/city-center-customer-public-api', route => route.fulfill({ json: {
    ...bootstrap, modifierOptions: bootstrap.modifierOptions.map(option =>
      option.id === 'hummus' ? { ...option, price_delta: 750 } : option),
  } }));
  let cartEditQuote, rejectedCartEdit;
  await cartEditContext.route('**/quote', route => {
    cartEditQuote = JSON.parse(route.request().postData());
    const subtotal = cartEditQuote.items.reduce((total, line) => total +
      line.qty * (5000 + 750 * line.optionIds.filter(id => id === 'hummus').length), 0);
    return route.fulfill({ json: { quote: { subtotal, deliveryFee: 1000, discount: 0, finalTotal: subtotal + 1000, branch: 'QA', eta: 30 } } });
  });
  await cartEditContext.route('**/create-order', route => {
    rejectedCartEdit = JSON.parse(route.request().postData());
    return route.fulfill({ status: 422, json: { error: 'A selected modifier is no longer available' } });
  });
  await cartEditContext.addInitScript(() => {
    localStorage.setItem('cc.customer.session.v1', JSON.stringify({
      access_token: 'fixture-only', expires_at: Date.now() / 1000 + 3600, user: { id: 'cart-edit-owner' },
    }));
    if (sessionStorage.getItem('cart-edit-seeded')) return;
    sessionStorage.setItem('cart-edit-seeded', 'yes');
    const meal = { itemKey: 'qa-meal', name: 'QA meal', unit: 5000, notes: [], optionIds: ['salad','salad','salad','salad'] };
    localStorage.setItem('cc.customer.cart.v1:cart-edit-owner', JSON.stringify({
      cart: [{ ...meal, qty: 1, note: 'First meal' }, { ...meal, qty: 2, note: 'Second meal' }],
      orderNote: 'Keep the order note', promo: '',
    }));
  });
  const cartEditPage = await cartEditContext.newPage();
  const cartEditElement = id => cartEditPage.locator('[data-cc-element="' + id + '"]');
  const cartEditDraft = () => cartEditPage.evaluate(() => JSON.parse(localStorage.getItem('cc.customer.cart.v1:cart-edit-owner')));
  try {
    await cartEditPage.goto(base + '/cart?lang=en');
    const editButtons = cartEditElement('cart.button.090');
    const original = await cartEditDraft();
    assert.ok((await editButtons.nth(1).boundingBox()).height >= 44, 'Edit button fits a mobile touch target');
    await editButtons.nth(1).click();
    const note = cartEditElement('item.textarea.048');
    assert.equal(await note.inputValue(), 'Second meal');
    assert.equal(await cartEditElement('item.span.056').innerText(), '2');
    assert.deepEqual(await cartEditElement('item.span.042').allTextContents(), ['4','0']);

    await cartEditPage.reload();
    assert.equal(await note.inputValue(), 'Second meal');
    await note.fill('Discard this edit');
    await cartEditElement('item.button.003').click();
    await cartEditPage.waitForURL('**/cart');
    assert.deepEqual((await cartEditDraft()).cart.map(line => line.note), ['First meal', 'Second meal']);

    await editButtons.nth(1).click();
    await cartEditElement('item.button.040').first().click();
    await cartEditElement('item.button.043').nth(1).click();
    await cartEditElement('item.button.057').click();
    await note.fill('Updated kitchen note');
    await cartEditElement('item.span.060').filter({ hasText: 'Save changes' }).click();
    await cartEditPage.waitForURL('**/cart');
    let draft = await cartEditDraft();
    assert.equal(draft.cart.length, 2);
    assert.deepEqual(draft.cart[0], original.cart[0]);
    assert.deepEqual([draft.cart[1].unit, draft.cart[1].qty, draft.cart[1].note], [5750, 3, 'Updated kitchen note']);
    assert.deepEqual(draft.cart[1].optionIds, ['salad','salad','salad','hummus']);
    assert.equal(draft.orderNote, original.orderNote);
    assert.match(await cartEditElement('cart.span.071').innerText(), /22,250/);

    await cartEditElement('cart.button.088').click();
    await cartEditPage.waitForURL('**/checkout');
    await cartEditElement('checkout.button.058').click();
    await cartEditPage.waitForURL('**/cart');
    assert.equal(rejectedCartEdit.expectedTotal, 23250);
    assert.equal('editId' in rejectedCartEdit.items[1], false);
    await cartEditPage.getByRole('alert').filter({ hasText: 'Review the selected options' }).click();
    await editButtons.nth(1).click();
    await cartEditElement('item.button.040').nth(1).click();
    assert.equal(await cartEditElement('item.button.059').isDisabled(), true);
    await cartEditElement('item.button.043').first().click();
    await cartEditElement('item.button.059').click();
    await cartEditPage.waitForURL('**/cart');
    draft = await cartEditDraft();
    assert.equal(draft.cart[1].unit, 5000);
    await cartEditElement('cart.button.088').click();
    await cartEditPage.waitForURL('**/checkout');
    assert.deepEqual(cartEditQuote.items[1], {
      sku: 'QA-1', qty: 3, optionIds: ['salad','salad','salad','salad'], note: 'Updated kitchen note',
    });

    await cartEditPage.goto(base + '/cart?lang=ar');
    await editButtons.first().filter({ hasText: 'تعديل' }).click();
    assert.equal(await cartEditElement('item.button.053').isDisabled(), true);
    await cartEditElement('item.span.060').filter({ hasText: 'حفظ التغييرات' }).waitFor();
  } finally {
    await cartEditContext.close();
  }
  console.log('PASS: cart editing replaces the selected line, recalculates totals, cancels safely, and fixes a rejected modifier.');

  const pricingContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await pricingContext.route('**/*', mockCustomer);
  const quoteAmounts = [
    { unitPrices: [6000, 5500], deliveryFee: 1000 },
    { unitPrices: [6500, 5500], deliveryFee: 1500 },
    { unitPrices: [6500, 6000], deliveryFee: 600 },
  ];
  const pricingRequests = [], priceSubmissions = [];
  const placedOrder = { orderNo: 13501, status: 'waiting', finalTotal: 19000, eta: 30 };
  let droppedPriceRefresh = false;
  await pricingContext.route('**/quote', route => {
    const payload = JSON.parse(route.request().postData());
    pricingRequests.push(payload);
    if (priceSubmissions.length === 2 && !droppedPriceRefresh) {
      droppedPriceRefresh = true;
      return route.fulfill({ status: 503, json: { error: 'Temporary error' } });
    }
    const { unitPrices, deliveryFee } = quoteAmounts[Math.min(priceSubmissions.length, 2)];
    const items = payload.items.map((item, index) => ({ ...item, unitPrice: unitPrices[index] }));
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
    const discount = 100;
    const finalTotal = Math.round((subtotal + deliveryFee - discount) / 250) * 250;
    return route.fulfill({ json: { quote: { items, subtotal, deliveryFee, discount, finalTotal, promoCode: 'QA-PROMO', eta: 30 } } });
  });
  await pricingContext.route('**/create-order', route => {
    priceSubmissions.push(JSON.parse(route.request().postData()));
    return priceSubmissions.length <= 2
      ? route.fulfill({ status: 422, json: { error: 'Checkout total changed. Review the new total before sending.' } })
      : route.fulfill({ json: { order: placedOrder } });
  });
  await pricingContext.route('**/track', route => route.fulfill({ json: { order: placedOrder } }));
  await pricingContext.addInitScript(() => {
    localStorage.setItem('cc.customer.session.v1', JSON.stringify({
      access_token: 'fixture-only', expires_at: Date.now() / 1000 + 3600, user: { id: 'checkout-price-owner' },
    }));
    if (sessionStorage.getItem('checkout-prices-seeded')) return;
    sessionStorage.setItem('checkout-prices-seeded', 'yes');
    const meal = { itemKey: 'qa-meal', name: 'QA meal', unit: 5000, notes: [] };
    localStorage.setItem('cc.customer.cart.v1:checkout-price-owner', JSON.stringify({
      cart: [
        { ...meal, qty: 1, optionIds: ['salad','salad','salad','salad'], note: 'First item note' },
        { ...meal, qty: 2, optionIds: ['salad','salad','salad','hummus'], note: 'Second item note' },
      ],
      orderNote: 'Keep the delivery note', promo: 'QA-PROMO',
    }));
  });
  const pricingPage = await pricingContext.newPage();
  const priceElement = id => pricingPage.locator('[data-cc-element="' + id + '"]');
  try {
    await pricingPage.goto(base + '/cart?lang=en');
    await priceElement('cart.button.088').click();
    await pricingPage.waitForURL('**/checkout');
    const linePrices = priceElement('checkout.span.042');
    assert.deepEqual(await linePrices.allTextContents(), ['6,000', '11,000']);
    assert.match(await priceElement('checkout.span.046').innerText(), /17,000/);
    assert.match(await priceElement('checkout.span.051').innerText(), /QA-PROMO/);
    assert.match(await pricingPage.locator('.cc-checkout-rounding').innerText(), /\+100/);

    await priceElement('checkout.button.058').click();
    const notice = priceElement('checkout.div.060');
    await notice.getByText(/18,000 to 19,000/).waitFor();
    await notice.getByText(/17,000 to 17,500/).waitFor();
    assert.deepEqual(await linePrices.allTextContents(), ['6,500', '11,000']);
    assert.match(await priceElement('checkout.span.049').innerText(), /1,500/);
    assert.equal(pricingRequests.length, 2, 'A definite price rejection automatically fetches a new quote');
    assert.equal(priceSubmissions.length, 1, 'The fresh quote never submits an order');
    assert.equal(await pricingPage.getByTestId('pending-order').count(), 0);

    const confirmTotal = pricingPage.getByRole('button', { name: 'Confirm updated total', exact: true });
    await confirmTotal.click();
    const refresh = pricingPage.getByRole('button', { name: 'Refresh prices', exact: true });
    await refresh.waitFor();
    assert.equal(await confirmTotal.count(), 0);
    assert.equal(await priceElement('checkout.span.055').count(), 0);
    assert.deepEqual(await linePrices.allTextContents(), ['', '']);
    assert.equal(priceSubmissions.length, 2);
    await pricingPage.getByRole('alert').filter({ hasText: 'The latest prices couldn’t be loaded' }).waitFor();
    await refresh.click();
    await notice.getByText(/Total remains 19,000/).waitFor();
    await notice.getByText(/17,500 to 18,500/).waitFor();
    assert.deepEqual(await linePrices.allTextContents(), ['6,500', '12,000']);
    assert.equal(priceSubmissions.length, 2, 'A manual refresh only requests a quote');

    await confirmTotal.click();
    await pricingPage.waitForURL('**/order-confirmed');
    assert.deepEqual(priceSubmissions.map(request => [request.expectedSubtotal, request.expectedTotal]), [
      [17000, 18000], [17500, 19000], [18500, 19000],
    ]);
    assert.equal(new Set(priceSubmissions.map(request => request.clientRequestId)).size, 3);
    assert.ok(priceSubmissions.every(request => request.generalNotes === 'Keep the delivery note'));
    assert.ok(priceSubmissions.every(request => JSON.stringify(request.items) === JSON.stringify(pricingRequests[0].items)));
  } finally {
    await pricingContext.close();
  }
  console.log('PASS: checkout quotes current prices, recovers from two price changes, and only submits after explicit confirmation.');

  const promoContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await promoContext.route('**/*', mockCustomer);
  await promoContext.route('**/city-center-customer-public-api', route => route.fulfill({ json: {
    ...bootstrap, promotions: [
      { code: 'ADVERTISED', active: true, discount_type: 'percent', discount_value: 99 },
      { code: 'SAVE', active: true, discount_type: 'fixed', discount_value: 750 },
    ],
  } }));
  let promoAddress;
  await promoContext.route('**/profile', route => route.fulfill({ json: {
    customer: { ...customer, id: 'newly-signed-in' }, addresses: promoAddress ? [promoAddress] : [],
  } }));
  await promoContext.route('**/address-save', route => {
    promoAddress = { ...addresses[0], ...JSON.parse(route.request().postData()) };
    return route.fulfill({ json: { address: promoAddress, addresses: [promoAddress] } });
  });
  const promoQuotes = [], promoOrders = [];
  const promoPlacedOrder = { orderNo: 13502, status: 'waiting', finalTotal: 11000, eta: 30 };
  let promoSubmissionError = 'promo code is not valid';
  await promoContext.route('**/quote', route => {
    const payload = JSON.parse(route.request().postData());
    promoQuotes.push(payload);
    const promoCode = payload.promoCode.toUpperCase();
    const rejectedCodes = {
      EXPIRED: 'Promo code has expired',
      LATER: 'Promo code is not active yet',
      PICKUP: 'Promo code does not apply to this order type',
      FIRST: 'This promo is for the first order only',
      MIN: 'Minimum order for this promo is 12,500 IQD',
    };
    if (promoCode === 'RETRY') return route.fulfill({ status: 503, json: { error: 'Temporary error' } });
    if (promoCode && promoCode !== 'SAVE') {
      return route.fulfill({ status: 409, json: { error: rejectedCodes[promoCode] || 'Promo code is not valid' } });
    }
    const items = payload.items.map(item => ({ ...item, unitPrice: 5000 }));
    const subtotal = items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
    const discount = promoCode ? 750 : 0;
    return route.fulfill({ json: { quote: {
      items, subtotal, deliveryFee: 1000, discount, promoCode, finalTotal: subtotal + 1000 - discount, eta: 30,
    } } });
  });
  await promoContext.route('**/create-order', route => {
    const payload = JSON.parse(route.request().postData());
    promoOrders.push(payload);
    return payload.promoCode
      ? route.fulfill({ status: 422, json: { error: promoSubmissionError } })
      : route.fulfill({ json: { order: promoPlacedOrder } });
  });
  await promoContext.route('**/track', route => route.fulfill({ json: { order: promoPlacedOrder } }));
  await promoContext.addInitScript(() => {
    if (sessionStorage.getItem('promo-cart-seeded')) return;
    sessionStorage.setItem('promo-cart-seeded', 'yes');
    localStorage.setItem('cc.customer.cart.v1:guest', JSON.stringify({
      cart: [{ itemKey: 'qa-meal', name: 'QA meal', unit: 5000, qty: 1, notes: [], note: 'Item note',
        optionIds: ['salad','salad','salad','hummus'] }],
      orderNote: 'Keep this order note', promo: '',
    }));
  });
  const promoPage = await promoContext.newPage();
  const promoElement = id => promoPage.locator('[data-cc-element="' + id + '"]');
  try {
    await promoPage.goto(base + '/cart?lang=en');
    const code = promoElement('cart.input.063');
    const apply = promoElement('cart.button.064');
    const feedback = promoElement('cart.div.065');
    await code.fill(' save ');
    await apply.click();
    await promoPage.waitForURL('**/sign-in');
    assert.equal(promoQuotes.length, 0);
    await promoPage.locator('input[autocomplete="tel-national"]').fill('0770 123 4567');
    await promoPage.getByRole('button', { name: 'Send code', exact: true }).click();
    await promoPage.locator('input[autocomplete="one-time-code"]').fill('314159');
    await promoPage.getByRole('button', { name: 'Verify and continue', exact: true }).click();
    await promoPage.waitForURL('**/cart');
    await promoPage.getByRole('dialog').getByRole('button', { name: 'Add a new address' }).click();
    await promoElement('address.input.027').fill('Fixture street');
    await promoElement('address.button.041').click();
    await feedback.filter({ hasText: 'SAVE applied. You saved 750' }).waitFor();
    assert.equal(promoQuotes[0].addressId, promoAddress.id);
    assert.equal(promoQuotes[0].promoCode, 'save');
    assert.equal(promoOrders.length, 0);
    assert.match(await promoElement('cart.span.081').innerText(), /5,250/);
    assert.match(await promoElement('cart.span.077').innerText(), /SAVE/);

    for (const [value, result] of [
      ['UNKNOWN', /invalid or no longer available/], ['EXPIRED', /has expired/], ['LATER', /active yet/],
      ['PICKUP', /this order type/], ['FIRST', /first order only/], ['MIN', /12,500/],
      ['RETRY', /Couldn’t check the promo code/],
    ]) {
      await code.fill(value);
      await apply.click();
      await feedback.filter({ hasText: result }).waitFor();
      assert.equal(await promoElement('cart.span.078').count(), 0);
    }
    assert.equal(promoOrders.length, 0, 'Applying or testing codes never creates an order');

    await promoPage.goto(base + '/cart?lang=ar');
    await code.fill('EXPIRED');
    await apply.click();
    await feedback.filter({ hasText: 'انتهت صلاحية رمز الخصم.' }).waitFor();
    await promoPage.goto(base + '/cart?lang=en');
    await code.fill('SAVE');
    await code.press('Enter');
    await feedback.filter({ hasText: 'SAVE applied. You saved 750' }).waitFor();
    await promoElement('cart.button.036').click();
    assert.equal(await promoElement('cart.span.078').count(), 0, 'Changing the cart invalidates the old discount');
    await promoElement('cart.button.088').click();
    await promoPage.waitForURL('**/checkout');
    assert.equal(promoQuotes.at(-1).items[0].qty, 2);
    assert.match(await promoElement('checkout.span.052').innerText(), /750/);
    await promoElement('checkout.button.058').click();
    await promoPage.waitForURL('**/cart');
    await feedback.filter({ hasText: /invalid or no longer available/ }).waitFor();
    assert.equal(await promoPage.getByTestId('pending-order').count(), 0);
    await promoPage.getByRole('button', { name: 'Remove code', exact: true }).click();
    assert.equal(await code.inputValue(), '');

    promoSubmissionError = 'this promo is for the first order only';
    await code.fill('SAVE');
    await promoElement('cart.button.088').click();
    await promoPage.waitForURL('**/checkout');
    await promoElement('checkout.button.058').click();
    await promoPage.waitForURL('**/cart');
    await feedback.filter({ hasText: 'This promo code is for your first order only.' }).waitFor();
    assert.equal(await promoPage.getByTestId('pending-order').count(), 0);
    await promoPage.getByRole('button', { name: 'Review without discount', exact: true }).click();
    await promoPage.waitForURL('**/checkout');
    await promoElement('checkout.div.060').filter({ hasText: /10,250 to 11,000/ }).waitFor();
    assert.equal(promoOrders.length, 2, 'Reviewing the undiscounted total does not submit an order');
    assert.equal(await promoElement('checkout.span.052').count(), 0);
    await promoPage.getByRole('button', { name: 'Confirm updated total', exact: true }).click();
    await promoPage.waitForURL('**/order-confirmed');
    assert.deepEqual(promoOrders.map(request => request.promoCode), ['SAVE', 'SAVE', '']);
    assert.equal(new Set(promoOrders.map(request => request.clientRequestId)).size, 3);
    assert.deepEqual(promoOrders[0].items, promoOrders[2].items);
    assert.equal(promoOrders[2].items[0].note, 'Item note');
    assert.equal(promoOrders[2].generalNotes, 'Keep this order note');
  } finally {
    await promoContext.close();
  }
  console.log('PASS: promo codes validate after sign-in and address setup, show rejection reasons, and require review without a first-order discount.');

  const addressContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await addressContext.route('**/*', mockCustomer);
  const homeAddress = { ...addresses[0], id: 'qa-home', label: 'Home', street: 'Original home street' };
  const workAddress = { ...addresses[0], id: 'qa-work', area: 'QA2', label: 'Work', street: 'Work street' };
  const retiredAddress = { ...addresses[0], id: 'qa-old', label: 'Old address', street: 'Old street' };
  let savedAddresses = [homeAddress, workAddress, retiredAddress];
  await addressContext.route('**/profile', route => route.fulfill({ json: { customer, addresses: savedAddresses } }));
  const removed = [], addressQuotes = [];
  let removeUnavailable = true, addressQuoteUnavailable = false;
  await addressContext.route('**/address-save', route => {
    const payload = JSON.parse(route.request().postData());
    const saved = { ...savedAddresses.find(address => address.id === payload.id), ...payload };
    savedAddresses = savedAddresses.map(address => address.id === saved.id ? saved : address);
    return route.fulfill({ json: { address: saved, addresses: savedAddresses } });
  });
  await addressContext.route('**/address-delete', route => {
    const { id } = JSON.parse(route.request().postData());
    removed.push(id);
    if (removeUnavailable) {
      removeUnavailable = false;
      return route.fulfill({ status: 503, json: { error: 'Temporary error' } });
    }
    savedAddresses = savedAddresses.filter(address => address.id !== id);
    return route.fulfill({ json: { addresses: savedAddresses } });
  });
  await addressContext.route('**/quote', route => {
    const payload = JSON.parse(route.request().postData());
    addressQuotes.push(payload);
    if (addressQuoteUnavailable) {
      addressQuoteUnavailable = false;
      return route.fulfill({ status: 503, json: { error: 'Temporary error' } });
    }
    const moved = savedAddresses.find(address => address.id === payload.addressId)?.area === 'QA2';
    const deliveryFee = moved ? 2000 : 1000;
    return route.fulfill({ json: { quote: { subtotal: 5000, deliveryFee, discount: 0, finalTotal: 5000 + deliveryFee, eta: moved ? 47 : 30 } } });
  });
  await addressContext.route('**/track', route => route.fulfill({ json: { order: {
    orderNo: 13511, status: 'delivered', finalTotal: 6000, address: { ...homeAddress, phone: '07701234567' },
  } } }));
  await addressContext.addInitScript(() => {
    localStorage.setItem('cc.customer.session.v1', JSON.stringify({
      access_token: 'fixture-only', expires_at: Date.now() / 1000 + 3600, user: { id: 'remove-address-owner' },
    }));
    if (sessionStorage.getItem('remove-address-seeded')) return;
    sessionStorage.setItem('remove-address-seeded', 'yes');
    localStorage.setItem('cc.customer.address.v1', 'qa-home');
    localStorage.setItem('cc.customer.cart.v1:remove-address-owner', JSON.stringify({
      cart: [{ itemKey: 'qa-meal', name: 'QA meal', unit: 5000, qty: 1, notes: [], note: 'Retain item note',
        optionIds: ['salad','salad','salad','hummus'] }],
      orderNote: 'Retain order note', promo: '',
    }));
  });
  const addressPage = await addressContext.newPage();
  const addressElement = id => addressPage.locator('[data-cc-element="' + id + '"]');
  const savedChoices = () => addressPage.locator('.cc-sheet-address-select');
  const removeDialog = () => addressPage.getByRole('dialog', { name: 'Remove this saved address?' });
  const readAddressDraft = () => addressPage.evaluate(() => JSON.parse(localStorage.getItem('cc.customer.cart.v1:remove-address-owner')));
  try {
    await addressPage.goto(base + '/cart?lang=en');
    const originalDraft = await readAddressDraft();
    await addressElement('cart.button.088').click();
    await addressPage.waitForURL('**/checkout');
    assert.deepEqual(addressQuotes.map(quote => quote.addressId), ['qa-home']);
    const showAddress = addressElement('checkout.div.016');
    const editSaved = async label => {
      await addressElement('checkout.button.015').click();
      await addressPage.getByRole('button', { name: 'Edit ' + label, exact: true }).click();
    };

    await editSaved('Work');
    await addressElement('address.input.027').fill('Unsaved work street');
    await addressElement('address.button.003').click();
    await addressPage.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
    await showAddress.filter({ hasText: 'Original home street' }).waitFor();
    assert.equal(addressQuotes.length, 1);

    await editSaved('Work');
    await addressElement('address.input.027').fill('Updated work street');
    await addressElement('address.button.041').click();
    await addressPage.waitForURL('**/checkout');
    await showAddress.filter({ hasText: 'Original home street' }).waitFor();
    assert.equal(addressQuotes.length, 1, 'Saving another address leaves the active quote intact');
    await addressElement('checkout.button.015').click();
    await savedChoices().filter({ hasText: 'Updated work street' }).waitFor();
    assert.equal(await savedChoices().filter({ hasText: 'Home' }).getAttribute('aria-pressed'), 'true');
    await addressPage.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();

    await editSaved('Home');
    await addressElement('address.button.015').filter({ hasText: 'Other QA area' }).click();
    await addressElement('address.input.027').fill('Updated home street');
    await addressElement('address.button.041').click();
    await addressPage.waitForURL('**/checkout');
    await showAddress.filter({ hasText: 'Updated home street' }).waitFor();
    await addressElement('checkout.div.010').filter({ hasText: /47/ }).waitFor();
    await addressElement('checkout.span.049').filter({ hasText: /2,000/ }).waitFor();
    assert.deepEqual(addressQuotes.map(quote => quote.addressId), ['qa-home', 'qa-home']);

    await editSaved('Home');
    await addressElement('address.input.030').fill('New delivery landmark');
    addressQuoteUnavailable = true;
    await addressElement('address.button.041').click();
    await addressPage.waitForURL('**/checkout');
    await addressPage.getByRole('alert').filter({ hasText: 'Couldn’t update the delivery fee and arrival time' }).waitFor();
    assert.equal(await addressElement('checkout.div.007').count(), 0);
    assert.equal(await addressElement('checkout.span.055').count(), 0);
    await addressPage.getByRole('button', { name: 'Refresh prices', exact: true }).click();
    await addressElement('checkout.div.010').filter({ hasText: /47/ }).waitFor();
    await showAddress.filter({ hasText: 'New delivery landmark' }).waitFor();
    const quotesBeforeRemoval = addressQuotes.length;
    assert.equal(quotesBeforeRemoval, 4);

    await addressElement('checkout.button.015').click();
    await addressPage.getByRole('button', { name: 'Edit Old address', exact: true }).click();
    await addressElement('address.button.043').click();
    await removeDialog().getByText(/Old address · Old street/).waitFor();
    await addressPage.keyboard.press('Escape');
    await removeDialog().waitFor({ state: 'hidden' });
    assert.deepEqual(removed, []);

    await addressElement('address.button.043').click();
    await removeDialog().getByRole('button', { name: 'Remove address', exact: true }).click();
    await removeDialog().getByRole('alert').waitFor();
    await removeDialog().getByRole('button', { name: 'Remove address', exact: true }).click();
    await addressPage.waitForURL('**/checkout');
    assert.deepEqual(removed, ['qa-old', 'qa-old']);
    assert.equal(await savedChoices().filter({ hasText: 'Home' }).getAttribute('aria-pressed'), 'true');
    assert.equal(await savedChoices().filter({ hasText: 'Old address' }).count(), 0);
    assert.equal(addressQuotes.length, quotesBeforeRemoval);

    await addressPage.getByRole('button', { name: 'Edit Home', exact: true }).click();
    await addressElement('address.button.043').click();
    await removeDialog().getByRole('button', { name: 'Remove address', exact: true }).click();
    await addressPage.waitForURL('**/cart');
    assert.equal(await savedChoices().filter({ hasText: 'Work' }).getAttribute('aria-pressed'), 'false');
    assert.deepEqual(await readAddressDraft(), originalDraft);
    await addressPage.reload();
    await addressElement('cart.button.088').click();
    const remaining = savedChoices().filter({ hasText: 'Work' });
    assert.equal(await remaining.getAttribute('aria-pressed'), 'false');
    assert.equal(addressQuotes.length, quotesBeforeRemoval, 'Checkout waits for an explicit selection after reload');
    await remaining.click();
    await addressElement('cart.button.088').click();
    await addressPage.waitForURL('**/checkout');
    assert.equal(addressQuotes.length, quotesBeforeRemoval + 1);
    assert.equal(addressQuotes.at(-1).addressId, 'qa-work');
    assert.equal(addressQuotes.at(-1).items[0].note, 'Retain item note');

    await addressPage.goto(base + '/checkout?lang=ar');
    await addressElement('checkout.button.015').click();
    await addressPage.locator('.cc-sheet-address-edit').click();
    await addressElement('address.button.043').filter({ hasText: 'إزالة العنوان' }).click();
    await addressPage.getByRole('dialog', { name: 'إزالة هذا العنوان المحفوظ؟' })
      .getByRole('button', { name: 'إزالة العنوان', exact: true }).click();
    await addressPage.waitForURL('**/cart');
    assert.equal(await savedChoices().count(), 0);
    await addressPage.locator('.cc-sheet-address-add').waitFor();
    assert.deepEqual(await readAddressDraft(), originalDraft);

    await addressPage.goto(base + '/orders/13511?lang=en');
    await addressElement('confirmation.div.014').getByText('Original home street', { exact: false }).waitFor();
  } finally {
    await addressContext.close();
  }
  console.log('PASS: address edits preserve the chosen destination, refresh selected-address delivery details, and coexist with removal and order history.');

  const recoveryContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await recoveryContext.route('**/*', mockCustomer);
  const deliveryHome = { ...addresses[0], id: 'delivery-home', label: 'Home', street: 'Home street' };
  const deliveryWork = { ...addresses[0], id: 'delivery-work', area: 'QA2', label: 'Work', street: 'Work street' };
  const deliveryOther = { ...addresses[0], id: 'delivery-other', area: 'QA2', label: 'Other', street: 'Other street' };
  let deliveryAddresses = [deliveryHome, deliveryWork, deliveryOther];
  let homeAvailable = true, homeEta = 30, submitRejection = '';
  const recoveryQuotes = [], recoveryOrders = [];
  const recoveredOrder = { orderNo: 13512, status: 'waiting', finalTotal: 7000, eta: 50 };
  await recoveryContext.route('**/profile', route => route.fulfill({ json: { customer, addresses: deliveryAddresses } }));
  await recoveryContext.route('**/quote', route => {
    const payload = JSON.parse(route.request().postData());
    recoveryQuotes.push(payload);
    const atHome = payload.addressId === deliveryHome.id;
    if (atHome && !homeAvailable) {
      return route.fulfill({ status: 409, json: { error: 'No customer-web branch is available' } });
    }
    const deliveryFee = atHome ? 1000 : 2000;
    return route.fulfill({ json: { quote: { subtotal: 5000, deliveryFee, discount: 0, finalTotal: 5000 + deliveryFee, eta: atHome ? homeEta : 50 } } });
  });
  await recoveryContext.route('**/create-order', route => {
    recoveryOrders.push(JSON.parse(route.request().postData()));
    if (submitRejection) return route.fulfill({ status: 422, json: { error: submitRejection } });
    return route.fulfill({ json: { order: recoveredOrder } });
  });
  await recoveryContext.route('**/track', route => route.fulfill({ json: { order: recoveredOrder } }));
  await recoveryContext.addInitScript(() => {
    localStorage.setItem('cc.customer.session.v1', JSON.stringify({
      access_token: 'fixture-only', expires_at: Date.now() / 1000 + 3600, user: { id: 'delivery-recovery-owner' },
    }));
    if (sessionStorage.getItem('delivery-recovery-seeded')) return;
    sessionStorage.setItem('delivery-recovery-seeded', 'yes');
    localStorage.setItem('cc.customer.address.v2:delivery-recovery-owner', 'delivery-home');
    localStorage.setItem('cc.customer.cart.v1:delivery-recovery-owner', JSON.stringify({
      cart: [{ itemKey: 'qa-meal', name: 'QA meal', unit: 5000, qty: 1, notes: [], note: 'Retain item note',
        optionIds: ['salad','salad','salad','hummus'] }],
      orderNote: 'Retain order note', promo: '',
    }));
  });
  const recoveryPage = await recoveryContext.newPage();
  const recoveryElement = id => recoveryPage.locator('[data-cc-element="' + id + '"]');
  const recoveryPanel = recoveryPage.getByTestId('delivery-recovery');
  const tryDeliveryAgain = recoveryPanel.getByRole('button', { name: 'Try again', exact: true });
  const changeDeliveryAddress = recoveryPanel.getByRole('button', { name: 'Change address', exact: true });
  const storedRecoveryDraft = () => recoveryPage.evaluate(() => JSON.parse(
    localStorage.getItem('cc.customer.cart.v1:delivery-recovery-owner'),
  ));
  try {
    await recoveryPage.goto(base + '/cart?lang=en');
    const savedDraft = await storedRecoveryDraft();
    await recoveryElement('cart.button.088').click();
    await recoveryPage.waitForURL('**/checkout');
    homeAvailable = false;
    submitRejection = 'No customer-web branch is available';
    await recoveryElement('checkout.button.058').click();
    await recoveryPanel.getByRole('alert').filter({ hasText: 'Delivery is temporarily unavailable' }).waitFor();
    assert.equal(await recoveryElement('checkout.div.007').count(), 0);
    assert.equal(await recoveryElement('checkout.button.058').count(), 0);
    assert.equal(await recoveryPage.getByTestId('pending-order').count(), 0);
    assert.deepEqual(await storedRecoveryDraft(), savedDraft);

    const stillClosed = recoveryPage.waitForResponse(response => response.url().endsWith('/quote') && response.status() === 409);
    await tryDeliveryAgain.click();
    await stillClosed;
    assert.equal(recoveryOrders.length, 1);
    await recoveryPanel.getByRole('alert').waitFor();
    homeAvailable = true;
    homeEta = 42;
    await tryDeliveryAgain.click();
    await recoveryPanel.waitFor({ state: 'hidden' });
    await recoveryElement('checkout.div.010').filter({ hasText: /42/ }).waitFor();
    assert.equal(recoveryOrders.length, 1, 'Rechecking an address does not submit the order');

    homeAvailable = false;
    submitRejection = 'No customer delivery rule for this area';
    await recoveryElement('checkout.button.058').click();
    await changeDeliveryAddress.click();
    await recoveryPage.locator('.cc-sheet-address-select').filter({ hasText: 'Work street' }).click();
    await recoveryElement('checkout.span.049').filter({ hasText: /2,000/ }).waitFor();
    await recoveryElement('checkout.div.010').filter({ hasText: /50/ }).waitFor();
    assert.equal(recoveryQuotes.at(-1).addressId, deliveryWork.id);
    assert.equal(recoveryOrders.length, 2, 'Selecting a new address only requests a quote');
    assert.deepEqual(await storedRecoveryDraft(), savedDraft);

    deliveryAddresses = [deliveryHome, deliveryOther];
    submitRejection = 'address not found';
    await recoveryElement('checkout.button.058').click();
    await recoveryPanel.getByRole('alert').filter({ hasText: 'That saved address is no longer available' }).waitFor();
    assert.equal(await tryDeliveryAgain.count(), 0);
    await changeDeliveryAddress.click();
    assert.equal(await recoveryPage.locator('.cc-sheet-address-select').filter({ hasText: 'Work street' }).count(), 0);
    await recoveryPage.locator('.cc-sheet-address-select').filter({ hasText: 'Other street' }).click();
    await recoveryElement('checkout.span.049').filter({ hasText: /2,000/ }).waitFor();
    assert.equal(recoveryQuotes.at(-1).addressId, deliveryOther.id);
    assert.equal(recoveryOrders.length, 3);
    submitRejection = '';
    await recoveryElement('checkout.button.058').click();
    await recoveryPage.waitForURL('**/order-confirmed');
    assert.equal(recoveryOrders.at(-1).expectedTotal, 7000);
    assert.equal(recoveryOrders.at(-1).addressId, deliveryOther.id);
    assert.equal(recoveryOrders.at(-1).generalNotes, 'Retain order note');
    assert.deepEqual(recoveryOrders.at(-1).items, recoveryOrders[0].items);
    assert.equal(new Set(recoveryOrders.map(order => order.clientRequestId)).size, 4);
  } finally {
    await recoveryContext.close();
  }
  console.log('PASS: checkout recovers from delivery closure and removed addresses, requotes before placing, and retains the cart.');

  await page.goto(base+'/account?lang=en');
  const notificationSwitch=page.getByRole('switch',{name:/notifications/i});
  assert.equal(await notificationSwitch.getAttribute('aria-checked'),'true');
  await notificationSwitch.click();
  assert.equal(await notificationSwitch.getAttribute('aria-checked'),'false');
  await page.getByRole('button',{name:'Edit',exact:true}).click();
  await page.getByLabel('الاسم الأول').fill('QA');
  await page.getByLabel('الاسم الأخير').fill('Revised');
  assert.equal(await page.getByRole('textbox',{name:/Phone/}).getAttribute('readonly'),'');
  await page.getByRole('button',{name:'Save changes',exact:true}).click();
  await page.getByText('QA Revised',{exact:true}).waitFor();
  await el('account.button.005').click();
  const picker=page.getByRole('dialog');
  await picker.locator('.cc-sheet-address-edit').first().click();
  await el('address.button.015').filter({hasText:'Other QA area'}).click();
  assert.equal(await el('address.span.008').innerText(),'Other QA area');
  assert.equal(await el('address.input.035').inputValue(),'770 123 4567');
  await el('address.button.003').click();
  const currentAddress=picker.locator('.cc-sheet-address-select').first();
  assert.equal(await currentAddress.getAttribute('aria-pressed'),'true');
  await currentAddress.click();
  await page.getByRole('dialog').waitFor({state:'hidden'});
  console.log('PASS: reorder restores option counts, and name editing and saved-address selection use the customer contract');

  const mapOrigin=process.env.CC_USE_HOSTED_STAGING==='1' ? 'https://city-center-customer-web-staging.netlify.app' : base;
  const coveredPin={latitude:33.3128,longitude:44.3615};
  const outsidePin={latitude:33.49,longitude:44.58};
  const mapContext=await browser.newContext({viewport:{width:390,height:844},geolocation:outsidePin});
  mapContext.setDefaultTimeout(8000);
  await mapContext.grantPermissions(['geolocation'],{origin:mapOrigin});
  await mapContext.addInitScript(()=>{
    localStorage.setItem('cc.customer.session.v1',JSON.stringify({access_token:'fixture-only',expires_at:Date.now()/1000+3600,user:{id:'qa-map-user'}}));
  });
  let pinSaved=null;
  await mapContext.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin===mapOrigin && route.request().method()==='GET')return route.continue();
    if(url.hostname!=='crtaidddnnybksaupidx.supabase.co')return route.abort();
    const action=url.pathname.split('/').pop();
    if(action==='city-center-customer-public-api'){
      const areas=bootstrap.areas.map(area=>({...area,has_published_boundary:area.area==='QA2'}));
      return route.fulfill({json:{...bootstrap,areas}});
    }
    if(action==='delivery-location'){
      const {latitude,longitude}=route.request().postDataJSON();
      return route.fulfill({json:latitude<33.38 && longitude<44.41
        ? {status:'matched',area:{routingKey:'QA2',nameAr:'منطقة أخرى',nameEn:'Other QA area',deliveryFee:2000,baseEta:42}}
        : {status:'outside'}});
    }
    if(action==='address-save'){
      const input=route.request().postDataJSON();
      assert.equal(input.area,'QA2');
      assert.equal(input.useMapPin,true);
      assert.equal(input.street,'Sample map address');
      assert.equal(input.latitude,coveredPin.latitude);
      assert.equal(input.longitude,coveredPin.longitude);
      pinSaved={id:'qa-map-address',...input,city:'Baghdad',hasMapPin:true};
      return route.fulfill({json:{address:pinSaved,addresses:[pinSaved]}});
    }
    if(action==='profile')return route.fulfill({json:{customer,addresses:pinSaved?[pinSaved]:[]}});
    return mockCustomer(route);
  });
  try {
    const mapPage=await mapContext.newPage();
    mapPage.on('pageerror',e=>errors.push(e.message));
    await mapPage.goto(mapOrigin+'/account?lang=en');
    await mapPage.locator('[data-cc-element="account.button.005"]').click();
    await mapPage.getByRole('button',{name:'Add a new address',exact:true}).click();
    await mapPage.getByRole('button',{name:'Choose on map',exact:true}).click();
    await mapPage.getByTestId('delivery-pin-map').waitFor();
    await mapPage.getByRole('button',{name:'Use my location',exact:true}).click();
    const outside=mapPage.getByRole('button',{name:'Choose a location in our delivery area',exact:true});
    await outside.waitFor();
    assert.equal(await outside.isDisabled(),true);
    assert.equal(pinSaved,null);
    await mapContext.setGeolocation(coveredPin);
    await mapPage.getByRole('button',{name:'Use my location',exact:true}).click();
    const confirm=mapPage.getByRole('button',{name:'Confirm location',exact:true});
    await mapPage.getByRole('status').getByText('Other QA area',{exact:true}).waitFor();
    await confirm.click();
    assert.equal(await mapPage.locator('[data-cc-element="address.span.008"]').innerText(),'Other QA area');
    assert.equal(await mapPage.locator('[data-cc-element="address.button.015"]').count(),0);
    await mapPage.locator('[data-cc-element="address.input.027"]').fill('Sample map address');
    await mapPage.getByRole('button',{name:'Save address',exact:true}).click();
    await mapPage.waitForURL('**/account');
    assert.equal(pinSaved?.area,'QA2');
    console.log('PASS: the map blocks an outside pin and saves the area resolved by an inside pin');
  } finally {
    await mapContext.close();
  }

  await page.goto(base+'/account?lang=ar');
  await page.getByText('QA Revised',{exact:true}).waitFor();
  await capture('20-candidate-account');
  await page.getByRole('button',{name:'الشكاوى',exact:true}).click();
  await page.reload();
  await page.getByRole('button',{name:'اختر نوع الشكوى'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'اختر نوع الشكوى'}).isEnabled(),false);
  await page.getByRole('button',{name:/CC-12345/}).waitFor();
  await capture('23-candidate-complaint-form');
  await page.getByRole('button',{name:'تأخير بالتوصيل'}).click();
  await page.getByRole('button',{name:/CC-12345/}).click();
  await page.locator('#cc-complaint-details').fill('الطلب وصل متأخر أكثر من الوقت المتوقع.');
  await page.locator('#cc-complaint-photo').setInputFiles({
    name:'test.png',mimeType:'image/png',
    buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64'),
  });
  await capture('24-candidate-complaint-ready');
  await page.getByRole('button',{name:'أرسل الشكوى',exact:true}).click();
  await page.getByRole('button',{name:'أعد المحاولة',exact:true}).click();
  await page.getByText('CP-42',{exact:true}).waitFor();
  assert.equal(complaints.length,2);
  assert.deepEqual(complaints[0],complaints[1]);
  assert.equal(complaints[0].orderNo,'12345');
  assert.equal(complaints[0].photo.type,'image/png');
  await capture('25-candidate-complaint-sent');
  console.log('PASS: complaint with linked order and photo retries with the same payload and shows the saved reference');

  for(let i=0;i<10;i++)orders.set('unrelated-'+i,{orderNo:12500+i,status:'delivered',finalTotal:6000});
  orders.set('older-cancelled',{orderNo:12155,status:'cancelled',finalTotal:6000,branch:'Naseem'});
  await page.goto(base+'/orders?lang=en');
  await el('orders.div.005').filter({hasText:'CC-12155'}).getByRole('button',{name:'Contact support',exact:true}).click();
  await page.getByTestId('complaint-linked-order').filter({hasText:'CC-12155'}).waitFor();
  await page.getByRole('button',{name:'Other',exact:true}).click();
  await page.locator('#cc-complaint-details').fill('This question is about the cancelled order.');
  await page.getByRole('button',{name:'Send complaint',exact:true}).click();
  await page.getByText('CP-42',{exact:true}).waitFor();
  assert.equal(complaints.length,3);
  assert.equal(complaints[2].orderNo,'12155');
  assert.equal('branch' in complaints[2],false);
  await page.getByRole('button',{name:'Back to my account',exact:true}).click();
  await page.getByRole('button',{name:'Complaints',exact:true}).click();
  await page.getByRole('button',{name:'Other',exact:true}).click();
  assert.equal(await page.getByTestId('complaint-linked-order').count(),0);
  await page.locator('#cc-complaint-details').fill('This is a general support request.');
  await page.getByRole('button',{name:'Send complaint',exact:true}).click();
  await page.getByText('CP-42',{exact:true}).waitFor();
  assert.equal(complaints.length,4);
  assert.equal('orderNo' in complaints[3],false);
  orders.delete('older-cancelled');
  for(let i=0;i<10;i++)orders.delete('unrelated-'+i);
  console.log('PASS: support links the exact order from confirmation or history, survives reload, and allows unlinked account complaints');

  const guest=await browser.newContext({viewport:{width:430,height:900},deviceScaleFactor:2});
  await guest.route('**/*',mockCustomer);
  let guestProfile={...customer,firstName:'',lastName:''};
  await guest.route('**/profile',route=>route.fulfill({json:{customer:guestProfile,addresses}}));
  await guest.route('**/profile-update',route=>{
    const {firstName,lastName}=route.request().postDataJSON();
    guestProfile={...guestProfile,firstName,lastName};
    return route.fulfill({json:{customer:guestProfile}});
  });
  const guestPage=await guest.newPage();
  if(reviewScreens){
    await guestPage.goto(base+'/account?lang=ar');
    await guestPage.getByRole('button',{name:'دخول',exact:true}).waitFor();
    await capture('21-candidate-guest-account',guestPage);
  }
  await guestPage.goto(base+'/checkout?lang=en');
  await guestPage.waitForURL('**/sign-in');
  await guestPage.goto(base+'/menu?lang=en');
  await guestPage.locator('.cc-product-open').first().click();
  for(let index=0;index<4;index++)await guestPage.locator('[data-cc-element="item.button.043"]').first().click();
  await guestPage.locator('[data-cc-element="item.button.059"]').click();
  await guestPage.locator('[data-cc-element="shared.button.004"]').click();
  await guestPage.locator('[data-cc-element="cart.button.088"]').click();
  await guestPage.waitForURL('**/sign-in');
  await guestPage.locator('input[autocomplete="tel-national"]').fill('٠٧٧٠ ١٢٣ ٤٥٦٧');
  await guestPage.getByRole('button',{name:'Send code',exact:true}).click();
  assert.equal(await guestPage.getByRole('button',{name:/Resend in/}).isDisabled(),true);
  await guestPage.locator('input[autocomplete="one-time-code"]').fill('123456');
  await guestPage.getByRole('button',{name:'Verify and continue',exact:true}).click();
  await guestPage.getByRole('alert').filter({hasText:'The code is incorrect or expired.'}).waitFor();
  assert.equal(await guestPage.evaluate(()=>localStorage.getItem('cc.customer.session.v1')),null);
  await guestPage.locator('input[autocomplete="one-time-code"]').fill('٣١٤١٥٩');
  await guestPage.getByRole('button',{name:'Verify and continue',exact:true}).click();
  await guestPage.getByRole('heading',{name:'Complete your account'}).waitFor();
  await guestPage.reload();
  await guestPage.getByLabel('الاسم الأول').fill('Fixture');
  await guestPage.getByLabel('الاسم الأخير').fill('Customer');
  deliveryUnavailable=true;
  await guestPage.getByRole('button',{name:'Save and continue',exact:true}).click();
  await guestPage.getByRole('alert').filter({hasText:'Delivery is temporarily unavailable for this address'}).waitFor();
  assert.match(guestPage.url(),/\/cart$/);
  deliveryUnavailable=false;
  await guestPage.getByTestId('delivery-recovery').getByRole('button',{name:'Try again',exact:true}).click();
  await guestPage.waitForURL('**/checkout');
  const resumed=await guestPage.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:newly-signed-in')));
  assert.deepEqual(resumed.cart[0].optionIds,['salad','salad','salad','salad']);
  assert.equal(orders.size,1,'Signing in must only resume checkout, without placing an order');
  unavailableOnSubmit='item QA-1 is sold out for customer web at selected branch';
  await guestPage.locator('[data-cc-element="checkout.button.058"]').click();
  await guestPage.waitForURL('**/cart');
  await guestPage.getByRole('alert').filter({hasText:'QA meal is unavailable for this order. Review your cart.'}).waitFor();
  assert.deepEqual(await guestPage.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:newly-signed-in')).cart[0].optionIds),resumed.cart[0].optionIds);
  assert.equal(await guestPage.getByTestId('pending-order').count(),0);
  unavailableOnSubmit='';
  unavailableOnQuote='A selected modifier is unavailable at branch: سلطة لهانة';
  await guestPage.locator('[data-cc-element="cart.button.088"]').click();
  await guestPage.getByRole('alert').filter({hasText:'سلطة لهانة is unavailable for this order.'}).waitFor();
  unavailableOnQuote='';
  console.log('PASS: a stock rejection names the affected item or option and leaves the cart editable');
  await guest.close();
  console.log('PASS: guest checkout requires sign-in and resumes with the same cart');
  console.log('PASS: no available branch blocks checkout while retaining the cart for retry');

  if(reviewScreens){
    await page.goto(base+'/orders?lang=ar');
    await el('orders.button.013').first().waitFor();
    await capture('19-candidate-orders');
    await page.goto(base+'/account/edit-profile?lang=ar');
    await page.getByRole('heading',{level:1}).waitFor();
    await page.waitForFunction(()=>document.querySelector('.cc-profile-edit input[autocomplete="family-name"]')?.value==='Revised');
    await capture('22-candidate-edit-profile');
    await page.goto(base+'/account?lang=ar');
    await el('account.button.005').click();
    await page.getByRole('dialog').locator('.cc-sheet-address-select').first().waitFor();
    await capture('26-candidate-address-picker');
    await page.keyboard.press('Escape');
    await el('account.button.025').click();
    await page.locator('[data-screen-label="Language"]').waitFor();
    await capture('31-candidate-language-from-account');

    await page.goto(base+'/menu?lang=ar');
    await el('menu.button.041').first().click();
    await capture('14-candidate-quota-item');
    for(let index=0;index<4;index++)await el('item.button.043').first().click();
    await el('item.button.059').click();
    await el('shared.button.004').waitFor();
    await capture('10-candidate-menu-with-cart');
    await page.locator('.cc-bottom-nav').getByRole('button',{name:'الرئيسية',exact:true}).click();
    await page.locator('[data-screen-label="Home"]').waitFor();
    await capture('11-candidate-home-with-cart');
    await el('shared.button.004').click();
    await el('cart.button.088').waitFor();
    await capture('16-candidate-filled-cart');
    await el('cart.button.088').click();
    await el('checkout.button.058').waitFor();
    await capture('17-candidate-checkout');
    await el('checkout.button.058').click();
    await page.waitForURL('**/order-confirmed');
    await capture('18-candidate-confirmation');
  }

  await page.goto(base+'/staff/dialog-test');
  await page.evaluate(()=>{document.getElementById('userEditorModal').classList.remove('hidden');const input=document.querySelector('#userEditorModal input');input.focus();input.dataset.returnFocus='yes';window.alert('Invalid username');});
  await page.locator('#appNoticeOk').click();assert.equal(await page.locator('#userEditorModal').isVisible(),true);
  assert.equal(await page.locator('[data-return-focus="yes"]').evaluate(e=>e===document.activeElement),true);
  await page.evaluate(()=>window.alert('Second validation'));await page.keyboard.press('Tab');assert.equal(await page.locator('#appNoticeOk').evaluate(e=>e===document.activeElement),true);
  await page.keyboard.press('Escape');assert.equal(await page.locator('#userEditorModal').isVisible(),true);
  console.log('PASS: notice sits above editor, accepts clicks, traps Tab and restores focus without closing editor');

  const staffSource=await fs.readFile(path.join(staff,'app.js'),'utf8');
  const start=staffSource.indexOf('const onlineComplaintInbox='),end=staffSource.indexOf('const ORDER_ACTION_COMMANDS_KEY=');
  assert.ok(start>=0&&end>start,'Staff complaint UI is present in the normal app');
  await page.evaluate(photo=>{
    window.fixturePhoto=photo;
    document.body.replaceChildren(document.getElementById('dashboardOnlineComplaintCount'),document.getElementById('customerOnlineComplaints'));
  },complaints[0].photo);
  await page.addScriptTag({content:`(() => {
    const $=id=>document.getElementById(id);
    const state={page:'complaint'};
    const dashboardIsArabic=()=>false, dashboardText=(ar,en)=>en, currentRole=()=>'Call Center Agent';
    let liveToken='synthetic-inbox';
    const entry={id:'one',reference_no:42,status:'new',details:'Complaint from the website',photo_type:'image/png'};
    const orderFetch=async (action,{body})=>{
      if(action==='complaints-count')return {r:{ok:true},body:{count:Number(entry.status==='new')}};
      if(action==='complaints-list')return {r:{ok:true},body:{actorId:'me',complaints:[entry]}};
      if(action==='complaints-photo')return {r:{ok:true},body:window.fixturePhoto};
      if(JSON.parse(body).id!==entry.id)throw new Error('Incorrect complaint');
      if(action==='complaints-claim'){entry.status='in_progress';entry.claimed_by='me';}
      if(action==='complaints-resolve')entry.status='resolved';
      return {r:{ok:true},body:{}};
    };
    ${staffSource.slice(start,end)}
    window.qaComplaintInbox={pollOnlineComplaints,loadOnlineComplaints,clear:()=>{liveToken='';resetOnlineComplaints();}};
  })()`});
  await page.evaluate(async()=>{await qaComplaintInbox.pollOnlineComplaints();await qaComplaintInbox.loadOnlineComplaints();});
  assert.equal(await page.locator('#dashboardOnlineComplaintCount').textContent(),'1 new complaint');
  const inbox=page.locator('#customerOnlineComplaints');
  await inbox.getByRole('button',{name:'View photo'}).click();
  assert.match(await inbox.locator('img').getAttribute('src'),/^data:image\/png;base64,/);
  await inbox.getByRole('button',{name:'Take complaint'}).click();
  await inbox.getByRole('button',{name:'Mark resolved'}).click();
  await inbox.getByText(/Resolved/).waitFor();
  await page.evaluate(()=>qaComplaintInbox.clear());
  assert.equal(await inbox.locator('.online-complaint-row').count(),0);
  console.log('PASS: staff inbox counts, claims, opens a private photo, resolves and clears data at sign-out');
  assert.deepEqual(errors,[]);
}
try { await runScenarios(); }
finally {await browser.close();await new Promise(r=>server.close(r));}
