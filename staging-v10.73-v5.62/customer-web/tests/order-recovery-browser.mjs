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
const complaints=[];let loseComplaintResponse=true;
let deliveryUnavailable=false;
let profilePause;
let customer={id:'qa-customer',firstName:'QA',lastName:'Customer',phone:'07701234567',canOrder:true};
const addresses=[{id:'qa-address',area:'QA',street:'QA',details:'',city:'Baghdad',label:'QA'}];
const bootstrap={categories:[{id:'qa-cat',name_ar:'اختبار',name_en:'Test'}],items:[{id:'qa-meal',sku:'QA-1',category_id:'qa-cat',name_ar:'وجبة اختبار',name_en:'QA meal',price:5000}],modifierGroups:[{id:'qa-group',item_id:'qa-meal',name_ar:'اختيارات',name_en:'Choices',min_select:4,max_select:4}],modifierOptions:[{id:'salad',group_id:'qa-group',name_ar:'سلطة',name_en:'Salad',price_delta:0,repeatable:true,max_quantity:4},{id:'hummus',group_id:'qa-group',name_ar:'حمص',name_en:'Hummus',price_delta:0,repeatable:true,max_quantity:1}],areas:[{id:'qa-area',area:'QA',name_ar:'اختبار',name_en:'QA',delivery_fee:1000},{id:'qa-area-other',area:'QA2',name_ar:'منطقة أخرى',name_en:'Other QA area',delivery_fee:2000}],settings:{default_min_order:0},paymentMethods:['cash'],services:['delivery']};
const context=await browser.newContext({viewport:{width:430,height:900},deviceScaleFactor:2});
context.setDefaultTimeout(8000);
const mockCustomer=async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.hostname==='127.0.0.1')return route.continue();
  if(url.hostname!=='crtaidddnnybksaupidx.supabase.co')return route.abort();
  const action=url.pathname.split('/').pop();let data={};
  if(action==='city-center-customer-public-api')data=bootstrap;
  else if(action==='ordering-status')data={acceptingOrders};
  else if(action==='token')data={access_token:'fixture-only',expires_at:Date.now()/1000+3600,user:{id:'newly-signed-in'}};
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
  else if(action==='complaint-submit'){
    complaints.push(JSON.parse(req.postData()));
    if(loseComplaintResponse){loseComplaintResponse=false;return route.abort();}
    data={reference:'CP-42'};
  }
  else if(action==='quote'){
    if(!acceptingOrders)return route.fulfill({status:409,contentType:'application/json',body:'{"error":"Delivery channel is disabled"}'});
    if(deliveryUnavailable)return route.fulfill({status:409,contentType:'application/json',body:'{"error":"No customer-web branch is available"}'});
    data={quote:{subtotal:5000,deliveryFee:1000,discount:0,finalTotal:6000,branch:'QA',eta:30}};
  }
  else if(action==='create-order'){
    const payload=JSON.parse(req.postData());sent.push(payload);
    if(!acceptingOrders&&!orders.has(payload.clientRequestId))return route.fulfill({status:422,contentType:'application/json',body:'{"error":"Delivery channel is disabled"}'});
    if(!orders.has(payload.clientRequestId))orders.set(payload.clientRequestId,{
      orderNo:12345,status:'waiting',finalTotal:6000,
      items:payload.items.map(item=>({...item,modifiers:item.optionIds.map(optionId=>({optionId}))})),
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
const el=id=>page.locator('[data-cc-element="'+id+'"]');
const reviewScreens=process.env.CC_COMPLAINT_REVIEW_DIR;
async function capture(name,target=page){
  if(reviewScreens){
    await target.evaluate(()=>document.fonts.ready);
    await target.screenshot({path:path.join(reviewScreens,name+'.png'),fullPage:true});
  }
}
try {
  await page.goto(base+'/menu?lang=en');await el('menu.button.041').click();
  await el('item.button.043').nth(1).click();
  await el('item.button.043').nth(1).click(); // Its single portion still counts as one choice.
  for(let i=0;i<4;i++)await el('item.button.043').nth(0).click(); // The fourth attempt exceeds the group cap.
  await el('item.textarea.048').fill('No salt');
  await el('item.button.059').click();
  await el('shared.button.004').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:qa-user')));
  assert.deepEqual(saved.cart[0].optionIds,['salad','salad','salad','hummus']);assert.equal(saved.cart[0].note,'No salt');
  assert.equal(saved.cart[0].notes[0], '3 × Salad، 1 × Hummus');
  assert.equal(await el('cart.div.015').evaluate(element=>getComputedStyle(element).display),'block');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true,'Filled cart fits the mobile viewport');
  let resumeProfile;
  profilePause=new Promise(resolve=>{resumeProfile=resolve});
  try {
    await page.reload();await el('cart.button.088').waitFor();
    assert.equal(await el('cart.button.088').isDisabled(),true,'Checkout waits for the saved address after refresh');
  } finally {
    resumeProfile();
    profilePause=undefined;
  }
  assert.match(await page.locator('body').innerText(),/Salad/);
  const pauseNotice=page.locator('.cc-ordering-paused');
  const pulse=()=>page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  const readCart=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:qa-user')));
  acceptingOrders=false;
  await pulse();await pauseNotice.filter({hasText:'Online ordering is temporarily paused'}).waitFor();
  assert.equal(await el('cart.button.088').isDisabled(),true);
  assert.deepEqual(await readCart(),saved);
  await page.goto(base+'/menu?lang=ar');
  await pauseNotice.filter({hasText:'الطلبات أونلاين متوقفة مؤقتاً'}).waitFor();
  await el('menu.button.041').waitFor();
  await page.goto(base+'/cart?lang=en');await pauseNotice.waitFor();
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
  console.log('PASS: online pause is bilingual, keeps the same cart across reload, and checkout reopens with the same order details');
  await el('cart.button.088').click();await el('checkout.button.058').click();
  await page.getByTestId('pending-order').getByRole('button').waitFor({state:'visible'});
  await page.waitForFunction(()=>!document.querySelector('[data-testid="pending-order"] button').disabled);
  acceptingOrders=false;
  await page.reload();await pauseNotice.waitFor();await page.getByTestId('pending-order').getByRole('button').click();
  await page.waitForURL('**/order-confirmed');
  acceptingOrders=true;
  await pulse();
  assert.equal(orders.size,1);assert.equal(sent.length,2);assert.deepEqual(sent[0],sent[1]);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:qa-user')).cart.length),0);
  console.log('PASS: cart/options/notes survive refresh; lost response retries one identical order after refresh');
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
      await summary.getByText(labels[column]+' · Naseem',{exact:true}).waitFor();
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
  await page.goto(base+'/account?lang=en');
  const notificationSwitch=page.getByRole('switch',{name:/notifications/i});
  assert.equal(await notificationSwitch.getAttribute('aria-checked'),'true');
  await notificationSwitch.click();
  assert.equal(await notificationSwitch.getAttribute('aria-checked'),'false');
  await page.getByRole('button',{name:'Edit',exact:true}).click();
  await page.getByRole('textbox',{name:'Name',exact:true}).fill('QA Revised');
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

  const guest=await browser.newContext({viewport:{width:430,height:900},deviceScaleFactor:2});
  await guest.route('**/*',mockCustomer);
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
  await guestPage.locator('input[type="email"]').fill('guest@example.test');
  await guestPage.getByRole('button',{name:'Continue',exact:true}).click();
  await guestPage.locator('input[type="password"]').fill('only-for-qa');
  deliveryUnavailable=true;
  await guestPage.getByRole('button',{name:'Sign in',exact:true}).click();
  await guestPage.getByRole('alert').filter({hasText:'Delivery is temporarily unavailable for this address'}).waitFor();
  assert.match(guestPage.url(),/\/cart$/);
  deliveryUnavailable=false;
  await guestPage.locator('[data-cc-element="cart.button.088"]').click();
  await guestPage.waitForURL('**/checkout');
  const resumed=await guestPage.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:newly-signed-in')));
  assert.deepEqual(resumed.cart[0].optionIds,['salad','salad','salad','salad']);
  assert.equal(orders.size,1,'Signing in must only resume checkout, without placing an order');
  await guest.close();
  console.log('PASS: guest checkout requires sign-in and resumes with the same cart');
  console.log('PASS: no available branch blocks checkout while retaining the cart for retry');

  if(reviewScreens){
    await page.goto(base+'/orders?lang=ar');
    await el('orders.button.013').first().waitFor();
    await capture('19-candidate-orders');
    await page.goto(base+'/account/edit-profile?lang=ar');
    await page.getByRole('heading',{level:1}).waitFor();
    await page.waitForFunction(()=>document.querySelector('.cc-profile-edit input[autocomplete="name"]')?.value==='QA Revised');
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
} finally {await browser.close();await new Promise(r=>server.close(r));}
