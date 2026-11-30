import { authAwareFetch, AuthenticationUnavailable } from "../_shared/auth-fetch.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); }
  catch { return {}; }
})();
const SERVICE_KEY = SECRET_KEYS.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const REQUEST_TIMEOUT_MS = 4_000;
const RETRY_DELAY_MS = 200;
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, x-client-info, apikey",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: cors });

function hex(bytes: Uint8Array) {
  return [...bytes].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function sha(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}
async function rest(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers || {});
  headers.set("apikey", SERVICE_KEY);
  if (!SERVICE_KEY.startsWith("sb_secret_")) headers.set("Authorization", `Bearer ${SERVICE_KEY}`);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  let lastError: unknown = new Error("Data request did not run");
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await authAwareFetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers, signal: controller.signal });
      if (!RETRYABLE_STATUSES.has(response.status) || attempt === 1) return response;
      lastError = new Error(`Transient data response (${response.status})`);
    } catch (error) {
      lastError = error;
      if (attempt === 1) throw error;
    } finally {
      clearTimeout(timeout);
    }
    await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
  }
  throw lastError;
}
async function session(req: Request) {
  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token) return null;
  const tokenHash = await sha(token);
  const sessionResponse = await rest(`cc_sessions?select=user_id&token_hash=eq.${tokenHash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`);
  if (!sessionResponse.ok) return null;
  const sessions = await sessionResponse.json();
  if (!Array.isArray(sessions) || !sessions.length || !sessions[0].user_id) return null;
  const userResponse = await rest(`cc_users?select=id,username,full_name,role,branch,active&id=eq.${encodeURIComponent(sessions[0].user_id)}&limit=1`);
  if (!userResponse.ok) return null;
  const users = await userResponse.json();
  const user = Array.isArray(users) && users.length ? users[0] : null;
  return user && user.active ? user : null;
}
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  try {
    const user = await session(req);
    if (!user) return json({ error: "Unauthorized" }, 401);
    if (req.method === "POST") {
      if (user.role !== "Branch Manager") return json({ error: "Branch Manager permission required" }, 403);
      const body = await req.json().catch(() => ({}));
      const branch = String(body.branch || user.branch || "").trim();
      if (!branch || user.branch !== branch) return json({ error: "Invalid branch device" }, 403);
      const deviceId = String(body.deviceId || "").trim().slice(0, 128);
      const appVersion = String(body.appVersion || "").trim().slice(0, 80);
      if (!deviceId) return json({ error: "Device ID is required" }, 400);

      const response = await rest("rpc/cc_record_branch_device_heartbeat_v1", {
        method: "POST",
        body: JSON.stringify({
          p_branch: branch, p_device_id: deviceId, p_app_version: appVersion || null,
          p_user_id: user.id, p_offline: body.offline === true,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok && result?.message === "Invalid branch device")
        return json({ error: result.message }, 403);
      if (!response.ok || result?.ok !== true) return json({ error: "Could not update device heartbeat" }, 503);
      return json(result);
    }

    if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);
    if (!["Call Center Agent", "Admin", "Supervisor", "Branch Manager"].includes(String(user.role || ""))) return json({ error: "Forbidden" }, 403);

    const heartbeatResponse = await rest("rpc/cc_branch_device_health_snapshot_v1", { method: "POST", body: "{}" });
    const snapshot = await heartbeatResponse.json().catch(() => null);
    if (!heartbeatResponse.ok || !snapshot?.branches || typeof snapshot.serverTime !== "string"
      || !Number.isFinite(snapshot.offlineAfterSeconds))
      return json({ error: "Could not read branch device health" }, 503);
    return json(snapshot);
  } catch (error) { if (error instanceof AuthenticationUnavailable) return json({ error: error.message, code: "TEMPORARILY_UNAVAILABLE" }, 503);
    console.error(error);
    return json({ error: error instanceof Error ? error.message : String(error) }, 500);
  }
});


