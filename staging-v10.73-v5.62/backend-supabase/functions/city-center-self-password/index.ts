import { authAwareFetch, AuthenticationUnavailable } from "../_shared/auth-fetch.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL=Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS=(()=>{try{return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}")}catch{return{}}})();
const SERVICE_KEY=SECRET_KEYS.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, content-type, x-client-info, apikey","Access-Control-Allow-Methods":"POST,OPTIONS","Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"};
const json=(d:unknown,s=200)=>new Response(JSON.stringify(d),{status:s,headers:cors});
function bytesToHex(b:Uint8Array){return[...b].map(x=>x.toString(16).padStart(2,"0")).join("")}
function bytesToB64(b:Uint8Array){let s="";for(const x of b)s+=String.fromCharCode(x);return btoa(s)}
function b64ToBytes(s:string){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
async function sha256Hex(s:string){return bytesToHex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))))}
async function pbkdf2(password:string,saltB64:string,iterations:number){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),{name:"PBKDF2"},false,["deriveBits"]);return new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:b64ToBytes(saltB64),iterations},k,256))}
function constantTimeEq(a:Uint8Array,b:Uint8Array){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a[i]^b[i];return d===0}
async function passwordRecord(password:string){const salt=crypto.getRandomValues(new Uint8Array(16)),salt_b64=bytesToB64(salt),iterations=210000,hash_b64=bytesToB64(await pbkdf2(password,salt_b64,iterations));return{salt_b64,hash_b64,iterations}}
async function rest(path:string,init:RequestInit={}){const h=new Headers(init.headers||{});h.set("apikey",SERVICE_KEY);if(!SERVICE_KEY.startsWith("sb_secret_"))h.set("Authorization",`Bearer ${SERVICE_KEY}`);if(!h.has("Content-Type"))h.set("Content-Type","application/json");return authAwareFetch(`${SUPABASE_URL}/rest/v1/${path}`,{...init,headers:h})}
async function session(req:Request){const a=req.headers.get("Authorization")||"",token=a.startsWith("Bearer ")?a.slice(7).trim():"";if(!token)return null;const tokenHash=await sha256Hex(token);const sr=await rest(`cc_sessions?select=token_hash,user_id,expires_at&token_hash=eq.${tokenHash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`);if(!sr.ok)return null;const ss=await sr.json();if(!Array.isArray(ss)||!ss.length||!ss[0].user_id)return null;const ur=await rest(`cc_users?select=id,username,full_name,role,branch,active,salt_b64,hash_b64,iterations&id=eq.${encodeURIComponent(ss[0].user_id)}&limit=1`);if(!ur.ok)return null;const us=await ur.json();const user=Array.isArray(us)&&us.length?us[0]:null;if(!user||!user.active)return null;return{tokenHash,user}}

Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const sess=await session(req);if(!sess)return json({error:"Unauthorized"},401);
  const body=await req.json().catch(()=>({}));
  const currentPassword=String(body.currentPassword||"");
  const newPassword=String(body.newPassword||"");
  if(!currentPassword)return json({error:"Current password is required"},400);
  if(newPassword.length<8)return json({error:"Password must be at least 8 characters"},400);
  if(newPassword.length>128)return json({error:"Password is too long"},400);
  const currentHash=await pbkdf2(currentPassword,sess.user.salt_b64,Number(sess.user.iterations||210000));
  if(!constantTimeEq(currentHash,b64ToBytes(sess.user.hash_b64)))return json({error:"Current password is incorrect"},403);
  const sameHash=await pbkdf2(newPassword,sess.user.salt_b64,Number(sess.user.iterations||210000));
  if(constantTimeEq(sameHash,b64ToBytes(sess.user.hash_b64)))return json({error:"New password must be different from the current password"},400);
  const pwd=await passwordRecord(newPassword),now=new Date().toISOString();
  const up=await rest(`cc_users?id=eq.${encodeURIComponent(sess.user.id)}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({...pwd,updated_at:now})});
  if(!up.ok)return json({error:"Could not change password"},500);
  await rest(`cc_sessions?user_id=eq.${encodeURIComponent(sess.user.id)}&token_hash=neq.${sess.tokenHash}`,{method:"DELETE"}).catch(()=>{});
  return json({ok:true,changedAt:now});
 }catch(e){ if (e instanceof AuthenticationUnavailable) return json({ error: e.message, code: "TEMPORARILY_UNAVAILABLE" }, 503);console.error(e);return json({error:e instanceof Error?e.message:String(e)},500)}
});

