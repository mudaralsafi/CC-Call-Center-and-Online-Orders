import { authAwareFetch, AuthenticationUnavailable } from "../_shared/auth-fetch.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS = (() => {
  try {
    return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
  } catch {
    return {};
  }
})();
const SERVICE_KEY =
  SECRET_KEYS.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, content-type, x-client-info, apikey",
  "Access-Control-Allow-Methods": "POST,OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: cors });

function hex(bytes: Uint8Array) {
  return [...bytes].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function sha(value: string) {
  return hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  );
}
async function rest(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers || {});
  headers.set("apikey", SERVICE_KEY);
  if (!SERVICE_KEY.startsWith("sb_secret_"))
    headers.set("Authorization", `Bearer ${SERVICE_KEY}`);
  if (!headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  return authAwareFetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers });
}
async function session(req: Request) {
  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : "";
  if (!token) return null;
  const tokenHash = await sha(token);
  const sessionResponse = await rest(
    `cc_sessions?select=user_id&token_hash=eq.${tokenHash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`,
  );
  if (!sessionResponse.ok) return null;
  const sessions = await sessionResponse.json();
  if (!Array.isArray(sessions) || !sessions.length || !sessions[0].user_id)
    return null;
  const userResponse = await rest(
    `cc_users?select=id,username,full_name,role,branch,active&id=eq.${encodeURIComponent(sessions[0].user_id)}&limit=1`,
  );
  if (!userResponse.ok) return null;
  const users = await userResponse.json();
  const user = Array.isArray(users) && users.length ? users[0] : null;
  return user && user.active ? user : null;
}
async function branches() {
  const response = await rest(
    "cc_live_state?select=value&key=eq.cc6_branches&limit=1",
  );
  if (!response.ok) return [];
  const rows = await response.json();
  return Array.isArray(rows) && Array.isArray(rows[0]?.value)
    ? rows[0].value
    : [];
}
async function rpc(name: string, args: Record<string, unknown>) {
  const response = await rest(`rpc/${name}`, {
    method: "POST",
    body: JSON.stringify(args),
  });
  let body: any = null;
  try {
    body = await response.json();
  } catch {
    body = { error: await response.text() };
  }
  return { response, body };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const user = await session(req);
    if (!user) return json({ error: "Unauthorized" }, 401);
    if (!["Branch Manager", "Admin", "Supervisor"].includes(user.role)) {
      return json({ error: "Branch operations permission required" }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "branch").trim();
    const branch = String(body.branch || "").trim();
    if (!branch) return json({ error: "Branch is required" }, 400);
    const configuredBranches = await branches();
    if (configuredBranches.length && !configuredBranches.includes(branch))
      return json({ error: "Invalid branch" }, 400);
    if (user.role === "Branch Manager" && user.branch !== branch) {
      return json({ error: "This account is locked to another branch" }, 403);
    }

    const actor = user.full_name || user.username || user.role;
    let operation;

    if (action === "availability") {
      const sku = String(body.sku || "").trim();
      if (!sku || typeof body.available !== "boolean")
        return json({ error: "SKU and availability are required" }, 400);
      operation = await rpc("cc_set_availability_atomic_v1", {
        p_branch: branch,
        p_sku: sku,
        p_available: body.available,
        p_actor_user_id: user.id,
        p_actor_label: actor,
        p_actor_role: user.role,
      });
    } else if (action === "delay") {
      const delta=Number(body.delta),reset=body.reset;
      if(!Number.isInteger(delta)||delta<0||delta>180||typeof reset!=="boolean"||!body.requestId) return json({error:"Invalid ETA command"},400);
      operation=await rpc("cc_adjust_branch_delay_v1",{p_branch:branch,p_delta:delta,p_reset:reset,p_request_id:String(body.requestId),p_actor_user_id:user.id,p_actor_label:actor,p_actor_role:user.role});
    } else if (action === "modifierAvailability") {
      const optionId = String(body.option || "").trim();
      if (!optionId || typeof body.available !== "boolean")
        return json(
          { error: "Modifier option and availability are required" },
          400,
        );
      operation = await rpc("cc_set_modifier_availability_atomic_v1", {
        p_branch: branch,
        p_option_id: optionId,
        p_available: body.available,
        p_actor_user_id: user.id,
        p_actor_label: actor,
        p_actor_role: user.role,
      });
    } else if (action === "bulkReset") {
      const target = String(body.target || "").trim();
      if (!["items", "modifiers", "areas"].includes(target))
        return json({ error: "Invalid bulk reset target" }, 400);
      operation = await rpc("cc_bulk_reset_branch_atomic_v1", {
        p_branch: branch,
        p_target: target,
        p_actor_user_id: user.id,
        p_actor_label: actor,
        p_actor_role: user.role,
      });
    } else if (action === "areaOverride") {
      const areaKey = String(body.areaKey || "").trim();
      const extraMinutes = Math.max(
        0,
        Math.min(180, Number(body.extraMinutes) || 0),
      );
      if (!areaKey || typeof body.closed !== "boolean")
        return json({ error: "Area and closed status are required" }, 400);
      operation = await rpc("cc_update_area_override_atomic_v1", {
        p_branch: branch,
        p_area_key: areaKey,
        p_closed: body.closed,
        p_extra_minutes: extraMinutes,
        p_actor_user_id: user.id,
        p_actor_label: actor,
        p_actor_role: user.role,
      });
    } else {
      if (
        user.role === "Branch Manager" &&
        (body.autoBusy !== undefined || body.maxActive !== undefined)
      ) {
        return json(
          { error: "Branch Manager may only change Busy status and ETA delay" },
          403,
        );
      }
      operation = await rpc("cc_update_branch_load_atomic_v2", {
        p_branch: branch,
        p_manual_busy: body.manualBusy === undefined ? null : !!body.manualBusy,
        p_delay_minutes:
          body.delayMinutes === undefined
            ? null
            : Math.max(0, Math.min(180, Number(body.delayMinutes) || 0)),
        p_auto_busy: body.autoBusy === undefined ? null : !!body.autoBusy,
        p_max_active:
          body.maxActive === undefined
            ? null
            : Math.max(1, Math.min(99, Number(body.maxActive) || 8)),
        p_actor_user_id: user.id,
        p_actor_label: actor,
        p_actor_role: user.role,
      });
    }

    if (!operation.response.ok) {
      return json(
        {
          error:
            operation.body?.message ||
            operation.body?.error ||
            "Could not update branch operations",
        },
        409,
      );
    }
    return json(operation.body, 200);
  } catch (error) { if (error instanceof AuthenticationUnavailable) return json({ error: error.message, code: "TEMPORARILY_UNAVAILABLE" }, 503);
    console.error(error);
    return json(
      { error: error instanceof Error ? error.message : String(error) },
      500,
    );
  }
});


