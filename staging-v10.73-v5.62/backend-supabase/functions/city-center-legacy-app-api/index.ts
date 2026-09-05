import { authAwareFetch, AuthenticationUnavailable } from "../_shared/auth-fetch.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); } catch { return {}; } })();
const SERVICE_KEY = SECRET_KEYS.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

const exactKeys = new Set(["branches", "ingredients", "orderDrafts", "submissions"]);
function allowedKey(k: string) { return exactKeys.has(k) || /^submission:[A-Za-z0-9._:-]{1,160}$/.test(k); }
function json(data: unknown, status=200) { return new Response(JSON.stringify(data), {status, headers:cors}); }
function bytesHex(bytes: Uint8Array) { return [...bytes].map(b=>b.toString(16).padStart(2,"0")).join(""); }
async function sha256(s:string) { return bytesHex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))); }
function randomToken() { const b=crypto.getRandomValues(new Uint8Array(32)); return btoa(String.fromCharCode(...b)).replaceAll("+","-").replaceAll("/","_").replaceAll("=",""); }

async function rest(path:string, init:RequestInit={}) {
  const h=new Headers(init.headers||{});
  h.set("apikey", SERVICE_KEY);
  if (!SERVICE_KEY.startsWith("sb_secret_")) h.set("Authorization", `Bearer ${SERVICE_KEY}`);
  if (!h.has("Content-Type")) h.set("Content-Type","application/json");
  return authAwareFetch(`${SUPABASE_URL}/rest/v1/${path}`, {...init,headers:h});
}
async function rpc(name:string, body:unknown) {
  return rest(`rpc/${name}`, {method:"POST", body:JSON.stringify(body)});
}
function clientIp(req:Request){return String(req.headers.get("x-forwarded-for")||req.headers.get("cf-connecting-ip")||req.headers.get("x-real-ip")||"unknown").split(",")[0].trim().slice(0,128)}
async function enforceLoginRateLimit(req:Request,username:string){const ip=clientIp(req),ipHash=await sha256(`ip:${ip}`),userHash=await sha256(`user:${username.toLowerCase()}`),pairHash=await sha256(`pair:${username.toLowerCase()}|${ip}`);const r=await rpc("cc_login_attempt_allow",{p_ip_hash:ipHash,p_user_hash:userHash,p_pair_hash:pairHash});if(!r.ok)return{ok:false,allowed:false,retryAfterSeconds:0};const x=await r.json().catch(()=>({}));return{ok:true,allowed:!!x?.allowed,retryAfterSeconds:Number(x?.retry_after_seconds||0)}}
async function session(req:Request) {
  const a=req.headers.get("Authorization")||"";
  const token=a.startsWith("Bearer ")?a.slice(7).trim():"";
  if(!token) return null;
  const r=await rpc("cc_legacy_session_user", {p_token_hash:await sha256(token)});
  if(!r.ok) return null;
  const rows=await r.json();
  if(!Array.isArray(rows)||!rows.length) return null;
  return {token,user:rows[0]};
}

Deno.serve(async req=>{
  if(req.method==="OPTIONS") return new Response(null,{status:204,headers:cors});
  const url=new URL(req.url);
  const action=url.pathname.split("/").filter(Boolean).pop()||"";
  try {
    if(action==="health" && req.method==="GET") return json({ok:true,service:"city-center-legacy-app-api",version:2});

    if(action==="login" && req.method==="POST") {
      const b=await req.json().catch(()=>({}));
      const username=String(b.username||"").trim().toLowerCase();
      const password=String(b.password||"");
      if(!username||!password) return json({error:"Invalid username or password"},400);
      const limit=await enforceLoginRateLimit(req,username);
      if(!limit.ok) return json({error:"Login temporarily unavailable"},503);
      if(!limit.allowed) return json({error:"Too many login attempts. Try again later.",retryAfterSeconds:limit.retryAfterSeconds},429);
      const vr=await rpc("cc_legacy_verify_password", {p_username:username,p_password:password});
      if(!vr.ok) return json({error:"Authentication unavailable"},500);
      const rows=await vr.json();
      if(!Array.isArray(rows)||!rows.length) { await new Promise(r=>setTimeout(r,350)); return json({error:"Invalid username or password"},401); }
      const token=randomToken();
      const cr=await rpc("cc_legacy_create_session", {p_user_id:rows[0].user_id,p_token_hash:await sha256(token),p_hours:12});
      if(!cr.ok) return json({error:"Could not create session"},500);
      const exp=await cr.json();
      return json({token,expiresAt:exp,user:{username:rows[0].username,role:rows[0].role,branches:rows[0].branches||[],firstName:rows[0].first_name||"",lastName:rows[0].last_name||""}});
    }

    const s=await session(req);
    if(!s) return json({error:"Unauthorized"},401);

    if(action==="logout" && req.method==="POST") {
      await rpc("cc_legacy_delete_session", {p_token_hash:await sha256(s.token)}).catch(()=>{});
      return json({ok:true});
    }
    if(action==="me" && req.method==="GET") return json({user:{username:s.user.username,role:s.user.role,branches:s.user.branches||[],firstName:s.user.first_name||"",lastName:s.user.last_name||""},expiresAt:s.user.expires_at});

    if(action==="data") {
      const key=String(url.searchParams.get("key")||"");
      const prefix=String(url.searchParams.get("prefix")||"");
      if(req.method==="GET") {
        if(key) {
          if(!allowedKey(key)) return json({error:"Forbidden key"},403);
          const r=await rest(`app_data?select=key,value,updated_at&key=eq.${encodeURIComponent(key)}&limit=1`);
          if(!r.ok) return json({error:"Read failed"},500);
          const rows=await r.json(); return json({row:Array.isArray(rows)&&rows.length?rows[0]:null});
        }
        if(prefix) {
          if(prefix!=="submission:") return json({error:"Forbidden prefix"},403);
          const r=await rest(`app_data?select=key,value,updated_at&key=like.${encodeURIComponent(prefix+"*")}&order=updated_at.desc&limit=1000`);
          if(!r.ok) return json({error:"Read failed"},500);
          return json({rows:await r.json()});
        }
        return json({error:"key or prefix required"},400);
      }
      if(req.method==="PUT") {
        if(!key||!allowedKey(key)) return json({error:"Forbidden key"},403);
        const b=await req.json().catch(()=>null);
        if(!b || !("value" in b)) return json({error:"value required"},400);
        const payload=JSON.stringify(b.value);
        if(payload.length>2_000_000) return json({error:"Payload too large"},413);
        const r=await rest("app_data?on_conflict=key", {method:"POST",headers:{"Prefer":"resolution=merge-duplicates,return=representation"},body:JSON.stringify({key,value:b.value,updated_at:new Date().toISOString()})});
        if(!r.ok) return json({error:"Write failed"},500);
        const rows=await r.json(); return json({ok:true,row:rows?.[0]||null});
      }
      if(req.method==="DELETE") {
        if(!key||!/^submission:[A-Za-z0-9._:-]{1,160}$/.test(key)) return json({error:"Only individual submission rows may be deleted"},403);
        const r=await rest(`app_data?key=eq.${encodeURIComponent(key)}`,{method:"DELETE",headers:{"Prefer":"return=minimal"}});
        if(!r.ok) return json({error:"Delete failed"},500);
        return json({ok:true});
      }
    }

    return json({error:"Not found"},404);
  } catch(e) { if (e instanceof AuthenticationUnavailable) return json({ error: e.message, code: "TEMPORARILY_UNAVAILABLE" }, 503);
    console.error(e); return json({error:"Internal server error"},500);
  }
});
