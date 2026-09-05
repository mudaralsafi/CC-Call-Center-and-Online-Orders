import { authAwareFetch, AuthenticationUnavailable } from "../_shared/auth-fetch.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL=Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS=(()=>{try{return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}")}catch{return{}}})();
const SERVICE_KEY=SECRET_KEYS.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, content-type, x-device-token","Access-Control-Allow-Methods":"GET,POST,DELETE,OPTIONS","Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"};
const json=(d:unknown,s=200)=>new Response(JSON.stringify(d),{status:s,headers:cors});
function hex(b:Uint8Array){return[...b].map(x=>x.toString(16).padStart(2,"0")).join("")}
async function sha(s:string){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))))}
function b64u(b:Uint8Array){let s="";for(const x of b)s+=String.fromCharCode(x);return btoa(s).replaceAll("+","-").replaceAll("/","_").replaceAll("=","")}
async function rest(path:string,init:RequestInit={}){const h=new Headers(init.headers||{});h.set("apikey",SERVICE_KEY);if(!SERVICE_KEY.startsWith("sb_secret_"))h.set("Authorization",`Bearer ${SERVICE_KEY}`);if(!h.has("Content-Type"))h.set("Content-Type","application/json");return authAwareFetch(`${SUPABASE_URL}/rest/v1/${path}`,{...init,headers:h})}
function clientIp(req:Request){return String(req.headers.get("x-forwarded-for")||req.headers.get("cf-connecting-ip")||req.headers.get("x-real-ip")||"unknown").split(",")[0].trim().slice(0,128)}
async function enforcePairRateLimit(req:Request){const ip=clientIp(req),ipHash=await sha(`companion-ip:${ip}`),userHash=await sha("companion-global"),pairHash=await sha(`companion-pair:${ip}`);const r=await rest("rpc/cc_login_attempt_allow",{method:"POST",body:JSON.stringify({p_ip_hash:ipHash,p_user_hash:userHash,p_pair_hash:pairHash})});if(!r.ok)return{ok:false,allowed:false,retryAfterSeconds:0};const x=await r.json().catch(()=>({}));return{ok:true,allowed:!!x?.allowed,retryAfterSeconds:Number(x?.retry_after_seconds||0)}}
async function userById(id:string){const r=await rest(`cc_users?select=id,username,full_name,role,active&id=eq.${encodeURIComponent(id)}&limit=1`);if(!r.ok)return null;const rows=await r.json();return Array.isArray(rows)&&rows.length?rows[0]:null}
async function appSession(req:Request){const a=req.headers.get("Authorization")||"",token=a.startsWith("Bearer ")?a.slice(7).trim():"";if(!token)return null;const th=await sha(token),r=await rest(`cc_sessions?select=user_id,expires_at&token_hash=eq.${th}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`);if(!r.ok)return null;const rows=await r.json();if(!Array.isArray(rows)||!rows.length||!rows[0].user_id)return null;const u=await userById(rows[0].user_id);if(!u||!u.active)return null;return u}
async function deviceSession(req:Request){const token=(req.headers.get("x-device-token")||"").trim();if(!token)return null;const th=await sha(token),r=await rest(`cc_call_devices?select=id,user_id,device_name,active,app_version&device_token_hash=eq.${th}&active=eq.true&limit=1`);if(!r.ok)return null;const rows=await r.json();if(!Array.isArray(rows)||!rows.length)return null;const d=rows[0],u=await userById(d.user_id);if(!u||!u.active)return null;await rest(`cc_call_devices?id=eq.${encodeURIComponent(d.id)}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({last_seen_at:new Date().toISOString()})}).catch(()=>{});return{device:d,user:u}}
function normPhone(v:unknown){let s=String(v||"").trim();if(s.startsWith("tel:"))s=s.slice(4);s=s.replace(/[^0-9+]/g,"");if(s.startsWith("+964"))s="0"+s.slice(4);else if(s.startsWith("964")&&s.length>=12)s="0"+s.slice(3);return s.replace(/\D/g,"").slice(0,20)}
function cleanName(v:unknown){return String(v||"").trim().replace(/\s+/g," ").slice(0,80)}
async function listDevices(userId:string){const r=await rest(`cc_call_devices?select=id,device_name,platform,app_version,active,paired_at,last_seen_at,last_event_at&user_id=eq.${encodeURIComponent(userId)}&order=paired_at.desc`);if(!r.ok)throw new Error(await r.text());return await r.json()}

Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 const path=new URL(req.url).pathname.split("/").filter(Boolean).pop()||"";
 try{
  if(path==="health"&&req.method==="GET")return json({ok:true,service:"city-center-call-companion-api",version:2,time:new Date().toISOString()});
  if(path==="pair-complete"&&req.method==="POST"){
   const limit=await enforcePairRateLimit(req);if(!limit.ok)return json({error:"Pairing temporarily unavailable"},503);if(!limit.allowed)return json({error:"Too many pairing attempts. Try again later.",retryAfterSeconds:limit.retryAfterSeconds},429);
   const body=await req.json().catch(()=>({})),code=String(body.code||"").replace(/\D/g,"");
   if(code.length!==6){await new Promise(r=>setTimeout(r,500));return json({error:"Invalid pairing code"},400)}
   const ch=await sha(code),now=new Date().toISOString(),r=await rest(`cc_call_pair_codes?select=id,user_id,expires_at,consumed_at&code_hash=eq.${ch}&consumed_at=is.null&expires_at=gt.${encodeURIComponent(now)}&limit=1`);
   if(!r.ok)return json({error:"Could not verify pairing code"},500);const rows=await r.json();
   if(!Array.isArray(rows)||!rows.length){await new Promise(r=>setTimeout(r,700));return json({error:"Pairing code is invalid or expired"},401)}
   const pair=rows[0],u=await userById(pair.user_id);if(!u||!u.active||!["Call Center Agent","Admin"].includes(u.role))return json({error:"This account cannot pair a phone"},403);
   const deviceName=cleanName(body.deviceName)||"Android Phone",appVersion=cleanName(body.appVersion)||"1.0";
   const token=b64u(crypto.getRandomValues(new Uint8Array(32))),th=await sha(token);
   const ins=await rest("cc_call_devices",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({user_id:u.id,device_token_hash:th,device_name:deviceName,platform:"android",app_version:appVersion,active:true,last_seen_at:now})});
   if(!ins.ok)return json({error:await ins.text()},500);const dev=(await ins.json())[0];
   await rest(`cc_call_pair_codes?id=eq.${encodeURIComponent(pair.id)}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({consumed_at:now})});
   return json({ok:true,deviceToken:token,device:{id:dev.id,name:dev.device_name},user:{username:u.username,fullName:u.full_name,role:u.role}},201)
  }
  if(path==="event"&&req.method==="POST"){
   const ds=await deviceSession(req);if(!ds)return json({error:"Device not paired"},401);
   const body=await req.json().catch(()=>({})),phone=normPhone(body.phoneNumber),direction=String(body.direction||"incoming").toLowerCase();
   if(direction!=="incoming")return json({error:"Only incoming call events are accepted"},400);if(phone.length<7)return json({error:"No usable caller number"},400);
   const occurredRaw=String(body.occurredAt||""),occurred=Number.isFinite(new Date(occurredRaw).getTime())?new Date(occurredRaw).toISOString():new Date().toISOString();
   const r=await rest("cc_call_events",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({device_id:ds.device.id,user_id:ds.user.id,phone_number:String(body.phoneNumber||phone).slice(0,40),normalized_phone:phone,direction:"incoming",occurred_at:occurred})});
   if(!r.ok)return json({error:await r.text()},500);const ev=(await r.json())[0];
   await rest(`cc_call_devices?id=eq.${encodeURIComponent(ds.device.id)}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({last_event_at:new Date().toISOString(),last_seen_at:new Date().toISOString()})}).catch(()=>{});
   return json({ok:true,eventId:ev.id,receivedAt:ev.received_at},201)
  }
  if(path==="device-status"&&req.method==="GET"){
   const ds=await deviceSession(req);if(!ds)return json({paired:false},401);return json({paired:true,device:{id:ds.device.id,name:ds.device.device_name},user:{username:ds.user.username,fullName:ds.user.full_name,role:ds.user.role}})
  }
  const u=await appSession(req);if(!u)return json({error:"Unauthorized"},401);
  if(path==="pair-start"&&req.method==="POST"){
   if(!["Call Center Agent","Admin"].includes(u.role))return json({error:"Only Call Center Agents or Admin can pair a phone"},403);
   await rest(`cc_call_pair_codes?user_id=eq.${encodeURIComponent(u.id)}&consumed_at=is.null`,{method:"DELETE"}).catch(()=>{});
   let code="";for(let i=0;i<20;i++){code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,"0");const ch=await sha(code),exp=new Date(Date.now()+10*60*1000).toISOString(),r=await rest("cc_call_pair_codes",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({code_hash:ch,user_id:u.id,expires_at:exp})});if(r.ok)return json({ok:true,code,expiresAt:exp});if(r.status!==409)throw new Error(await r.text())}return json({error:"Could not create pairing code"},500)
  }
  if(path==="devices"&&req.method==="GET")return json({devices:await listDevices(u.id)});
  if(path==="devices"&&req.method==="DELETE"){
   const body=await req.json().catch(()=>({})),id=String(body.id||"");if(!id)return json({error:"Device id required"},400);
   const r=await rest(`cc_call_devices?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(u.id)}`,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({active:false})});if(!r.ok)return json({error:await r.text()},500);const rows=await r.json();if(!Array.isArray(rows)||!rows.length)return json({error:"Device not found"},404);return json({ok:true})
  }
  if(path==="events"&&req.method==="GET"){
   const url=new URL(req.url),since=url.searchParams.get("since")||new Date(Date.now()-5*60*1000).toISOString(),limit=Math.min(50,Math.max(1,Number(url.searchParams.get("limit")||20)));
   const r=await rest(`cc_call_events?select=id,device_id,phone_number,normalized_phone,direction,occurred_at,received_at,acknowledged_at&user_id=eq.${encodeURIComponent(u.id)}&received_at=gt.${encodeURIComponent(since)}&order=received_at.asc&limit=${limit}`);if(!r.ok)return json({error:await r.text()},500);const rows=await r.json();return json({events:rows,cursor:Array.isArray(rows)&&rows.length?rows[rows.length-1].received_at:new Date().toISOString()})
  }
  if(path==="ack"&&req.method==="POST"){
   const body=await req.json().catch(()=>({})),id=String(body.id||"");if(!id)return json({error:"Event id required"},400);const now=new Date().toISOString(),r=await rest(`cc_call_events?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(u.id)}`,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({acknowledged_at:now})});if(!r.ok)return json({error:await r.text()},500);return json({ok:true})
  }
  return json({error:"Not found"},404)
 }catch(e){ if (e instanceof AuthenticationUnavailable) return json({ error: e.message, code: "TEMPORARILY_UNAVAILABLE" }, 503);console.error(e);return json({error:e instanceof Error?e.message:String(e)},500)}
});
