// Real Chromium + IndexedDB. All non-localhost traffic is aborted.
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../staging-v10.73-v5.62');
const customerDist=path.join(root,'customer-web','dist');
async function checkRecoveredEditStorage(context,origin){
 const first=await context.newPage(),second=await context.newPage();
 try{
  for(const page of [first,second]){
   await page.goto(origin+'/blank');
   await page.addScriptTag({url:origin+'/web/editable-source/durable_outbox.js'});
   await page.evaluate(()=>{
    window.editStore=CCDurableOutbox.indexedDBStore(indexedDB,'qa-accepted-edit');
    window.makeBox=scope=>CCDurableOutbox.create({store:editStore,scope:()=>scope,transport:async()=>{throw new Error('Unexpected transport')}});
    window.replacement=(id,version=4)=>({idempotencyKey:id,orderId:'order-42',expectedStatus:'accepted',expectedContentVersion:version,changeMode:'revision',snapshot:{items:[{qty:2,note:'saved item note'}],generalNotes:'saved order note'}});
   });
  }
  await first.evaluate(async()=>{
   const draft={id:'old-edit',scope:'agent-A',kind:'edit',status:'review',errorCode:'SERVER_REVIEW',
    errorDetail:'status conflict: expected waiting, current accepted',payload:{...replacement('old-edit'),expectedStatus:'waiting',changeMode:'waiting'}};
   await editStore.mutate(draft.id,()=>draft);
   await editStore.mutate('collision',()=>({id:'collision',scope:'agent-A',status:'confirmed',kind:'edit'}));
  });
  await assert.rejects(first.evaluate(()=>makeBox('agent-A').enqueue('edit',replacement('new-edit',5),{},'old-edit')),/SAVED_EDIT_CHANGED/);
  await assert.rejects(second.evaluate(()=>makeBox('agent-B').enqueue('edit',replacement('other-user'),{},'old-edit')),/SAVED_EDIT_CHANGED/);
  await assert.rejects(first.evaluate(()=>makeBox('agent-A').enqueue('edit',replacement('collision'),{},'old-edit')),/ConstraintError|Key already exists/i);
  const preserved=await first.evaluate(async()=>(await editStore.list('agent-A')).find(entry=>entry.id==='old-edit'));
  assert.equal(preserved.payload.snapshot.generalNotes,'saved order note');

  const attempts=await Promise.allSettled([first,second].map((page,index)=>page.evaluate(index=>
   makeBox('agent-A').enqueue('edit',replacement('recovered-'+index),{},'old-edit'),index)));
  assert.equal(attempts.filter(result=>result.status==='fulfilled').length,1);
  assert.match(attempts.find(result=>result.status==='rejected').reason.message,/SAVED_EDIT_CHANGED/);
  const surviving=await second.evaluate(async()=>(await editStore.list('agent-A')).filter(entry=>entry.status!=='confirmed'));
  assert.equal(surviving.length,1);
  assert.match(surviving[0].id,/^recovered-/);
  assert.deepEqual(surviving[0].payload.snapshot,preserved.payload.snapshot);
  assert.equal(surviving[0].payload.orderId,'order-42');
  console.log('PASS recovered edit replaces the old draft atomically across tabs; newer versions, other users and failed writes preserve the draft');
 }finally{await first.close();await second.close();}
}
async function main(){
 const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(pathname==='/blank'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Local test</title>');return;}
  const base=/^\/(web|customer-web)\//.test(pathname)?root:customerDist;
  const file=path.resolve(base,pathname==='/'?'index.html':'.'+pathname);
  if(!file.startsWith(base+path.sep)){res.writeHead(403);res.end();return;}
  try{res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,...(process.env.CC_BROWSER?{executablePath:process.env.CC_BROWSER}:{})});
 try{
  const context=await browser.newContext();await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const a=await context.newPage(),b=await context.newPage();
  for(const p of [a,b]){await p.goto(origin+'/blank');await p.addScriptTag({url:origin+'/customer-web/public/submission.js'});}
  const results=await Promise.all([a,b].map((p,i)=>p.evaluate(i=>CustomerSubmission.begin('customer-test',{clientRequestId:'key-'+i,items:[{sku:'synthetic-'+i}]}),i)));
  assert.equal(results[0].payload.clientRequestId,results[1].payload.clientRequestId);console.log('PASS real IndexedDB serializes two-tab customer submission identities');
  await a.close();await b.close();const c=await context.newPage();await c.goto(origin+'/blank');await c.addScriptTag({url:origin+'/customer-web/public/submission.js'});
  const saved=await c.evaluate(()=>CustomerSubmission.peek('customer-test'));assert.equal(saved.payload.clientRequestId,results[0].payload.clientRequestId);console.log('PASS saved customer envelope survives all tabs closing and reopening');
  await c.evaluate(async()=>{const p=await CustomerSubmission.peek('customer-test');await CustomerSubmission.confirm('customer-test',p.payload.clientRequestId,{order:{orderNo:99}})});
  assert.equal((await c.evaluate(()=>CustomerSubmission.peek('customer-test'))).response.order.orderNo,99);console.log('PASS confirmed customer result is durably recoverable');
  assert.equal(await c.evaluate(()=>CustomerSubmission.peek('other-customer')),undefined);console.log('PASS another customer scope cannot read the envelope');
  await c.close();
  await checkRecoveredEditStorage(context,origin);
  for(const file of ['/web/editable-source/index.html','/?lang=en']){
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const response=await page.goto(origin+file);
   assert.equal(response.status(),200,'actual HTML served for '+file);
   if(file.startsWith('/?')){
    await page.getByRole('alert').filter({hasText:'The menu could not be loaded'}).waitFor();
    await page.getByRole('button',{name:'Try again'}).click();
    await page.getByRole('alert').filter({hasText:'The menu could not be loaded'}).waitFor();
   }else await page.waitForTimeout(2600);
   assert.deepEqual(errors,[],file);console.log('PASS actual offline page boot: '+file);await page.close();
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exitCode=1});
