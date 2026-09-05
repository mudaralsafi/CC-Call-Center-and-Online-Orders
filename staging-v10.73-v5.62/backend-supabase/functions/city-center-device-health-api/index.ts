import { authAwareFetch, AuthenticationUnavailable } from "../_shared/auth-fetch.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); }
  catch { return {}; }
})();
const SERVICE_KEY = SECRET_KEYS.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const OFFLINE_AFTER_SECONDS = 20;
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
async function branches() {
  const response = await rest("cc_live_state?select=value&key=eq.cc6_branches&limit=1");
  if (!response.ok) return [];
  const rows = await response.json();
  return Array.isArray(rows) && Array.isArray(rows[0]?.value)
    ? rows[0].value.map((value: unknown) => String(value || "").trim()).filter(Boolean)
    : [];
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  try {
    const user = await session(req);
    if (!user) return json({ error: "Unauthorized" }, 401);
    const configuredBranches = await branches();

    if (req.method === "POST") {
      if (user.role !== "Branch Manager") return json({ error: "Branch Manager permission required" }, 403);
      const body = await req.json().catch(() => ({}));
      const branch = String(body.branch || user.branch || "").trim();
      if (!branch || user.branch !== branch || !configuredBranches.includes(branch)) return json({ error: "Invalid branch device" }, 403);
      const deviceId = String(body.deviceId || "").trim().slice(0, 128);
      const appVersion = String(body.appVersion || "").trim().slice(0, 80);
      const offline = body.offline === true;
      if (!deviceId) return json({ error: "Device ID is required" }, 400);

      const now = new Date();
      const seen = offline ? new Date(0) : now;
      const response = await rest("cc_branch_device_heartbeats?on_conflict=branch", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify({
          branch,
          device_id: deviceId,
          app_version: appVersion || null,
          user_id: user.id,
          last_seen_at: seen.toISOString(),
          updated_at: now.toISOString(),
        }),
      });
      if (!response.ok) return json({ error: "Could not update device heartbeat" }, 503);
      return json({ ok: true, branch, online: !offline, lastSeenAt: seen.toISOString(), offlineAfterSeconds: OFFLINE_AFTER_SECONDS });
    }

    if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);
    if (!["Call Center Agent", "Admin", "Supervisor", "Branch Manager"].includes(String(user.role || ""))) return json({ error: "Forbidden" }, 403);

    const now = new Date();
    const nowMs = now.getTime();
    const heartbeatResponse = await rest("cc_branch_device_heartbeats?select=branch,last_seen_at,app_version,updated_at");
    if (!heartbeatResponse.ok) return json({ error: "Could not read branch device health" }, 503);
    const heartbeatRows = await heartbeatResponse.json();
    const byBranch = new Map<string, any>();
    if (Array.isArray(heartbeatRows)) {
      for (const row of heartbeatRows) byBranch.set(String(row?.branch || ""), row);
    }

    const result: Record<string, unknown> = {};
    for (const branch of configuredBranches) {
      const heartbeat = byBranch.get(branch);
      const lastSeenAt = heartbeat?.last_seen_at || null;
      const seenMs = lastSeenAt ? Date.parse(lastSeenAt) : Number.NaN;
      const ageSeconds = Number.isFinite(seenMs) ? Math.max(0, Math.floor((nowMs - seenMs) / 1000)) : null;
      result[branch] = {
        online: ageSeconds !== null && ageSeconds <= OFFLINE_AFTER_SECONDS,
        lastSeenAt,
        ageSeconds,
        appVersion: heartbeat?.app_version || null,
        heartbeatEnrolled: !!heartbeat,
        source: heartbeat ? "android_heartbeat" : "not_enrolled",
      };
    }

    return json({ branches: result, offlineAfterSeconds: OFFLINE_AFTER_SECONDS, serverTime: now.toISOString() });
  } catch (error) { if (error instanceof AuthenticationUnavailable) return json({ error: error.message, code: "TEMPORARILY_UNAVAILABLE" }, 503);
    console.error(error);
    return json({ error: error instanceof Error ? error.message : String(error) }, 500);
  }
});


