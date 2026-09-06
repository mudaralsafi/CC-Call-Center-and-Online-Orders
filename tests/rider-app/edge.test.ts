// No network access: a fake PostgREST transport is used for every request.
Deno.env.set('SUPABASE_URL','https://crtaidddnnybksaupidx.supabase.co');
Deno.env.set('SUPABASE_SERVICE_ROLE_KEY','synthetic-test-key');
const {handler}=await import('../../staging-v10.73-v5.62/backend-supabase/functions/city-center-rider-api/handler.ts');
function equal(a:unknown,b:unknown){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)}
function request(body:unknown,headers:Record<string,string>={}){return new Request('https://local.invalid/rider',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)})}
const bearer={Authorization:'Bearer '+'1'.repeat(64)};
Deno.test('missing authentication is rejected before any database request',async()=>{
 const old=globalThis.fetch;globalThis.fetch=()=>{throw Error('unexpected network')};
 try{equal((await handler(request({action:'bootstrap'}))).status,401)}finally{globalThis.fetch=old}
});
Deno.test('login forwards only a token hash to the database and never returns the key',async()=>{
 let args:any;const old=globalThis.fetch;globalThis.fetch=async(_url,init)=>{args=JSON.parse(String(init?.body));return Response.json({ok:true,rider:{id:'synthetic',name:'Test'}})};
 try{const r=await (await handler(request({action:'login',data:{username:'test-rider',password:'synthetic-password-only'}}))).json();
   equal(r.ok,true);equal(r.token.length,64);equal(args.p_token_hash.length,64);equal(args.p_token_hash===r.token,false);equal(JSON.stringify(r).includes('synthetic-test-key'),false);
 }finally{globalThis.fetch=old}
});
Deno.test('temporary database outage is not misreported as revoked authentication',async()=>{
 const old=globalThis.fetch;globalThis.fetch=async()=>Response.json({message:'private upstream detail'},{status:503});
 try{const r=await handler(request({action:'bootstrap'},bearer));equal(r.status,503);equal(await r.json(),{ok:false,code:'SERVICE_UNAVAILABLE',retryable:true})}finally{globalThis.fetch=old}
});
Deno.test('only a verified invalid session returns 401',async()=>{
 const old=globalThis.fetch;globalThis.fetch=async()=>Response.json({code:'28000',message:'RIDER_UNAUTHORIZED'},{status:400});
 try{equal((await handler(request({action:'bootstrap'},bearer))).status,401)}finally{globalThis.fetch=old}
});
Deno.test('rider and staff operations use separate authentication RPCs',async()=>{
 const urls:string[]=[];const old=globalThis.fetch;globalThis.fetch=async url=>{urls.push(String(url));return Response.json({ok:true})};
 try{await handler(request({action:'bootstrap'},bearer));await handler(request({action:'staff/list'},bearer));
   equal(urls.map(x=>x.split('/').pop()),['cc_rider_api_v1','cc_rider_staff_v1']);
   equal((await handler(request({action:'delete-everything'},bearer))).status,403);
 }finally{globalThis.fetch=old}
});
Deno.test('untrusted browser origins and oversized bodies are rejected',async()=>{
 equal((await handler(request({action:'bootstrap'},{origin:'https://untrusted.invalid'}))).status,403);
 equal((await handler(request({action:'bootstrap',data:{oversized:'x'.repeat(20000)}},bearer))).status,413);
});
Deno.test('malformed JSON is a permanent invalid request, not a retryable outage',async()=>{
 const r=await handler(new Request('https://local.invalid/rider',{method:'POST',body:'{'}));
 equal(r.status,400);equal(await r.json(),{ok:false,code:'INVALID_REQUEST'});
});
