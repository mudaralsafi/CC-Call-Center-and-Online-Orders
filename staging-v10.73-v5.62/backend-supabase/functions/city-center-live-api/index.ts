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
const BRANCHES = new Set([
  "Harithiya",
  "Saydia",
  "Naseem",
  "Baghdad Mall",
  "Babylon Mall",
  "Jadriya Mall",
]);
const ROLES = new Set([
  "Admin",
  "Supervisor",
  "Branch Manager",
  "Call Center Agent",
]);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, content-type, x-client-info, apikey",
  "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

const allStateKeys = [
  "cc74_menu",
  "cc76_categories",
  "cc74_item_mods",
  "cc6_customers",
  "cc6_area_routes",
  "cc6_orders",
  "cc6_complaints",
  "cc6_audit",
  "cc6_avail",
  "cc6_modifier_avail",
  "cc6_branch_load",
  "cc6_hours",
  "cc6_layout",
  "cc6_branches",
];
const readableKeysByRole: Record<string, Set<string>> = {
  "Call Center Agent": new Set(allStateKeys),
  "Branch Manager": new Set([
    "cc74_menu",
    "cc76_categories",
    "cc74_item_mods",
    "cc6_area_routes",
    "cc6_orders",
    "cc6_audit",
    "cc6_avail",
    "cc6_modifier_avail",
    "cc6_branch_load",
    "cc6_hours",
    "cc6_layout",
    "cc6_branches",
  ]),
  Supervisor: new Set([
    "cc6_area_routes",
    "cc6_orders",
    "cc6_audit",
    "cc6_avail",
    "cc6_modifier_avail",
    "cc6_branch_load",
    "cc6_hours",
  ]),
  Admin: new Set(allStateKeys),
};
const writableKeysByRole: Record<string, Set<string>> = {
  "Call Center Agent": new Set([
    "cc6_customers",
    "cc6_orders",
    "cc6_complaints",
    "cc6_audit",
  ]),
  "Branch Manager": new Set([
    "cc6_orders",
    "cc6_avail",
    "cc6_branch_load",
    "cc6_audit",
  ]),
  Supervisor: new Set([
    "cc6_orders",
    "cc6_avail",
    "cc6_branch_load",
    "cc6_hours",
    "cc6_audit",
  ]),
  Admin: new Set(allStateKeys),
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: cors });
}
function b64ToBytes(s: string) {
  const bin = atob(s);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
function bytesToHex(bytes: Uint8Array) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function bytesToB64(bytes: Uint8Array) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
async function sha256Hex(s: string) {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(s),
  );
  return bytesToHex(new Uint8Array(buf));
}
async function pbkdf2(password: string, saltB64: string, iterations: number) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: b64ToBytes(saltB64), iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}
function constantTimeEq(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
async function passwordRecord(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const saltB64 = bytesToB64(salt);
  const iterations = 210000;
  const derived = await pbkdf2(password, saltB64, iterations);
  return { salt_b64: saltB64, hash_b64: bytesToB64(derived), iterations };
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
function clientIp(req: Request) {
  return String(
    req.headers.get("x-forwarded-for") ||
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-real-ip") ||
      "unknown",
  )
    .split(",")[0]
    .trim()
    .slice(0, 128);
}
async function enforceLoginRateLimit(req: Request, username: string) {
  const ip = clientIp(req);
  const ipHash = await sha256Hex(`ip:${ip}`);
  const userHash = await sha256Hex(`user:${username.toLowerCase()}`);
  const pairHash = await sha256Hex(`pair:${username.toLowerCase()}|${ip}`);
  const r = await rest("rpc/cc_login_attempt_allow", {
    method: "POST",
    body: JSON.stringify({
      p_ip_hash: ipHash,
      p_user_hash: userHash,
      p_pair_hash: pairHash,
    }),
  });
  if (!r.ok) return { ok: false, allowed: false, retryAfterSeconds: 0 };
  const x = await r.json().catch(() => ({}));
  return {
    ok: true,
    allowed: !!x?.allowed,
    retryAfterSeconds: Number(x?.retry_after_seconds || 0),
  };
}

function cleanUsername(v: unknown) {
  return String(v || "").trim();
}
function validUsername(v: string) {
  return /^[A-Za-z0-9.-]{3,40}$/.test(v);
}
function cleanFullName(v: unknown) {
  return String(v || "")
    .trim()
    .slice(0, 100);
}
function publicUser(u: any) {
  return {
    id: u.id,
    username: u.username,
    fullName: u.full_name || "",
    role: u.role,
    branch: u.branch || null,
    active: !!u.active,
    createdAt: u.created_at || null,
    updatedAt: u.updated_at || null,
    lastLoginAt: u.last_login_at || null,
  };
}

async function getUserByUsername(username: string) {
  const r = await rest(
    `cc_users?select=id,username,full_name,role,branch,salt_b64,hash_b64,iterations,active,created_at,updated_at,last_login_at&username=ilike.${encodeURIComponent(username)}&limit=20`,
  );
  if (!r.ok) return null;
  const rows = await r.json();
  return Array.isArray(rows)
    ? rows.find(
        (x: any) => String(x.username).toLowerCase() === username.toLowerCase(),
      ) || null
    : null;
}
async function getUserById(id: string) {
  const r = await rest(
    `cc_users?select=id,username,full_name,role,branch,active,created_at,updated_at,last_login_at&id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  if (!r.ok) return null;
  const rows = await r.json();
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

async function sessionFromRequest(req: Request) {
  const auth = req.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const r = await rest(
    `cc_sessions?select=token_hash,user_id,role,branch,username,display_name,expires_at&token_hash=eq.${tokenHash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`,
  );
  if (!r.ok) return null;
  const rows = await r.json();
  if (!Array.isArray(rows) || !rows.length || !rows[0].user_id) return null;
  const sess = rows[0];
  const user = await getUserById(sess.user_id);
  if (!user || !user.active || !ROLES.has(user.role)) {
    await rest(`cc_sessions?token_hash=eq.${tokenHash}`, {
      method: "DELETE",
    }).catch(() => {});
    return null;
  }
  await rest(`cc_sessions?token_hash=eq.${tokenHash}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      last_seen_at: new Date().toISOString(),
      role: user.role,
      branch: user.branch || null,
      username: user.username,
      display_name: user.full_name || "",
    }),
  }).catch(() => {});
  return { tokenHash, user, role: user.role, branch: user.branch || null };
}

function roleCanRead(role: string, key: string) {
  return readableKeysByRole[role]?.has(key) ?? false;
}
function roleCanWrite(role: string, key: string) {
  return writableKeysByRole[role]?.has(key) ?? false;
}

async function getOrderProjectionVersion() {
  const response = await rest("rpc/cc_order_projection_version_v1", {
    method: "POST",
    body: "{}",
  });
  if (!response.ok) throw new Error(await response.text());
  return String(await response.json());
}

async function getStateRow(key: string, session?: any) {
  if (key === "cc6_orders") {
    const branch = session?.role === "Branch Manager"
      ? String(session.branch || "").trim()
      : "";
    const projection = await rest(
      branch
        ? "rpc/cc_order_projection_state_for_branch_v1"
        : "rpc/cc_order_projection_state_v1",
      {
        method: "POST",
        body: branch ? JSON.stringify({ p_branch: branch }) : "{}",
      },
    );
    if (!projection.ok) throw new Error(await projection.text());
    return await projection.json();
  }
  const r = await rest(
    `cc_live_state?select=key,value,updated_at&key=eq.${encodeURIComponent(key)}&limit=1`,
  );
  if (!r.ok) throw new Error(await r.text());
  const rows = await r.json();
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}
async function getStateRows(session: any, since?: string, upperBound?: string, knownOrders = "", workingSet = false) {
  const role = String(session?.role || "");
  const readsOrders = roleCanRead(role, "cc6_orders");
  const lowerFilter = since
    ? `&updated_at=gt.${encodeURIComponent(since)}`
    : "";
  const upperFilter = upperBound
    ? `&updated_at=lte.${encodeURIComponent(upperBound)}`
    : "";
  const stateRequest = rest(
    `cc_live_state?select=key,value,updated_at&key=neq.cc6_orders&order=updated_at.asc${lowerFilter}${upperFilter}`,
  );
  // Static state and the order probe are independent. Running them together
  // avoids adding a second database-network round trip to every sync request.
  const orderProbe = !readsOrders ? Promise.resolve(null) : (async () => {
    if (workingSet) {
      const response = await rest("rpc/cc_order_working_set_v1", {
        method: "POST", body: JSON.stringify({ p_branch: session.role === "Branch Manager" ? session.branch : "", p_known: knownOrders }),
      });
      if (!response.ok) throw new Error("Order synchronization temporarily unavailable");
      const result = await response.json();
      if (result?.scope !== "working-v1" || typeof result.checkpoint !== "string" || (result.row !== null && !Array.isArray(result.row?.value))) throw new Error("Invalid order synchronization response");
      return result;
    }
    const response = await rest("rpc/cc_order_sync_checkpoint_v1", {
      method: "POST", body: JSON.stringify({ p_branch: session.role === "Branch Manager" ? session.branch : "" }),
    });
    if (!response.ok) throw new Error("Order synchronization temporarily unavailable");
    return String(await response.json());
  })();
  const [r, probedOrders] = await Promise.all([stateRequest, orderProbe]);
  if (!r.ok) throw new Error(await r.text());
  const rows = await r.json();
  const readableRows = (Array.isArray(rows) ? rows : []).filter((row: any) =>
    roleCanRead(role, row.key),
  );
  if (readsOrders) {
    // Compare visible row identities, never commit order inferred from timestamps.
    // Older clients without a checkpoint safely receive the complete projection.
    if (workingSet) {
      if (probedOrders.row) readableRows.push(probedOrders.row);
    } else {
    const includeOrders = !knownOrders || knownOrders !== probedOrders;
    if (includeOrders) {
      const orders = await getStateRow("cc6_orders", session);
      if (orders) readableRows.push(orders);
    }
    }
  }
  (readableRows as any).ordersCheckpoint = (workingSet ? probedOrders?.checkpoint : probedOrders) || "";
  return readableRows.sort((a: any, b: any) =>
    String(a.updated_at || "").localeCompare(String(b.updated_at || "")),
  );
}

function stable(x: unknown) {
  return JSON.stringify(x);
}
function sameExcept(objA: any, objB: any, allowed: Set<string>) {
  const keys = new Set([
    ...Object.keys(objA || {}),
    ...Object.keys(objB || {}),
  ]);
  for (const k of keys)
    if (!allowed.has(k) && stable(objA?.[k]) !== stable(objB?.[k]))
      return false;
  return true;
}
async function validateBranchManagerWrite(
  session: any,
  key: string,
  nextValue: any,
) {
  const branch = session.branch;
  if (!branch || !BRANCHES.has(branch))
    return "Branch Manager has no valid assigned branch";
  const current = await getStateRow(key);
  const oldValue = current?.value;
  if (key === "cc6_branch_load" || key === "cc6_avail") {
    const oldObj = oldValue && typeof oldValue === "object" ? oldValue : {};
    const nextObj = nextValue && typeof nextValue === "object" ? nextValue : {};
    const keys = new Set([...Object.keys(oldObj), ...Object.keys(nextObj)]);
    for (const b of keys)
      if (b !== branch && stable(oldObj[b]) !== stable(nextObj[b]))
        return `Cannot change another branch (${b})`;
    return null;
  }
  if (key === "cc6_orders") {
    if (!Array.isArray(oldValue) || !Array.isArray(nextValue))
      return "Invalid orders payload";
    if (oldValue.length !== nextValue.length)
      return "Branch Managers cannot add or delete orders";
    const nextById = new Map(nextValue.map((o: any) => [String(o.id), o]));
    const allowed = new Set([
      "status",
      "statusHistory",
      "acceptedAt",
      "dispatchedAt",
      "deliveredAt",
      "revisionAck",
      "revisionAckAt",
    ]);
    for (const oldOrder of oldValue) {
      const n = nextById.get(String(oldOrder.id));
      if (!n) return "Branch Managers cannot delete orders";
      if (oldOrder.branch !== branch) {
        if (stable(oldOrder) !== stable(n))
          return "Cannot change an order assigned to another branch";
      } else {
        if (n.branch !== branch)
          return "Cannot move an order to another branch";
        if (!sameExcept(oldOrder, n, allowed))
          return "Branch Managers may only update operational order status";
      }
    }
    return null;
  }
  return null;
}

async function listUsers() {
  const r = await rest(
    "cc_users?select=id,username,full_name,role,branch,active,created_at,updated_at,last_login_at&order=active.desc,full_name.asc,username.asc",
  );
  if (!r.ok) throw new Error(await r.text());
  const rows = await r.json();
  return (Array.isArray(rows) ? rows : []).map(publicUser);
}
async function activeAdminCount() {
  const r = await rest("cc_users?select=id&role=eq.Admin&active=eq.true");
  if (!r.ok) throw new Error(await r.text());
  const rows = await r.json();
  return Array.isArray(rows) ? rows.length : 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers: cors });
  const url = new URL(req.url);
  const path = url.pathname.split("/").filter(Boolean).pop() || "";

  try {
    if (path === "health" && req.method === "GET") {
      return json({
        ok: true,
        service: "city-center-live-api",
        version: 4,
        time: new Date().toISOString(),
      });
    }

    if (path === "login" && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const username = cleanUsername(body.username);
      const password = String(body.password || "");
      if (!validUsername(username) || !password)
        return json({ error: "Invalid username or password" }, 400);
      const limit = await enforceLoginRateLimit(req, username);
      if (!limit.ok)
        return json({ error: "Login temporarily unavailable" }, 503);
      if (!limit.allowed)
        return json(
          {
            error: "Too many login attempts. Try again later.",
            retryAfterSeconds: limit.retryAfterSeconds,
          },
          429,
        );
      const user = await getUserByUsername(username);
      if (!user || !user.active) {
        await new Promise((r) => setTimeout(r, 400));
        return json({ error: "Invalid username or password" }, 401);
      }
      const derived = await pbkdf2(
        password,
        user.salt_b64,
        Number(user.iterations || 210000),
      );
      if (!constantTimeEq(derived, b64ToBytes(user.hash_b64))) {
        await new Promise((r) => setTimeout(r, 450));
        return json({ error: "Invalid username or password" }, 401);
      }
      if (
        !ROLES.has(user.role) ||
        (user.role === "Branch Manager" && !BRANCHES.has(user.branch))
      ) {
        return json({ error: "User account is not configured correctly" }, 403);
      }
      const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
      const token = bytesToB64(tokenBytes)
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replaceAll("=", "");
      const tokenHash = await sha256Hex(token);
      const now = new Date();
      const expires = new Date(now.getTime() + 12 * 60 * 60 * 1000);
      const insert = await rest("cc_sessions", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          token_hash: tokenHash,
          user_id: user.id,
          username: user.username,
          display_name: user.full_name || "",
          role: user.role,
          branch: user.branch || null,
          created_at: now.toISOString(),
          last_seen_at: now.toISOString(),
          expires_at: expires.toISOString(),
        }),
      });
      if (!insert.ok) return json({ error: "Could not create session" }, 500);
      await rest(`cc_users?id=eq.${encodeURIComponent(user.id)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ last_login_at: now.toISOString() }),
      }).catch(() => {});
      return json({
        token,
        user: publicUser(user),
        role: user.role,
        branch: user.branch || null,
        expiresAt: expires.toISOString(),
      });
    }

    if (path === "logout" && req.method === "POST") {
      const auth = req.headers.get("Authorization") || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
      if (token)
        await rest(`cc_sessions?token_hash=eq.${await sha256Hex(token)}`, {
          method: "DELETE",
        }).catch(() => {});
      return json({ ok: true });
    }

    const session = await sessionFromRequest(req);
    if (!session) return json({ error: "Unauthorized" }, 401);

    if (path === "users") {
      if (session.role !== "Admin")
        return json({ error: "Admin permission required" }, 403);
      if (req.method === "GET") return json({ users: await listUsers() });

      if (req.method === "POST") {
        const body = await req.json().catch(() => ({}));
        const username = cleanUsername(body.username);
        const fullName = cleanFullName(body.fullName);
        const role = String(body.role || "");
        const branch =
          role === "Branch Manager" ? String(body.branch || "") : null;
        const password = String(body.password || "");
        if (!validUsername(username))
          return json(
            {
              error:
                "Username must be 3–40 characters using letters, numbers, dots or hyphens",
            },
            400,
          );
        if (fullName.length < 2)
          return json({ error: "Full name is required" }, 400);
        if (!ROLES.has(role)) return json({ error: "Invalid role" }, 400);
        if (role === "Branch Manager" && !BRANCHES.has(branch || ""))
          return json({ error: "Branch Manager requires a valid branch" }, 400);
        if (password.length < 8)
          return json({ error: "Password must be at least 8 characters" }, 400);
        if (await getUserByUsername(username))
          return json({ error: "Username already exists" }, 409);
        const pwd = await passwordRecord(password);
        const r = await rest("cc_users", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({
            username,
            full_name: fullName,
            role,
            branch,
            ...pwd,
            active: true,
            created_by: session.user.id,
            updated_at: new Date().toISOString(),
          }),
        });
        if (!r.ok) return json({ error: await r.text() }, 500);
        const rows = await r.json();
        return json({ user: publicUser(rows[0]) }, 201);
      }

      if (req.method === "PUT") {
        const body = await req.json().catch(() => ({}));
        const id = String(body.id || "");
        const existing = await getUserById(id);
        if (!existing) return json({ error: "User not found" }, 404);
        const patch: Record<string, unknown> = {
          updated_at: new Date().toISOString(),
        };
        if (body.fullName !== undefined) {
          const fullName = cleanFullName(body.fullName);
          if (fullName.length < 2)
            return json({ error: "Full name is required" }, 400);
          patch.full_name = fullName;
        }
        if (body.username !== undefined) {
          const username = cleanUsername(body.username);
          if (!validUsername(username))
            return json({ error: "Invalid username" }, 400);
          const other = await getUserByUsername(username);
          if (other && other.id !== id)
            return json({ error: "Username already exists" }, 409);
          patch.username = username;
        }
        const nextRole =
          body.role !== undefined ? String(body.role) : existing.role;
        const nextBranch =
          nextRole === "Branch Manager"
            ? String(body.branch ?? existing.branch ?? "")
            : null;
        if (!ROLES.has(nextRole)) return json({ error: "Invalid role" }, 400);
        if (nextRole === "Branch Manager" && !BRANCHES.has(nextBranch))
          return json({ error: "Branch Manager requires a valid branch" }, 400);
        if (existing.id === session.user.id && nextRole !== "Admin")
          return json({ error: "You cannot remove your own Admin role" }, 400);
        patch.role = nextRole;
        patch.branch = nextBranch;
        if (body.active !== undefined) {
          const active = !!body.active;
          if (existing.id === session.user.id && !active)
            return json({ error: "You cannot disable your own account" }, 400);
          if (
            existing.role === "Admin" &&
            !active &&
            (await activeAdminCount()) <= 1
          )
            return json(
              { error: "At least one active Admin is required" },
              400,
            );
          patch.active = active;
        }
        if (body.password) {
          const password = String(body.password);
          if (password.length < 8)
            return json(
              { error: "Password must be at least 8 characters" },
              400,
            );
          Object.assign(patch, await passwordRecord(password));
        }
        const r = await rest(`cc_users?id=eq.${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify(patch),
        });
        if (!r.ok) return json({ error: await r.text() }, 500);
        if (
          body.active === false ||
          nextRole !== existing.role ||
          nextBranch !== existing.branch ||
          body.password
        ) {
          await rest(`cc_sessions?user_id=eq.${encodeURIComponent(id)}`, {
            method: "DELETE",
          }).catch(() => {});
        }
        const rows = await r.json();
        return json({ user: publicUser(rows[0]) });
      }
      return json({ error: "Method not allowed" }, 405);
    }

    if (path === "bootstrap" && req.method === "GET") {
      const workingSet = url.searchParams.get("ordersScope") === "working-v1";
      const rows = await getStateRows(session, undefined, undefined, "", workingSet);
      const state: Record<string, unknown> = {};
      const versions: Record<string, string> = {};
      let serverCursor = new Date(0).toISOString();
      for (const row of rows) {
        state[row.key] = row.value;
        versions[row.key] = row.updated_at;
        if (row.updated_at > serverCursor) serverCursor = row.updated_at;
      }
      return json({
        state,
        versions,
        cursor: serverCursor,
        ordersCheckpoint: (rows as any).ordersCheckpoint,
        ordersScope: workingSet ? "working-v1" : "all",
        user: publicUser(session.user),
        role: session.role,
        branch: session.branch,
      });
    }

    if (path === "changes" && req.method === "GET") {
      const since = url.searchParams.get("since") || new Date(0).toISOString();
      // The timestamp cursor is configuration-only. Orders use visibility fingerprints.
      const upperBound = new Date().toISOString();
      const workingSet = url.searchParams.get("ordersScope") === "working-v1";
      const rows = await getStateRows(session, since, upperBound, url.searchParams.get("ordersCheckpoint") || "", workingSet);
      let cursor = upperBound;
      for (const row of rows) {
        const rowMs = Date.parse(String(row.updated_at || ""));
        const cursorMs = Date.parse(cursor);
        if (Number.isFinite(rowMs) && (!Number.isFinite(cursorMs) || rowMs >= cursorMs))
          cursor = String(row.updated_at);
      }
      return json({ rows, cursor, ordersCheckpoint: (rows as any).ordersCheckpoint, ordersScope: workingSet ? "working-v1" : "all" });
    }

    if ((path === "order-history" || path === "customer-order-stats") && req.method === "GET") {
      if (!roleCanRead(session.role, "cc6_orders")) return json({ error: "Forbidden" }, 403);
      // Never accept a branch override for a branch-bound account.
      const branch = session.role === "Branch Manager" ? String(session.branch || "") : (url.searchParams.get("branch") || "");
      if ((session.role === "Branch Manager" && !branch) || (branch && !BRANCHES.has(branch))) return json({ error: "Invalid branch" }, 400);
      const phone = url.searchParams.get("phone") || "";
      if (phone.length > 64 || (path === "customer-order-stats" && !phone)) return json({ error: "Invalid customer phone" }, 400);
      let args: any = { p_phone: phone, p_branch: branch };
      let rpcName = "cc_customer_order_stats_v1";
      if (path === "order-history") {
        const kind = url.searchParams.get("kind") || "", query = (url.searchParams.get("query") || "").trim(), date = url.searchParams.get("date") || "";
        let cursor: any = null;
        try { cursor = JSON.parse(url.searchParams.get("cursor") || "null"); } catch { return json({ error: "Invalid history cursor" }, 400); }
        if (!["", "delivered", "cancelled", "failed", "closed"].includes(kind) || query.length > 100 || (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))))) return json({ error: "Invalid history filter" }, 400);
        if (cursor && (typeof cursor !== "object" || JSON.stringify(cursor.scope) !== JSON.stringify([branch,kind,phone,query,date]) || typeof cursor.id !== "string" || !cursor.id || !Number.isFinite(Date.parse(cursor.at)) || !Number.isFinite(Date.parse(cursor.asOf)))) return json({ error: "Invalid history cursor" }, 400);
        args = { ...args, p_kind: kind, p_query: query, p_date: date, p_cursor: cursor, p_limit: 50 };
        rpcName = "cc_order_history_page_v1";
      }
      const response = await rest("rpc/" + rpcName, { method: "POST", body: JSON.stringify(args) });
      if (!response.ok) return json({ error: "History temporarily unavailable", code: "TEMPORARILY_UNAVAILABLE" }, 503);
      const result = await response.json();
      if (!result || typeof result !== "object" || (path === "order-history" && !Array.isArray(result.rows)) || (path === "customer-order-stats" && !Number.isFinite(result.count))) return json({ error: "History temporarily unavailable", code: "TEMPORARILY_UNAVAILABLE" }, 503);
      return json(result);
    }

    if (path === "state" && req.method === "PUT") {
      const body = await req.json().catch(() => ({}));
      const key = String(body.key || "");
      if (key === "cc6_orders")
        return json(
          { error: "Order changes must use the order API" },
          409,
        );
      if (!roleCanWrite(session.role, key))
        return json({ error: "Forbidden for this role" }, 403);
      if (session.role === "Branch Manager") {
        const msg = await validateBranchManagerWrite(session, key, body.value);
        if (msg) return json({ error: msg }, 403);
      }
      const expected = body.expectedUpdatedAt
        ? String(body.expectedUpdatedAt)
        : null;
      const now = new Date().toISOString();
      let target = `cc_live_state?key=eq.${encodeURIComponent(key)}`;
      if (expected) target += `&updated_at=eq.${encodeURIComponent(expected)}`;
      const patch = await rest(target, {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          value: body.value,
          updated_at: now,
          updated_by_user_id: session.user.id,
          updated_by_label:
            session.user.full_name || session.user.username || session.role,
          updated_by_role: session.role,
        }),
      });
      if (!patch.ok) return json({ error: await patch.text() }, 500);
      const rows = await patch.json();
      if (Array.isArray(rows) && rows.length)
        return json({ ok: true, updatedAt: rows[0].updated_at });
      const currentRes = await rest(
        `cc_live_state?select=key,value,updated_at&key=eq.${encodeURIComponent(key)}`,
      );
      const currentRows = await currentRes.json();
      return json(
        { error: "Conflict", current: currentRows?.[0] || null },
        409,
      );
    }

    if (path === "next-counter" && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const name = String(body.name || "");
      if (!["order_no", "complaint_no"].includes(name))
        return json({ error: "Invalid counter" }, 400);
      if (!["Admin", "Call Center Agent"].includes(session.role))
        return json({ error: "Forbidden" }, 403);
      const r = await rest("rpc/cc_next_counter", {
        method: "POST",
        body: JSON.stringify({ counter_name: name }),
      });
      if (!r.ok) return json({ error: await r.text() }, 500);
      return json({ value: Number(await r.json()) });
    }

    return json({ error: "Not found" }, 404);
  } catch (err) { if (err instanceof AuthenticationUnavailable) return json({ error: err.message, code: "TEMPORARILY_UNAVAILABLE" }, 503);
    console.error(err);
    return json(
      { error: err instanceof Error ? err.message : String(err) },
      500,
    );
  }
});
