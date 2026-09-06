// Real Chromium IndexedDB + UI, localhost only. No Staging/Live requests or data.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const source=path.resolve(__dirname,'../../staging-v10.73-v5.62/web/editable-source');
const saved=new Map(),writes=new Map(),hold=new Map(),results=[];let browser,server;
const fixture=`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>body{font-family:Arial;background:#f1f4f8}.hidden{display:none}#callApp{margin:20px;padding:24px;background:white}button{padding:15px}</style><link rel="stylesheet" href="/order_submission_ui.css"><header style="margin:20px">City Center — LOCAL TEST</header><main id="callApp"><h2>طلب جديد</h2><p>تبقى هذه الصفحة متاحة أثناء إرسال الطلب السابق.</p><button id="nextOrder">طلب جديد</button></main><script>var liveToken='synthetic-session';var state={sessionUser:{id:'synthetic-agent'}};var ORDER_API=location.origin+'/orders';function currentRole(){return 'Call Center Agent'};function applyAtomicOrder(o){window.lastApplied=o};window.CCI18N={language:'ar'};</script><script src="/durable_outbox.js"></script><script src="/order_submission_ui.js"></script></html>`;
async function until(fn){for(let i=0;i<100;i++){if(await fn())return;await new Promise(r=>setTimeout(r,100));}throw new Error('Timed out waiting for assertion');}
async function check(name,fn){await fn();results.push(name);console.log('PASS: '+name);}
function payload(id){return {clientRequestId:id,order:{firstName:'اختبار',phone:'07000000000',branch:'فرع تجريبي',items:[{name:'مقبلات',qty:1,modifiers:[{name:'سلطة',quantity:3}]}],generalNotes:'بدون ملح',finalTotal:5000}};}
(async()=>{
 server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname.startsWith('/full/')){
   const file=path.resolve(source,url.pathname.slice(6)||'index.html');
   if(file.startsWith(source+path.sep)&&/\.(html|js|css|svg|png|jpg|woff2)$/.test(file)&&fs.existsSync(file)){
    res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'application/octet-stream');res.end(fs.readFileSync(file));return;
   }
   res.writeHead(404);res.end();return;
  }
  if(url.pathname.startsWith('/orders/')){
   let raw='';for await(const chunk of req)raw+=chunk;const b=JSON.parse(raw),action=url.pathname.split('/').pop();
   const reply=value=>{res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(value));};
   if(action==='submission'){reply(saved.has(b.requestId)?{found:true,...saved.get(b.requestId)}:{found:false});return;}
   const id=b.clientRequestId||b.idempotencyKey;writes.set(id,(writes.get(id)||0)+1);
   const result={order:{id:'order-'+id,orderNo:100+writes.size,status:'waiting',...b.order},updatedAt:'2026-09-05T10:00:00Z'};
   saved.set(id,result);
   if(id==='slow-first'){hold.set(id,()=>reply(result));return;}
   // A truncated JSON response after commit: no browser-level socket replay.
   if(id==='lost-response'&&writes.get(id)===1){res.writeHead(200,{'Content-Type':'application/json'});res.end('{');return;}
   reply(result);return;
  }
  if(url.pathname==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fixture);return;}
  const name=url.pathname.slice(1);
  if(['durable_outbox.js','order_submission_ui.js','order_submission_ui.css'].includes(name)){res.setHeader('Content-Type',name.endsWith('.css')?'text/css':'text/javascript');res.end(fs.readFileSync(path.join(source,name)));return;}
  res.writeHead(404);res.end();
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,...(process.env.CC_TEST_BROWSER?{executablePath:process.env.CC_TEST_BROWSER}:{})});
 const context=await browser.newContext({viewport:{width:1366,height:768}});
 await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base);
 const enqueue=(p,id)=>p.evaluate(async b=>{const start=performance.now();await CCOrderSubmissions.enqueue('create',b,{name:'اختبار',phone:'07000000000',branch:'فرع تجريبي'});return performance.now()-start;},payload(id));
 await check('real browser: local handoff is not blocked by slow response; next order confirms',async()=>{
  const elapsed=await enqueue(page,'slow-first');assert(elapsed<1500,'local handoff took '+elapsed+'ms');
  await until(()=>hold.has('slow-first'));await enqueue(page,'fast-second');
  await until(async()=>await page.locator('[data-submission-id="fast-second"]').getAttribute('class')==='submission-entry confirmed');
  assert((await page.locator('[data-submission-id="slow-first"]').getAttribute('class')).includes('sending'));
  await page.locator('#nextOrder').click();assert.equal(writes.get('slow-first'),1);hold.get('slow-first')();
 });
 await check('real browser: lost response is resolved to the saved order without another create',async()=>{
  await enqueue(page,'lost-response');await until(async()=>await page.locator('[data-submission-id="lost-response"]').getAttribute('class')==='submission-entry confirmed');assert.equal(writes.get('lost-response'),1);
 });
 await check('real IndexedDB transaction abort rejects persistence even after put success',async()=>{
  const result=await page.evaluate(async()=>{
   const store=CCDurableOutbox.indexedDBStore(indexedDB,'abort-test'),original=IDBObjectStore.prototype.put;let rejected=false;
   IDBObjectStore.prototype.put=function(...args){const request=original.apply(this,args),tx=this.transaction;request.addEventListener('success',()=>tx.abort());return request;};
   try{await store.mutate('abort',()=>({id:'abort',scope:'synthetic'}));}catch{rejected=true;}finally{IDBObjectStore.prototype.put=original;}
   return {rejected,rows:await store.list('synthetic')};
  });assert.equal(result.rejected,true);assert.equal(result.rows.length,0);
 });
 await check('real IndexedDB: two tabs atomically claim a single record',async()=>{
  const other=await context.newPage();await other.goto(base);
  const install=async p=>p.evaluate(async()=>{
   window.testBox=CCDurableOutbox.create({store:CCDurableOutbox.indexedDBStore(indexedDB,'two-tab-test'),scope:()=> 'owner',transport:async(action,b)=>{
    const r=await fetch('/orders/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return {ok:r.ok,status:r.status,body:await r.json()};
   }});
  });await Promise.all([install(page),install(other)]);
  await page.evaluate(b=>testBox.enqueue('create',b,{}),payload('two-tabs'));
  await Promise.all([page.evaluate(()=>testBox.tick()),other.evaluate(()=>testBox.tick())]);
  await until(()=>saved.has('two-tabs'));assert.equal(writes.get('two-tabs'),1);await other.close();
 });
 await check('page reload recovers expired sender lease and resolves existing server identity',async()=>{
  saved.set('restart',{order:{id:'restart-order',status:'accepted'}});
  await page.evaluate(async b=>{
   const store=CCDurableOutbox.indexedDBStore(indexedDB);await store.mutate('restart',()=>({id:'restart',scope:ORDER_API+'|'+state.sessionUser.id,kind:'create',payload:b,summary:{name:'اختبار إعادة الفتح'},createdAt:Date.now(),retryWindow:Date.now(),updatedAt:Date.now(),status:'sending',attempts:1,dueAt:0,leaseToken:'dead-tab',leaseUntil:0}));
  },payload('restart'));
  await page.reload();await until(async()=>await page.evaluate(async()=>{const rows=await CCDurableOutbox.indexedDBStore(indexedDB).list(ORDER_API+'|'+state.sessionUser.id);return rows.find(x=>x.id==='restart')?.status==='confirmed';}));assert(!writes.has('restart'));
 });
 await check('Arabic/English UI, modifier quantity, HTML escaping, and logout privacy',async()=>{
  await page.locator('[data-submission-toggle]').click();
  await page.locator('[data-submission-id="fast-second"] summary').click();assert((await page.locator('[data-submission-id="fast-second"]').textContent()).includes('3 × سلطة'));
  if(process.env.CC_TEST_SCREENSHOT)await page.screenshot({path:process.env.CC_TEST_SCREENSHOT,fullPage:true});
  await page.evaluate(()=>{CCI18N.language='en';window.dispatchEvent(new Event('online'));});await until(async()=> (await page.locator('#pendingSubmissions').textContent()).includes('Saved submissions'));
  await page.evaluate(async b=>{await CCOrderSubmissions.enqueue('create',b,{name:'<img src=x onerror=alert(1)>',phone:'07000000000'});},payload('escaping'));
  await until(async()=> (await page.locator('#pendingSubmissions').textContent()).includes('<img src=x'));
  assert.equal(await page.locator('#pendingSubmissions img').count(),0);
  const stored=await page.evaluate(async()=>JSON.stringify(await CCDurableOutbox.indexedDBStore(indexedDB).list(ORDER_API+'|'+state.sessionUser.id)));assert(!stored.includes('synthetic-session'));
  await page.evaluate(()=>{liveToken='';state.sessionUser=null;CCOrderSubmissions.sessionChanged();});
  assert(await page.locator('#pendingSubmissions').isHidden());assert.equal(await page.locator('#pendingSubmissions').textContent(),'');
 });
 await check('complete editable index loads new modules without runtime errors, and keeps queue hidden when signed out',async()=>{
  const full=await context.newPage(),failures=[];full.on('pageerror',e=>failures.push(e.message));await full.goto(base+'/full/');
  assert(/STAGING|تجريبي/.test(await full.title()),await full.title());
  assert.equal(await full.locator('[data-admin-ui-version]').getAttribute('data-admin-ui-version'),'10.81.0');
  assert.equal(await full.evaluate(()=>typeof CCOrderSubmissions.enqueue),'function');assert(await full.locator('#pendingSubmissions').isHidden());
  assert.deepEqual(failures,[]);await full.close();
 });
 assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:results.length,browser:await browser.version(),network:'localhost only'}));
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{for(const release of hold.values())try{release();}catch{}if(browser)await browser.close();if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}});
