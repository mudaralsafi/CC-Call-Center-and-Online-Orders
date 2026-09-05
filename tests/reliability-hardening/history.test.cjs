const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module'),{webcrypto,randomBytes,pbkdf2Sync}=require('node:crypto');
const root=path.resolve(__dirname,'../../staging-v10.73-v5.62');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
function edge(fetch){const h=vm.createContext({Deno:{env:{get:k=>k==='SUPABASE_URL'?'https://synthetic.invalid':'synthetic'},serve:handler=>h.handler=handler},fetch,Request,Response,Headers,URL,crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,AbortController,setTimeout,clearTimeout,atob,btoa,console:{error(){}}});
 const auth=read('backend-supabase/functions/_shared/auth-fetch.ts').replace(/^export /gm,''),source=read('backend-supabase/functions/city-center-live-api/index.ts').replace(/^import[^\n]*\n/gm,'');
 vm.runInContext(stripTypeScriptTypes(auth+'\n'+source,{mode:'transform'}),h);return h;}
test('working sync uses one atomic payload/checkpoint response, never full-history projection',async()=>{
 const calls=[];const h=edge(async(url,init)=>{calls.push(url);if(url.includes('cc_live_state?'))return Response.json([]);if(url.endsWith('/rpc/cc_order_working_set_v1')){assert.equal(JSON.parse(init.body).p_known,'work-v1:old');return Response.json({scope:'working-v1',checkpoint:'work-v1:new',row:{key:'cc6_orders',value:[{id:'new'}],updated_at:'2026-09-05'}})}throw new Error('Unexpected unbounded read');});
 h.session={role:'Call Center Agent'};const rows=await vm.runInContext("getStateRows(session,undefined,undefined,'work-v1:old',true)",h);assert.equal(rows[0].value[0].id,'new');assert.equal(rows.ordersCheckpoint,'work-v1:new');assert.equal(calls.length,2);
});
test('unchanged working checkpoint has no order payload and malformed success fails closed',async()=>{
 let malformed=false;const h=edge(async(url)=>url.includes('cc_live_state?')?Response.json([]):Response.json(malformed?{scope:'working-v1',checkpoint:'new',row:{value:null}}:{scope:'working-v1',checkpoint:'same',row:null}));h.session={role:'Call Center Agent'};
 assert.equal((await vm.runInContext("getStateRows(session,undefined,undefined,'same',true)",h)).length,0);malformed=true;await assert.rejects(vm.runInContext("getStateRows(session,undefined,undefined,'same',true)",h),/Invalid order synchronization/);
});
test('branch history and statistics ignore a forged branch override; malformed cursors are rejected',async()=>{
 let args,calls=0;const h=edge(async(url,init)=>{calls++;args=JSON.parse(init.body);return Response.json(url.endsWith('cc_customer_order_stats_v1')?{count:5,last5:[]}:{rows:[],nextCursor:null})});
 vm.runInContext("sessionFromRequest=async()=>({role:'Branch Manager',branch:'Harithiya',user:{id:'synthetic'}})",h);
 for(const route of ['order-history?kind=delivered','customer-order-stats?phone=07000000000']){const r=await h.handler(new Request('https://synthetic.invalid/'+route+'&branch=Naseem'));assert.equal(r.status,200);assert.equal(args.p_branch,'Harithiya')}
 const before=calls;const r=await h.handler(new Request('https://synthetic.invalid/order-history?cursor=%7Bbroken'));assert.equal(r.status,400);assert.equal(calls,before);
});
test('unauthenticated history is never readable',async()=>{const h=edge(async()=>{throw new Error('Must not read database')});vm.runInContext('sessionFromRequest=async()=>null',h);assert.equal((await h.handler(new Request('https://synthetic.invalid/order-history'))).status,401)});
function statsClient(coreFetch){const events=[],h=vm.createContext({liveToken:'a',coreFetch,window:{addEventListener(){},dispatchEvent:e=>events.push(e)},document:{documentElement:{lang:'en'}},CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail}},URLSearchParams,Map,WeakMap,Date});vm.runInContext(read('web/editable-source/order_reads.js'),h);return {h,api:h.window.CCOrderReads,events};}
test('customer statistics are remote, single-flight and not computed from a partial active queue',async()=>{
 let release,calls=0;const {api,events}=statsClient(async()=>{calls++;return new Promise(r=>release=r)});
 assert.equal(api.stats('phone').loading,true);api.stats('phone');assert.equal(calls,1);
 release({r:{ok:true},body:{count:900,spend:12345,last5:[{id:'old-order'}]}});await new Promise(r=>setImmediate(r));assert.equal(api.stats('phone').count,900);assert.equal(api.get('old-order').id,'old-order');assert.equal(events.length,1);
});
test('an old-account history/statistics response cannot expose data after login changes',async()=>{
 let release;const {h,api}=statsClient(async()=>new Promise(r=>release=r));api.stats('phone');h.liveToken='b';api.reset();release({r:{ok:true},body:{count:900,last5:[{id:'private-old'}]}});await new Promise(r=>setImmediate(r));assert.equal(api.get('private-old'),undefined);
});
test('customer statistics outage is unknown, never a false zero',async()=>{const {api}=statsClient(async()=>{throw new Error('offline')});api.stats('phone');await new Promise(r=>setImmediate(r));assert.equal(api.stats('phone').count,'—');assert.equal(api.stats('phone').error,true)});
test('history detail memory remains bounded and separate from operational state',()=>{const {api}=statsClient(()=>{});api.stats('');api.remember(Array.from({length:1000},(_,i)=>({id:String(i)})));assert.equal(api.get('0'),undefined);assert.equal(api.get('999').id,'999')});

test('selected complaint retains its own snapshot after paging evicts cached history',()=>{
 const app=read('web/editable-source/app.js'),order={id:'archived-order',items:[{name:'Original',qty:2}]};
 const h=vm.createContext({state:{},findKnownOrder:()=>order});
 const select=app.match(/function selectComplaintOrder\(id\)\{[^\n]+/)[0].split("$('complaintOrderDetailsEmpty')")[0]+'}';
 vm.runInContext(select+";selectComplaintOrder('archived-order')",h);order.items[0].qty=99;h.findKnownOrder=()=>null;
 const linked=app.match(/const linked=state.complaintOrderId\?[^;]+;/)[0];vm.runInContext(linked,h);
 assert.equal(vm.runInContext('linked.items[0].qty',h),2);
 const reset=app.match(/function resetComplaintForm\(\)\{[^\n]+/)[0].split("$('saveComplaint')")[0]+'}';
 vm.runInContext(reset+';resetComplaintForm()',h);assert.equal(h.state.complaintOrderSnapshot,null);
});
test('clean-rebuild recipe covers every migration in order without installing placeholder credentials',()=>{
 const {buildRecipe}=require('../../tools/database-rebuild/recipe.cjs');const strict=buildRecipe(),local=buildRecipe({withoutPgNet:true});
 const files=fs.readdirSync(path.join(root,'backend-supabase/migrations')).filter(x=>x.endsWith('.sql')).sort();assert.deepEqual(strict.slice(1).map(x=>x.name),files);
 assert.equal(strict.filter(x=>x.adjustments.length).length,4);assert.equal(local.filter(x=>x.adjustments.some(a=>a.startsWith('LOCAL PLATFORM'))).length,4);
 for(const step of strict){assert(!/select 'YOUR_INITIAL_ADMIN_USERNAME'/.test(step.sql));assert(!/\('Admin', '', 'YOUR_PASSWORD_SALT/.test(step.sql));}
 assert(strict[0].sql.includes('using(false) with check(false)'));
});
test('initial administrator has fresh PBKDF2 credentials, no reusable/default password, and a one-time lock',()=>{
 const {adminSql}=require('../../tools/database-rebuild/initial-admin.cjs');const password=randomBytes(18).toString('base64');const sql=adminSql({username:'audit-bootstrap',fullName:'Synthetic',password});
 assert(!sql.includes(password));assert(sql.includes('lock table public.cc_users in exclusive mode'));assert(sql.includes('Initial setup already completed'));
 const m=sql.match(/'Admin',null,'([^']+)','([^']+)',210000,true/);assert(m);assert.equal(pbkdf2Sync(password,Buffer.from(m[1],'base64'),210000,32,'sha256').toString('base64'),m[2]);
 assert.notEqual(adminSql({username:'audit-bootstrap',fullName:'Synthetic',password}),sql);assert.throws(()=>adminSql({username:'audit',fullName:'Synthetic',password:'short'}));
});
