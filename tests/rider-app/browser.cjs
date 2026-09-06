// Actual admin module, local synthetic page/API only. Every external request is aborted.
const {chromium}=require('../reliability-hardening/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.resolve(__dirname,'../../staging-v10.73-v5.62/web/editable-source/rider_admin.js'),'utf8');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CC_BROWSER?{executablePath:process.env.CC_BROWSER}:{})});
 try{
  const context=await browser.newContext(),page=await context.newPage(),calls=[];
  await context.route('**/*',async route=>{
    if(route.request().url()==='https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-rider-api'){
      if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'POST,OPTIONS'}});return;}
      const body=route.request().postDataJSON();calls.push(body);
      await route.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body.action==='staff/list'?{ok:true,enabled:false,
        branches:['Harithiya'],riders:[{id:'synthetic-rider',name:'<img src=x onerror=alert(1)>',username:'synthetic',active:true,branches:['Harithiya']}],assignments:[]}:{ok:true})});return;
    }
    await route.abort();
  });
  await page.setContent('<body class="login-view"><div class="top-controls"></div></body>');
  await page.evaluate(()=>{window.liveToken='synthetic-staff-token-only';window.currentRole=()=>window.testRole||'Admin';window.CCI18N={language:'ar'}});
  await page.addScriptTag({content:source});assert.equal(await page.locator('#riderPanelButton').isVisible(),false);
  await page.evaluate(()=>document.body.classList.remove('login-view'));
  await page.locator('#riderPanelButton').click();await page.locator('[data-action=edit]').waitFor({state:'attached'});
  assert.equal(await page.locator('#riderPanel img').count(),0,'Rider name must be escaped, not interpreted as markup');
  await page.locator('#riderPanel summary').click();await page.locator('input[name=name]').fill('Synthetic tester');
  await page.locator('input[name=username]').fill('synthetic-new');await page.locator('input[name=password]').fill('synthetic-password-only');
  await page.locator('input[name=branch]').check();await page.locator('button[type=submit]').click();
  await page.waitForFunction(()=>document.querySelector('input[name=name]')?.value==='');
  const saved=calls.find(x=>x.action==='staff/save');assert.equal(saved.data.name,'Synthetic tester');assert.deepEqual(saved.data.branches,['Harithiya']);
  await page.locator('[data-action=close]').click();await page.evaluate(()=>window.testRole='Call Center Agent');
  await page.locator('#riderPanelButton').click();assert.equal(await page.locator('[data-rider-form]').count(),0);
  await page.evaluate(()=>document.body.classList.add('login-view'));await page.waitForFunction(()=>!document.querySelector('#riderPanel').open);
  assert.equal(await page.locator('#riderPanel').textContent(),'');
  console.log('PASS rider admin: sign-in visibility, safe text rendering, account save, read-only agent and logout cleanup');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
