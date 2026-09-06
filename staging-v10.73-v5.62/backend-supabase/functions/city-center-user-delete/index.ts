import { authAwareFetch, AuthenticationUnavailable } from "../_shared/auth-fetch.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); }
  catch { return {}; }
})();
const SERVICE_KEY = SECRET_KEYS.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, x-client-info, apikey",
  "Access-Control-Allow-Methods": "POST,OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: cors });
}
function bytesToHex(bytes: Uint8Array) {
  return [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function sha256Hex(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return bytesToHex(new Uint8Array(buf));
}
async function rest(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers || {});
  headers.set("apikey", SERVICE_KEY);
  if (!SERVICE_KEY.startsWith("sb_secret_")) headers.set("Authorization", `Bearer ${SERVICE_KEY}`);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return authAwareFetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers });
}
async function userById(id: string) {
  const r = await rest(`cc_users?select=id,username,full_name,role,branch,active&id=eq.${encodeURIComponent(id)}&limit=1`);
  if (!r.ok) return null;
  const rows = await r.json();
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}
async function sessionAdmin(req: Request) {
  const auth = req.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const r = await rest(`cc_sessions?select=user_id,expires_at&token_hash=eq.${tokenHash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`);
  if (!r.ok) return null;
  const rows = await r.json();
  if (!Array.isArray(rows) || !rows.length || !rows[0].user_id) return null;
  const user = await userById(rows[0].user_id);
  if (!user || !user.active || user.role !== "Admin") return null;
  return user;
}
async function activeAdminCount() {
  const r = await rest("cc_users?select=id&role=eq.Admin&active=eq.true");
  if (!r.ok) throw new Error(await r.text());
  const rows = await r.json();
  return Array.isArray(rows) ? rows.length : 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const admin = await sessionAdmin(req);
    if (!admin) return json({ error: "Admin permission required" }, 401);
    const body = await req.json().catch(() => ({}));
    const id = String(body.id || "");
    if (!id) return json({ error: "User id is required" }, 400);
    const target = await userById(id);
    if (!target) return json({ error: "User not found" }, 404);
    if (target.id === admin.id) return json({ error: "You cannot delete your own account" }, 400);
    if (target.role === "Admin" && target.active && await activeAdminCount() <= 1) {
      return json({ error: "At least one active Admin is required" }, 400);
    }
    await rest(`cc_sessions?user_id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
    const r = await rest(`cc_users?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "Prefer": "return=representation" },
    });
    if (!r.ok) return json({ error: await r.text() }, 500);
    const rows = await r.json();
    if (!Array.isArray(rows) || !rows.length) return json({ error: "User could not be deleted" }, 500);
    return json({ ok: true, deleted: { id: target.id, username: target.username, role: target.role } });
  } catch (err) { if (err instanceof AuthenticationUnavailable) return json({ error: err.message, code: "TEMPORARILY_UNAVAILABLE" }, 503);
    console.error(err);
    return json({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
