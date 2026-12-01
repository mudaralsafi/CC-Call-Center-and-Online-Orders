import { authAwareFetch, AuthenticationUnavailable } from "../_shared/auth-fetch.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL=Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS=(()=>{try{return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}")}catch{return{}}})();
const SERVICE_KEY=SECRET_KEYS.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, content-type, x-client-info, apikey","Access-Control-Allow-Methods":"GET,PUT,POST,OPTIONS","Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"};
const json=(d:unknown,s=200)=>new Response(JSON.stringify(d),{status:s,headers:cors});
function bytesToHex(b:Uint8Array){return[...b].map(x=>x.toString(16).padStart(2,"0")).join("")}
async function sha256Hex(s:string){return bytesToHex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))))}
async function rest(path:string,init:RequestInit={}){const h=new Headers(init.headers||{});h.set("apikey",SERVICE_KEY);if(!SERVICE_KEY.startsWith("sb_secret_"))h.set("Authorization",`Bearer ${SERVICE_KEY}`);if(!h.has("Content-Type"))h.set("Content-Type","application/json");return authAwareFetch(`${SUPABASE_URL}/rest/v1/${path}`,{...init,headers:h})}
async function adminSession(req:Request){
 const a=req.headers.get("Authorization")||"",token=a.startsWith("Bearer ")?a.slice(7).trim():"";if(!token)return null;
 const hash=await sha256Hex(token);
 const sr=await rest(`cc_sessions?select=user_id,expires_at&token_hash=eq.${hash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`);
 if(!sr.ok)return null;const sess=await sr.json();if(!Array.isArray(sess)||!sess.length||!sess[0].user_id)return null;
 const ur=await rest(`cc_users?select=id,username,full_name,role,active&id=eq.${encodeURIComponent(sess[0].user_id)}&limit=1`);
 if(!ur.ok)return null;const rows=await ur.json();const u=Array.isArray(rows)&&rows.length?rows[0]:null;
 if(!u||!u.active||u.role!=="Admin")return null;return u;
}
async function rpc(name:string,body:unknown){const r=await rest(`rpc/${name}`,{method:"POST",body:JSON.stringify(body)});const text=await r.text();let data:any;try{data=text?JSON.parse(text):null}catch{data={error:text}};return{r,data}}

Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 const params=new URL(req.url).searchParams;
 if(req.method==="GET"&&params.get("health")==="1")return json({ok:true,service:"city-center-modifier-admin-api",version:2});
 try{
  const user=await adminSession(req);if(!user)return json({error:"Admin permission required"},403);
  if(req.method==="GET"){
   const name=params.get("view")==="channels"?"cc_modifier_channel_overview":"cc_shared_modifier_catalog_snapshot";
   const {r,data}=await rpc(name,{});if(!r.ok)return json({error:data?.message||data?.error||"Could not load modifier catalog"},500);return json(data);
  }
  if(req.method==="POST"){
   const body=await req.json().catch(()=>null);
   if(!body||typeof body.code!=="string")return json({error:"Modifier group code is required."},400);
   let result;
   if(body.action==="create-group"){
    result=await rpc("cc_create_scoped_modifier_group",{
     p_code:body.code,p_name_en:body.nameEn,p_name_ar:body.nameAr,p_channels:body.channels,
     p_actor_user_id:user.id,p_actor_label:user.full_name||user.username
    });
   }else if(body.action==="website-assignment"){
    result=await rpc("cc_set_website_modifier_assignment",{
     p_code:body.code,p_item_id:body.itemId,p_mode:body.mode,p_expected:body.expected,p_actor_user_id:user.id
    });
   }else return json({error:"Unknown modifier action."},400);
   if(!result.r.ok)return json({error:result.data?.message||"Could not save modifier changes."},result.data?.code==="40001"?409:400);
   return json(result.data);
  }
  if(req.method==="PUT"){
   const body=await req.json().catch(()=>({}));
   const groups=Array.isArray(body.groups)?body.groups:null,assignments=body.assignments&&typeof body.assignments==="object"&&!Array.isArray(body.assignments)?body.assignments:null;
   if(!groups||!assignments)return json({error:"groups array and assignments object are required"},400);
   const {r,data}=await rpc("cc_replace_shared_modifier_catalog",{p_groups:groups,p_assignments:assignments,p_actor_user_id:user.id,p_actor_label:user.full_name||user.username,p_actor_role:user.role});
   if(!r.ok)return json({error:data?.message||data?.error||"Could not save modifier catalog",detail:data},400);
   return json(data);
  }
  return json({error:"Method not allowed"},405);
 }catch(e){ if (e instanceof AuthenticationUnavailable) return json({ error: e.message, code: "TEMPORARILY_UNAVAILABLE" }, 503);console.error(e);return json({error:e instanceof Error?e.message:String(e)},500)}
});
