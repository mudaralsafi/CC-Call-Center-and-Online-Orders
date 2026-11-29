// Deterministic browser integration: real built app + real adapters, isolated API fixtures.
// No customer data, orders, credentials or remote configuration are modified.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { loadTS } from './support/load-ts.mjs';
const require=createRequire(import.meta.url);
const {chromium,expect}=require(process.env.CC_PLAYWRIGHT_MODULE || '@playwright/test');
const root=path.resolve(import.meta.dirname,'..'),dist=path.join(root,'dist'),out=path.join(root,'test-results/settings');
await fs.mkdir(out,{recursive:true});
const {defaultConfig}=loadTS('src/config/defaultConfig.ts');
const original=structuredClone(defaultConfig);
let draft=structuredClone(original),published=structuredClone(original),failPublish=false,uploaded=0;
const payload=()=>({siteConfig:published,categories:[
  {id:'qa-category',name_ar:'وجبات الاختبار',name_en:'Test meals'},
  {id:'qa-burger',name_ar:'بركر',name_en:'Burger'},
], items:[
  ...Array.from({length:12},(_,i)=>({id:'qa-'+i,sku:'QA-'+i,category_id:'qa-category',name_ar:'وجبة '+i,name_en:'Meal '+i,price:5000+i*250,image_url:'/assets/logo-tight.png'})),
  {id:'qa-burger-1',sku:'QA-BURGER',category_id:'qa-burger',name_ar:'بركر اختبار',name_en:'QA burger',price:5500},
  {id:'qa-size-m',sku:'QA-SIZE-M',category_id:'qa-burger',name_ar:'طبق اختبار وسط',name_en:'QA platter medium',price:6000},
  {id:'qa-size-l',sku:'QA-SIZE-L',category_id:'qa-burger',name_ar:'طبق اختبار كبير',name_en:'QA platter large',price:8000},
],
  areas:[{id:'qa-area',name_ar:'منطقة الاختبار',name_en:'Test area',delivery_fee:1000,base_eta_minutes:30}],services:['delivery'],settings:{default_min_order:0},paymentMethods:['cash']});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(dist,'.'+pathname);
 if(!file.startsWith(dist+path.sep)&&file!==dist){res.writeHead(404).end();return;}
 try {const stat=await fs.stat(file);if(!stat.isFile())throw new Error();res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file));}
 catch{res.setHeader('Content-Type','text/html');res.end(await fs.readFile(path.join(dist,'index.html')));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=process.env.CC_APPEARANCE_STAGING==='1'
 ? 'https://city-center-customer-web-staging.netlify.app' : 'http://127.0.0.1:'+server.address().port;
const exe=process.env.CC_BROWSER_EXE||(process.platform==='win32'?'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe':undefined);
const browser=await chromium.launch(exe?{executablePath:exe,headless:true,ignoreDefaultArgs:['--headless=old'],args:['--headless=new']}:{headless:true});
const errors=[],results=[];
async function fixtures(context){
 context.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
 await context.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin===base)return route.continue();
  if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com')return route.continue();
  if(url.hostname!=='crtaidddnnybksaupidx.supabase.co')throw new Error('Unexpected external host: '+url.hostname);
  const action=url.pathname.split('/').pop();
  let data={},status=200;
  if(action==='city-center-customer-public-api')data=payload();
  else if(action==='ordering-status')data={acceptingOrders:true};
  else if(action==='site-config-draft'){
   if(request.method()==='PUT')draft=JSON.parse(request.postData()).config;
   data={config:draft};
  }else if(action==='site-config-publish'){
   if(failPublish){status=503;data={error:'QA unavailable'};}
   else {published=JSON.parse(request.postData()).config;draft=structuredClone(published);data={config:published};}
  }else if(action==='theme-asset'){
   uploaded++;
   const asset=request.postDataBuffer()?.includes(Buffer.from('filename="hero-food.webp"'))?'hero-food.webp':'logo-tight.png';
   data={imageUrl:base+'/assets/'+asset,imagePath:'qa-only',assetKey:'qa'};
  }
  else {status=401;data={error:'Fixture sign-in required'};}
  return route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
 });
}
try {
 for(const width of [360,390,430,480]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:true,hasTouch:true,deviceScaleFactor:2});await fixtures(context);
  const page=await context.newPage();await page.goto(base+'/?lang=ar');await page.locator('[data-screen-label="Home"]').waitFor();
  assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
  const foundation=await page.locator('.cc-root').evaluate(el=>{
   const style=getComputedStyle(el);
   return {width:el.getBoundingClientRect().width,bg:style.backgroundColor,body:style.fontFamily,
    heading:getComputedStyle(el.querySelector('h2')).fontFamily,accent:style.getPropertyValue('--cc-accent').trim()};
  });
  assert.equal(foundation.width,Math.min(width,430));
  assert.equal(foundation.bg,'rgb(245, 244, 243)');
  assert.equal(foundation.accent,'#d42a10');
  assert.match(foundation.body,/IBM Plex Sans Arabic/);
  assert.match(foundation.heading,/Noto Kufi Arabic/);
  assert.doesNotMatch(await page.locator('meta[name="viewport"]').getAttribute('content'),/user-scalable\s*=\s*no|maximum-scale/);
  assert.equal(await page.locator('.cc-root').evaluate(el=>getComputedStyle(el).touchAction),'manipulation');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.ok(await page.locator('.cc-root').evaluate(el=>{
   const touches=[new Touch({identifier:1,target:el}),new Touch({identifier:2,target:el})];
   return el.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,cancelable:true,touches}))
    && el.dispatchEvent(new TouchEvent('touchmove',{bubbles:true,cancelable:true,touches}))
    && el.dispatchEvent(new Event('gesturestart',{bubbles:true,cancelable:true}));
  }));
  const cdp=await context.newCDPSession(page);
  await page.goto(base+'/?lang=ar');
  await page.locator('.cc-promo-rail').waitFor();
  assert.equal(await page.locator('.cc-home-header .cc-delivery-pill').count(),1);
  assert.ok(await page.locator('.cc-home-category-grid > button').count()>1);
  if(width===390){
   await page.locator('.cc-delivery-pill button').tap();
   await page.getByRole('dialog').waitFor();
   await page.keyboard.press('Escape');
   await page.getByRole('dialog').waitFor({state:'hidden'});
  }
  await page.screenshot({path:path.join(out,'before-scroll-'+width+'.png')});
  await page.locator('.cc-bottom-nav [data-cc-element="shared.button.010"]').tap();
  await page.locator('.cc-catalog-sticky').waitFor();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:width/2,y:550}]});
  for(let y=520;y>=220;y-=30){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:width/2,y}]});await new Promise(resolve=>setTimeout(resolve,20));}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const scrollState=await page.evaluate(()=>({y:scrollY,height:document.documentElement.scrollHeight,view:innerHeight,body:getComputedStyle(document.body).overflow,touch:getComputedStyle(document.body).touchAction}));
  console.log('Scroll check',width,scrollState);
  await page.waitForFunction(()=>scrollY>0,{},{timeout:3000});
  await page.goto(base+'/menu?lang=ar');
  await page.locator('.cc-catalog-sticky').waitFor();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>scrollTo({top:650,behavior:'instant'}));
  await page.locator('.cc-catalog-top').click();
  await page.waitForFunction(()=>scrollY<2,{},{timeout:5000});
  await page.screenshot({path:path.join(out,'mobile-'+width+'.png'),fullPage:false});
  await page.locator('[data-cc-element="menu.button.041"]').first().click();await page.locator('[data-screen-label="Item"]').waitFor();
  assert.equal(await page.locator('.cc-item-hero').evaluate(el=>el.offsetHeight),290);
  const field=page.locator('[data-cc-element="item.textarea.048"]');await field.fill('اختبار');await field.focus();
  assert.ok(await field.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=16));assert.equal(await page.evaluate(()=>visualViewport.scale),1);
  await page.goto(base+'/account?lang=en');await page.locator('[data-screen-label="Account"]').waitFor();assert.equal(await page.locator('html').getAttribute('dir'),'ltr');
  if(width===390){
   await page.locator('.cc-bottom-nav').getByRole('button',{name:'Home',exact:true}).tap();
   await page.locator('.cc-home-category-grid').getByRole('button',{name:'Burger',exact:true}).tap();
   assert.equal(new URL(page.url()).pathname,'/menu');
   await page.locator('.cc-category-chip[aria-current][aria-label="Burger"]').waitFor();
   const products=page.locator('[data-cc-element="menu.button.041"]');
   await products.filter({hasText:'QA burger'}).waitFor();
   assert.equal(await page.locator('[data-category-id]').count(),2,'catalog remains one continuous menu');
   assert.equal(await products.count(),14);
   const illustration=page.locator('.cc-product-card').filter({hasText:'QA burger'}).locator('img');
   assert.match(await illustration.getAttribute('src'),/03-burger\.svg$/);
   await products.filter({hasText:'QA platter'}).click();
   const size=page.locator('.cc-size-picker');
   assert.equal(await size.getByRole('radio',{name:/Medium/}).isChecked(),true);
   await size.getByText('Large',{exact:true}).click();
   assert.equal(await size.getByRole('radio',{name:/Large/}).isChecked(),true);
   assert.equal(new URL(page.url()).pathname,'/item/qa-size-l');
   await page.locator('[data-cc-element="item.button.059"]').click();
   await products.filter({hasText:'QA platter'}).waitFor();
   const guest=await page.evaluate(()=>JSON.parse(localStorage.getItem('cc.customer.cart.v1:guest')));
   assert.equal(guest.cart[0].itemKey,'qa-size-l');
   const burgerAdd=page.locator('.cc-product-card').filter({hasText:'QA burger'}).getByRole('button',{name:'Add QA burger'});
   await burgerAdd.click();
   await burgerAdd.click();
   assert.equal(await burgerAdd.innerText(),'×2');
   assert.equal(await page.getByRole('searchbox').count(),0,'the catalog matches the approved header');
   await context.clearCookies();
   await page.evaluate(()=>localStorage.removeItem('cc.welcome.completed'));
   await page.goto(base+'/');
   const language=page.locator('[data-screen-label="Language"]');
   await language.getByRole('radio',{name:'English'}).check();
   await language.getByRole('button',{name:/Continue|متابعة/}).click();
   await page.locator('[data-screen-label="Welcome"]').getByRole('button',{name:'Continue as a guest'}).click();
   await page.locator('[data-screen-label="Home"]').waitFor();
   await page.reload();
   await page.locator('[data-screen-label="Home"]').waitFor();
   assert.equal(await page.locator('html').getAttribute('dir'),'ltr');
  }
  results.push('PASS mobile '+width+': no overflow, zoom permitted, scroll, tap, focus >=16px, Arabic/English');await context.close();
 }
 const context=await browser.newContext({viewport:{width:1600,height:1050}});await fixtures(context);
 await context.addInitScript((fixtureOrigin)=>{
  if(location.origin===fixtureOrigin && location.pathname==='/admin'){
   sessionStorage.setItem('cc.customer.admin.token.v1','isolated-browser-fixture');
  }
 },base);
 const page=await context.newPage();await page.goto(base+'/admin');
 await page.getByRole('button',{name:'English UI',exact:true}).click();
 await page.getByRole('button',{name:'Publish',exact:true}).waitFor();
 await page.getByRole('button',{name:/Page elements/}).click();
 await page.locator('[data-element-option="shared.span.013"]').click();
 const editor=page.locator('[data-selected-element="shared.span.013"]');
 await editor.locator('input').nth(0).fill('قائمتي الخاصة');await editor.locator('input').nth(1).fill('Custom menu');
 const fontLabel=editor.locator('label').filter({has:page.locator('div',{hasText:/^Font size$/})});
 await fontLabel.locator('input').fill('18px');
 const preview=page.frameLocator('iframe');
 await preview.locator('[data-cc-element="shared.span.013"]').filter({hasText:'قائمتي الخاصة'}).waitFor();
 await page.getByRole('button',{name:/Home page/}).click();
 await page.locator('input[type="file"]').nth(1).setInputFiles(path.join(root,'public/assets/hero-food.webp'));
 async function appearance(surface,lang,width){
  const text=({ar:'قائمتي الخاصة',en:'Custom menu'})[lang];
  const label=surface.locator('[data-cc-element="shared.span.013"]').filter({hasText:text});
  await label.waitFor();
  const image=surface.locator('.cc-feature-photo img');
  const filename=width===390?'hero-food.webp':'logo-tight.png';
  await expect(image).toHaveJSProperty('currentSrc',base+'/assets/'+filename);
  await image.evaluate(el=>el.decode());
  return label.evaluate(el=>({
   text:el.textContent,language:document.documentElement.lang,direction:document.documentElement.dir,
   viewport:innerWidth,font:getComputedStyle(el).fontSize,
   image:new URL(document.querySelector('.cc-feature-photo img').currentSrc).pathname,
  }));
 }
 const expected=(lang,width)=>({text:lang==='ar'?'قائمتي الخاصة':'Custom menu',language:lang,direction:lang==='ar'?'rtl':'ltr',
  viewport:width,font:'18px',image:width===390?'/assets/hero-food.webp':'/assets/logo-tight.png'});
 async function previewMode(lang,width){
  const device=page.getByRole('button',{name:width===390?'Mobile 390':'Desktop',exact:true});
  const language=page.getByRole('button',{name:lang.toUpperCase(),exact:true});
  await device.click();await language.click();
  await preview.locator('html').evaluate((html,width)=>new Promise((resolve,reject)=>{
   const window=html.ownerDocument.defaultView;
   if(window.innerWidth===width)return resolve();
   const timer=window.setTimeout(()=>reject(new Error('Preview viewport did not resize')),2000);
   window.addEventListener('resize',()=>{window.clearTimeout(timer);resolve();},{once:true});
  }),width);
 }
 await preview.locator('.cc-feature-photo source[srcset$="/assets/hero-food.webp"]').waitFor({state:'attached'});
 assert.deepEqual(await appearance(preview,'ar',390),expected('ar',390));
 await page.getByRole('button',{name:'Save draft',exact:true}).click();await page.getByText('Draft saved',{exact:true}).waitFor();
 assert.equal(draft.elements['shared.span.013'].text.en,'Custom menu');
 assert.match(draft.assets['home.hero'].srcMobile,/\/assets\/hero-food\.webp$/);
 assert.deepEqual(draft.items,[],'design saves should exclude the runtime catalog');
 assert.equal(published.elements,undefined);
 await page.reload();await page.getByRole('button',{name:'English UI',exact:true}).click();
 assert.deepEqual(await appearance(preview,'ar',390),expected('ar',390));
 await page.getByRole('button',{name:'Publish',exact:true}).click();await page.getByText('Published',{exact:true}).waitFor();
 const customer=await context.newPage();
 for(const width of [390,1280]){
  await customer.setViewportSize({width,height:width===390?844:800});
  for(const lang of ['ar','en']){
   await previewMode(lang,width);
   assert.deepEqual(await appearance(preview,lang,width),expected(lang,width));
   await customer.goto(base+'/?lang='+lang);
   assert.deepEqual(await appearance(customer,lang,width),expected(lang,width));
  }
 }
 assert.equal(await page.evaluate(()=>localStorage.getItem('cc.locale')),'en');
 await previewMode('ar',390);
 assert.equal(await page.evaluate(()=>localStorage.getItem('cc.locale')),'en','the preview should not change the public language');
 await page.setViewportSize({width:820,height:1000});
 assert.deepEqual(await appearance(preview,'ar',390),expected('ar',390));
 await page.setViewportSize({width:1600,height:1050});
 await page.getByRole('button',{name:'Select an element',exact:true}).click();await preview.locator('[data-cc-element="shared.svg.012"]').click();
 await page.locator('[data-selected-element="shared.svg.012"]').waitFor();
 const icon=page.locator('[data-selected-element="shared.svg.012"]');await icon.getByText('Element image / replace icon',{exact:true}).click();
 await icon.locator('input[type="file"]').first().setInputFiles(path.join(root,'public/assets/logo-tight.png'));
 await page.locator('[data-selected-element="shared.svg.012"] img[src$="/assets/logo-tight.png"]').waitFor();
 assert.equal(uploaded,2);await preview.locator('img[data-cc-element="shared.svg.012"]').waitFor();
 failPublish=true;await page.getByRole('button',{name:'Publish',exact:true}).click();await page.getByText(/Save failed/).waitFor();await page.getByRole('alert').filter({hasText:'QA unavailable'}).waitFor();assert.equal(published.elements['shared.svg.012'],undefined);failPublish=false;
 await page.screenshot({path:path.join(out,'admin-element-editor.png'),fullPage:false});
 results.push('PASS admin live photo and text, mobile-only image, draft/reload/publish, Arabic and English at phone and desktop widths, locale isolation, uploaded icon and publish failure');
 await context.close();assert.deepEqual(errors,[],'browser runtime errors');
 await fs.writeFile(path.join(out,'results.json'),JSON.stringify({results,errors},null,2));console.log(results.join('\n'));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
