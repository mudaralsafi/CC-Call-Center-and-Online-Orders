import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { authAwareFetch, AuthenticationUnavailable } from "../_shared/auth-fetch.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}") } catch { return {} } })();
const SERVICE_KEY = SECRET_KEYS.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, x-client-info, apikey",
  "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: cors });

async function sha256Hex(s: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  return [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function rest(path: string, init: RequestInit = {}) {
  const h = new Headers(init.headers || {});
  h.set("apikey", SERVICE_KEY);
  if (!SERVICE_KEY.startsWith("sb_secret_")) h.set("Authorization", `Bearer ${SERVICE_KEY}`);
  if (!h.has("Content-Type")) h.set("Content-Type", "application/json");
  return authAwareFetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: h });
}
async function activeConfig() {
  const r = await rest("cc_android_ui_config_versions?select=version,config,note,created_at&is_active=eq.true&limit=1");
  if (!r.ok) throw new Error(await r.text());
  const rows = await r.json();
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}
async function requireAdmin(req: Request) {
  const auth = req.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return false;
  const hash = await sha256Hex(token);
  const sr = await rest(`cc_sessions?select=user_id,expires_at&token_hash=eq.${hash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`);
  if (!sr.ok) return false;
  const sessions = await sr.json();
  if (!Array.isArray(sessions) || !sessions.length || !sessions[0].user_id) return false;
  const ur = await rest(`cc_users?select=role,active&id=eq.${encodeURIComponent(sessions[0].user_id)}&limit=1`);
  if (!ur.ok) return false;
  const users = await ur.json();
  return Array.isArray(users) && users.length && users[0].active === true && users[0].role === "Admin";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  try {
    if (req.method === "GET") {
      const row = await activeConfig();
      if (!row) return json({ error: "No active UI configuration" }, 404);
      return json({ ok: true, version: Number(row.version), config: row.config, note: row.note || "", updatedAt: row.created_at });
    }
    if (!(await requireAdmin(req))) return json({ error: "Admin permission required" }, 403);
    if (req.method === "PUT") {
      const body = await req.json().catch(() => ({}));
      const config = body?.config;
      if (!config || typeof config !== "object" || Array.isArray(config)) return json({ error: "config must be a JSON object" }, 400);
      if (Number(config.schemaVersion || 0) < 1) return json({ error: "Unsupported schemaVersion" }, 400);
      const r = await rest("rpc/cc_set_android_ui_config", { method: "POST", body: JSON.stringify({ p_config: config, p_note: String(body.note || "").slice(0, 300) }) });
      if (!r.ok) return json({ error: await r.text() }, 500);
      const rows = await r.json();
      return json({ ok: true, ...(Array.isArray(rows) && rows.length ? rows[0] : {}) });
    }
    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const version = Number(body.activateVersion || 0);
      if (!Number.isFinite(version) || version <= 0) return json({ error: "activateVersion is required" }, 400);
      const r = await rest("rpc/cc_activate_android_ui_config_version", { method: "POST", body: JSON.stringify({ p_version: version }) });
      if (!r.ok) return json({ error: await r.text() }, 500);
      const rows = await r.json();
      return json({ ok: true, ...(Array.isArray(rows) && rows.length ? rows[0] : {}) });
    }
    return json({ error: "Method not allowed" }, 405);
  } catch (e) {
    if (e instanceof AuthenticationUnavailable) return json({error:e.message,code:'TEMPORARILY_UNAVAILABLE'},503);
    console.error(e);
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});

