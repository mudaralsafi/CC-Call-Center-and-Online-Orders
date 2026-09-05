// Real Chromium + IndexedDB. All non-localhost traffic is aborted.
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../staging-v10.73-v5.62');
async function main(){
 const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file=path.resolve(root,'.'+pathname);
  if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
  if(pathname==='/blank'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Local test</title>');return;}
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
  for(const file of ['/web/editable-source/index.html','/customer-web/public/index.html']){
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+file);await page.waitForTimeout(2600);assert.deepEqual(errors,[],file);console.log('PASS actual offline page boot: '+file);await page.close();
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exitCode=1});
