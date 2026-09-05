// Actual browser DOM/pagination. Mocked API, with all external traffic blocked.
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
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
  assert.equal(await page.getByRole('button',{name:'التالي',exact:true}).count(),1,await page.locator('body').innerHTML());assert.equal(await page.getByRole('searchbox').getAttribute('placeholder'),'ابحث في السجل');assert.deepEqual(errors,[]);console.log('PASS Arabic history controls render without browser errors');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exitCode=1});
