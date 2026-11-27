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
let customer={id:'qa-customer',firstName:'QA',lastName:'Customer',phone:'07701234567',canOrder:true};
const addresses=[{id:'qa-address',area:'QA',street:'QA',details:'',city:'Baghdad',label:'QA'}];
const bootstrap={categories:[{id:'qa-cat',name_ar:'اختبار',name_en:'Test'}],items:[{id:'qa-meal',sku:'QA-1',category_id:'qa-cat',name_ar:'وجبة اختبار',name_en:'QA meal',price:5000}],modifierGroups:[{id:'qa-group',item_id:'qa-meal',name_ar:'اختيارات',name_en:'Choices',min_select:4,max_select:4}],modifierOptions:[{id:'salad',group_id:'qa-group',name_ar:'سلطة',name_en:'Salad',price_delta:0},{id:'hummus',group_id:'qa-group',name_ar:'حمص',name_en:'Hummus',price_delta:0}],areas:[{id:'qa-area',area:'QA',name_ar:'اختبار',name_en:'QA',delivery_fee:1000},{id:'qa-area-other',area:'QA2',name_ar:'منطقة أخرى',name_en:'Other QA area',delivery_fee:2000}],settings:{default_min_order:0},paymentMethods:['cash'],services:['delivery']};
const context=await browser.newContext({viewport:{width:430,height:900},deviceScaleFactor:2});
context.setDefaultTimeout(8000);
await context.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.hostname==='127.0.0.1')return route.continue();
  if(url.hostname!=='crtaidddnnybksaupidx.supabase.co')return route.abort();
  const action=url.pathname.split('/').pop();let data={};
  if(action==='city-center-customer-public-api')data=bootstrap;
  else if(action==='profile')data={customer,addresses};
  else if(action==='profile-update'){
    const {firstName,lastName}=JSON.parse(req.postData());
    customer={...customer,firstName,lastName};data={customer};
  }
  else if(action==='orders')data={orders:[...orders.values()]};
  else if(action==='track')data={order:[...orders.values()][0]};
  else if(action==='quote')data={quote:{subtotal:5000,deliveryFee:1000,discount:0,finalTotal:6000,branch:'QA',eta:30}};
  else if(action==='create-order'){
    const payload=JSON.parse(req.postData());sent.push(payload);
    if(!orders.has(payload.clientRequestId))orders.set(payload.clientRequestId,{
      orderNo:12345,status:'waiting',finalTotal:6000,
      items:payload.items.map(item=>({...item,modifiers:item.optionIds.map(optionId=>({optionId}))})),
    });
    if(loseResponse){loseResponse=false;return route.abort();}
    data={order:orders.get(payload.clientRequestId)};
  }else return route.fulfill({status:401,contentType:'application/json',body:'{"error":"Fixture only"}'});
  return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
});
await context.addInitScript(()=>{
  localStorage.setItem('cc.customer.session.v1',JSON.stringify({access_token:'fixture-only',expires_at:Date.now()/1000+3600,user:{id:'qa-user'}}));
});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
const el=id=>page.locator('[data-cc-element="'+id+'"]');
try {
  await page.goto(base+'/menu?lang=en');await el('menu.button.041').click();
  for(let i=0;i<3;i++)await el('item.button.043').nth(0).click();
  await el('item.button.043').nth(1).click();await el('item.textarea.048').fill('No salt');
  await el('item.button.059').click();
  await el('shared.button.004').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:qa-user')));
  assert.deepEqual(saved.cart[0].optionIds,['salad','salad','salad','hummus']);assert.equal(saved.cart[0].note,'No salt');
  await page.reload();await el('cart.button.088').waitFor();
  assert.match(await page.locator('body').innerText(),/Salad/);
  await el('cart.button.088').click();await el('checkout.button.058').click();
  await page.getByTestId('pending-order').getByRole('button').waitFor({state:'visible'});
  await page.waitForFunction(()=>!document.querySelector('[data-testid="pending-order"] button').disabled);
  await page.reload();await page.getByTestId('pending-order').getByRole('button').click();
  await page.waitForURL('**/order-confirmed');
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
  await page.goto(base+'/staff/dialog-test');
  await page.evaluate(()=>{document.getElementById('userEditorModal').classList.remove('hidden');const input=document.querySelector('#userEditorModal input');input.focus();input.dataset.returnFocus='yes';window.alert('Invalid username');});
  await page.locator('#appNoticeOk').click();assert.equal(await page.locator('#userEditorModal').isVisible(),true);
  assert.equal(await page.locator('[data-return-focus="yes"]').evaluate(e=>e===document.activeElement),true);
  await page.evaluate(()=>window.alert('Second validation'));await page.keyboard.press('Tab');assert.equal(await page.locator('#appNoticeOk').evaluate(e=>e===document.activeElement),true);
  await page.keyboard.press('Escape');assert.equal(await page.locator('#userEditorModal').isVisible(),true);
  console.log('PASS: notice sits above editor, accepts clicks, traps Tab and restores focus without closing editor');
  assert.deepEqual(errors,[]);
} finally {await browser.close();await new Promise(r=>server.close(r));}
