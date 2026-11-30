// Actual browser DOM/pagination. Mocked API, with all external traffic blocked.
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function checkClosedOrderRefresh(page){
 await page.evaluate(()=>{
  document.documentElement.lang='en';
  document.documentElement.dir='ltr';
  document.body.insertAdjacentHTML('beforeend','<section id="closed-view"><div id="closed-history"></div></section>');
  window.closedOrders=[{id:'previously-closed',status:'failed',branch:'Naseem'}];
  window.closedRequests=[];
  window.coreFetch=async url=>{
   const params=Object.fromEntries(new URL(url,'http://localhost').searchParams);
   closedRequests.push(params);
   const rows=params.cursor?[{id:'older-page',status:'cancelled'}]:closedOrders.slice();
   if(window.holdHistory){
    window.holdHistory=false;
    await new Promise(resolve=>{window.releaseHistory=resolve});
   }
   return {r:{ok:true},body:{rows,nextCursor:params.cursor?null:{id:'cursor-for-older-page'}}};
  };
  window.renderClosed=()=>CCOrderReads.mount(document.getElementById('closed-history'),{kind:'closed',branch:'Naseem'},(root,rows)=>{
   root.replaceChildren(...rows.map(order=>{
    const el=document.createElement('div');
    el.dataset.order=order.id;
    el.textContent=order.status;
    return el;
   }));
  });
  window.syncOrders=(working=closedOrders)=>{CCOrderReads.invalidate(working);renderClosed()};
  syncOrders();
 });
 const view=page.locator('#closed-view');
 const row=id=>view.locator('[data-order="'+id+'"]');
 await row('previously-closed').waitFor();
 await page.evaluate(()=>{
  syncOrders([...closedOrders,{id:'preparing',status:'accepted',branch:'Naseem'},{id:'other-branch',status:'failed',branch:'Other'}]);
 });
 assert.equal(await page.evaluate(()=>closedRequests.length),1,'Unrelated updates must not fetch closed history');
 await view.getByRole('searchbox').fill('QA customer');
 await view.locator('input[type=date]').fill('2026-11-30');
 await view.getByRole('button',{name:'Search / refresh'}).click();
 await page.waitForFunction(()=>closedRequests.length===2);
 await page.evaluate(()=>{
  window.holdHistory=true;
  closedOrders.push({id:'branch-rejected',status:'cancelled',branch:'Naseem'});
  syncOrders();
  closedOrders.push({id:'delivery-failed',status:'failed',branch:'Naseem'});
  syncOrders();
 });
 assert.equal(await page.evaluate(()=>closedRequests.length),3,'Automatic refresh must have only one request in flight');
 await page.evaluate(()=>window.releaseHistory());
 await row('delivery-failed').waitFor();
 assert.equal(await row('branch-rejected').innerText(),'cancelled');
 assert.equal(await row('delivery-failed').innerText(),'failed');
 assert.equal(await page.evaluate(()=>closedRequests.length),4,'An outcome received in flight needs one follow-up');
 assert.deepEqual(await page.evaluate(()=>closedRequests.at(-1)),{kind:'closed',branch:'Naseem',query:'QA customer',date:'2026-11-30'});

 await view.getByRole('button',{name:'Next',exact:true}).click();
 await row('older-page').waitFor();
 await page.evaluate(()=>{
  closedOrders.push({id:'closed-during-review',status:'cancelled',branch:'Naseem'});
  syncOrders();
  CCOrderReads.invalidate();
 });
 assert.equal(await page.evaluate(()=>closedRequests.length),5,'A live outcome must not reset older pages');
 assert.equal(await row('older-page').count(),1);
 await view.getByRole('button',{name:'Previous',exact:true}).click();
 await row('closed-during-review').waitFor();
 assert.equal(await view.getByRole('searchbox').inputValue(),'QA customer');
 assert.equal(await view.locator('input[type=date]').inputValue(),'2026-11-30');

 await page.evaluate(()=>{
  document.getElementById('closed-view').hidden=true;
  closedOrders.push({id:'closed-in-another-tab',status:'failed',branch:'Naseem'});
  syncOrders();
 });
 assert.equal(await page.evaluate(()=>closedRequests.length),6,'Closed history must wait until the tab is visible');
 await page.evaluate(()=>{document.getElementById('closed-view').hidden=false;renderClosed()});
 await row('closed-in-another-tab').waitFor();
 assert.equal(await page.evaluate(()=>closedRequests.length),7);
 console.log('PASS closed history refreshes for branch outcomes, coalesces in-flight updates, and preserves filters and pagination');
}
async function main(){
 const source=fs.readFileSync(path.resolve(__dirname,'../../staging-v10.73-v5.62/web/editable-source/order_reads.js'),'utf8');
 const server=http.createServer((req,res)=>{res.setHeader('Content-Type',(req.url==='/reads.js'?'application/javascript':'text/html')+'; charset=utf-8');res.end(req.url==='/reads.js'?source:'<!doctype html><html lang="en"><body><div id="history"></div></body></html>')});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,...(process.env.CC_BROWSER?{executablePath:process.env.CC_BROWSER}:{})});
 try{
  const context=await browser.newContext();await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(origin);
  await page.evaluate(()=>{
   window.liveToken='synthetic-a';window.state={};window.requests=[];window.fail=false;
   window.coreFetch=async url=>{
    const params=Object.fromEntries(new URL(url,'http://localhost').searchParams);requests.push(params);
    if(window.fail)throw new Error('offline');
    const second=!!params.cursor,rows=Array.from({length:second?3:50},(_,n)=>({id:(second?'page2-':'page1-')+n}));
    return {r:{ok:true},body:{rows,nextCursor:second?null:{id:'page1-49',at:'2025-01-01',asOf:'2026-09-05',scope:['','delivered','','','']}}};
   };
  });
  await page.addScriptTag({url:origin+'/reads.js'});
  await page.evaluate(()=>CCOrderReads.mount(document.getElementById('history'),{kind:'delivered'},(root,rows)=>root.innerHTML=rows.map(o=>'<div data-order="'+o.id+'">'+o.id+'</div>').join('')));
  await page.waitForSelector('[data-order="page1-49"]');assert.equal(await page.locator('[data-order]').count(),50);
  await page.getByRole('button',{name:'Next',exact:true}).click();await page.waitForSelector('[data-order="page2-2"]');assert.equal(await page.locator('[data-order]').count(),3);assert.equal(await page.getByRole('button',{name:'Next',exact:true}).isDisabled(),true);
  await page.getByRole('button',{name:'Previous',exact:true}).click();await page.waitForSelector('[data-order="page1-49"]');console.log('PASS real history Next/Previous replace page contents, never append unlimited rows');
  await page.getByRole('searchbox').fill('Arabic سلطة');await page.locator('input[type=date]').fill('2025-01-01');await page.getByRole('button',{name:'Search / refresh'}).click();
  await page.waitForFunction(()=>requests.at(-1).query==='Arabic سلطة');const request=await page.evaluate(()=>requests.at(-1));assert.equal(request.date,'2025-01-01');assert.equal(request.cursor,undefined);console.log('PASS history search/date reset the cursor and reach the server');
  await page.evaluate(()=>window.fail=true);await page.getByRole('button',{name:'Search / refresh'}).click();await page.getByRole('button',{name:'Retry',exact:true}).waitFor({state:'visible'});assert.match(await page.locator('[role=status]').innerText(),/stale/);assert.equal(await page.locator('[data-order]').count(),50);console.log('PASS offline history preserves the page and explicitly labels it stale');
  await page.evaluate(()=>{window.fail=false;liveToken='synthetic-b';CCOrderReads.reset()});assert.equal(await page.locator('[data-order]').count(),0);console.log('PASS account change clears historical customer/order data from DOM and cache');
  await page.evaluate(()=>{document.documentElement.lang='ar';document.documentElement.dir='rtl';CCOrderReads.mount(document.getElementById('history'),{kind:'delivered'},(root,rows)=>root.textContent=rows.length)});
  assert.equal(await page.getByRole('button',{name:'التالي',exact:true}).count(),1,await page.locator('body').innerHTML());assert.equal(await page.getByRole('searchbox').getAttribute('placeholder'),'ابحث في السجل');console.log('PASS Arabic history controls render without browser errors');
  await checkClosedOrderRefresh(page);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exitCode=1});
