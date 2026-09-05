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
const OLD_API = `${SUPABASE_URL}/functions/v1/city-center-live-api`;
const DEFAULT_BRANCHES = [
  "Harithiya",
  "Saydia",
  "Naseem",
  "Baghdad Mall",
  "Babylon Mall",
  "Jadriya Mall",
];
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
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (d: unknown, s = 200) =>
  new Response(JSON.stringify(d), { status: s, headers: cors });
function bytesToHex(b: Uint8Array) {
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function bytesToB64(b: Uint8Array) {
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
}
function b64ToBytes(s: string) {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
async function sha256Hex(s: string) {
  return bytesToHex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  );
}
async function pbkdf2(password: string, saltB64: string, iterations: number) {
  const k = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"],
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: b64ToBytes(saltB64),
        iterations,
      },
      k,
      256,
    ),
  );
}
function constantTimeEq(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
async function passwordRecord(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    salt_b64 = bytesToB64(salt),
    iterations = 210000,
    hash_b64 = bytesToB64(await pbkdf2(password, salt_b64, iterations));
  return { salt_b64, hash_b64, iterations };
}
async function rest(path: string, init: RequestInit = {}) {
  const h = new Headers(init.headers || {});
  h.set("apikey", SERVICE_KEY);
  if (!SERVICE_KEY.startsWith("sb_secret_"))
    h.set("Authorization", `Bearer ${SERVICE_KEY}`);
  if (!h.has("Content-Type")) h.set("Content-Type", "application/json");
  return authAwareFetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: h });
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
  const ip = clientIp(req),
    ipHash = await sha256Hex(`ip:${ip}`),
    userHash = await sha256Hex(`user:${username.toLowerCase()}`),
    pairHash = await sha256Hex(`pair:${username.toLowerCase()}|${ip}`);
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
async function userByUsername(username: string) {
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
async function userById(id: string, withHash = false) {
  const fields = withHash
    ? "id,username,full_name,role,branch,salt_b64,hash_b64,iterations,active,created_at,updated_at,last_login_at"
    : "id,username,full_name,role,branch,active,created_at,updated_at,last_login_at";
  const r = await rest(
    `cc_users?select=${fields}&id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  if (!r.ok) return null;
  const rows = await r.json();
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}
async function stateRow(key: string) {
  if (key === "cc6_orders") {
    const projection = await rest("rpc/cc_order_projection_state_v1", {
      method: "POST",
      body: "{}",
    });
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
async function setState(key: string, value: unknown, actor?: any) {
  if (key === "cc6_orders")
    throw new Error("Order changes must use the order API");
  const now = new Date().toISOString(),
    cur = await stateRow(key);
  const metadata = actor?.user
    ? {
        updated_by_user_id: actor.user.id,
        updated_by_label:
          actor.user.full_name || actor.user.username || actor.role,
        updated_by_role: actor.role,
      }
    : {};
  const r = cur
    ? await rest(`cc_live_state?key=eq.${encodeURIComponent(key)}`, {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ value, updated_at: now, ...metadata }),
      })
    : await rest("cc_live_state", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ key, value, updated_at: now, ...metadata }),
      });
  if (!r.ok) throw new Error(await r.text());
  return now;
}
async function branches() {
  const r = await stateRow("cc6_branches"),
    v = r?.value;
  if (!Array.isArray(v)) return [...DEFAULT_BRANCHES];
  const a = v.map((x: any) => String(x || "").trim()).filter(Boolean);
  return a.length ? [...new Set(a)] : [...DEFAULT_BRANCHES];
}
function cleanBranch(v: unknown) {
  return String(v || "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 80);
}
function validBranch(v: string) {
  return v.length >= 2 && v.length <= 80 && !/[\r\n\t]/.test(v);
}
async function session(req: Request) {
  const a = req.headers.get("Authorization") || "",
    token = a.startsWith("Bearer ") ? a.slice(7).trim() : "";
  if (!token) return null;
  const hash = await sha256Hex(token),
    r = await rest(
      `cc_sessions?select=token_hash,user_id,expires_at&token_hash=eq.${hash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`,
    );
  if (!r.ok) return null;
  const rows = await r.json();
  if (!Array.isArray(rows) || !rows.length || !rows[0].user_id) return null;
  const u = await userById(rows[0].user_id);
  if (!u || !u.active || !ROLES.has(u.role)) return null;
  return { tokenHash: hash, user: u, role: u.role, branch: u.branch || null };
}
async function proxy(req: Request, path: string) {
  const h = new Headers();
  for (const k of [
    "authorization",
    "content-type",
    "x-client-info",
    "apikey",
  ]) {
    const v = req.headers.get(k);
    if (v) h.set(k, v);
  }
  const body = ["GET", "HEAD"].includes(req.method)
    ? undefined
    : await req.clone().arrayBuffer();
  const r = await fetch(`${OLD_API}/${path}${new URL(req.url).search}`, {
    method: req.method,
    headers: h,
    body,
  });
  const headers = new Headers(cors);
  const ct = r.headers.get("content-type");
  if (ct) headers.set("Content-Type", ct);
  return new Response(await r.arrayBuffer(), { status: r.status, headers });
}
function stable(x: unknown) {
  return JSON.stringify(x);
}
function sameExcept(a: any, b: any, allowed: Set<string>) {
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  for (const k of keys)
    if (!allowed.has(k) && stable(a?.[k]) !== stable(b?.[k])) return false;
  return true;
}
async function validateBranchWrite(sess: any, key: string, next: any) {
  const branch = sess.branch;
  if (!branch || !(await branches()).includes(branch))
    return "Branch Manager has no valid assigned branch";
  const cur = (await stateRow(key))?.value;
  if (
    key === "cc6_branch_load" ||
    key === "cc6_avail" ||
    key === "cc6_modifier_avail"
  ) {
    const a = cur && typeof cur === "object" ? cur : {},
      b = next && typeof next === "object" ? next : {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
      if (k !== branch && stable(a[k]) !== stable(b[k]))
        return `Cannot change another branch (${k})`;
    return null;
  }
  if (key === "cc6_orders") {
    if (
      !Array.isArray(cur) ||
      !Array.isArray(next) ||
      cur.length !== next.length
    )
      return "Branch Managers cannot add or delete orders";
    const map = new Map(next.map((o: any) => [String(o.id), o])),
      allowed = new Set([
        "status",
        "statusHistory",
        "acceptedAt",
        "dispatchedAt",
        "deliveredAt",
        "failedAt",
        "failedReason",
        "failedDetails",
        "deliveryIssue",
        "revisionAck",
        "revisionAckAt",
      ]);
    for (const old of cur) {
      const n: any = map.get(String(old.id));
      if (!n) return "Branch Managers cannot delete orders";
      if (old.branch !== branch) {
        if (stable(old) !== stable(n))
          return "Cannot change an order assigned to another branch";
      } else {
        if (n.branch !== branch)
          return "Cannot move an order to another branch";
        if (!sameExcept(old, n, allowed))
          return "Branch Managers may only update operational order status";
      }
    }
  }
  return null;
}
async function branchManagerState(req: Request, sess: any) {
  const body = await req.json().catch(() => ({})),
    key = String(body.key || "");
  if (key === "cc6_orders")
    return json({ error: "Order changes must use the order API" }, 409);
  if (
    ![
      "cc6_avail",
      "cc6_modifier_avail",
      "cc6_branch_load",
      "cc6_audit",
    ].includes(key)
  )
    return json({ error: "Forbidden for this role" }, 403);
  const msg = await validateBranchWrite(sess, key, body.value);
  if (msg) return json({ error: msg }, 403);
  const expected = body.expectedUpdatedAt
      ? String(body.expectedUpdatedAt)
      : null,
    now = new Date().toISOString();
  let target = `cc_live_state?key=eq.${encodeURIComponent(key)}`;
  if (expected) target += `&updated_at=eq.${encodeURIComponent(expected)}`;
  const r = await rest(target, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      value: body.value,
      updated_at: now,
      updated_by_user_id: sess.user.id,
      updated_by_label: sess.user.full_name || sess.user.username || sess.role,
      updated_by_role: sess.role,
    }),
  });
  if (!r.ok) return json({ error: await r.text() }, 500);
  const rows = await r.json();
  if (Array.isArray(rows) && rows.length)
    return json({ ok: true, updatedAt: rows[0].updated_at });
  const current = await stateRow(key);
  return json({ error: "Conflict", current }, 409);
}
function defaultWeek() {
  return Object.fromEntries(
    [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ].map((d) => [d, { enabled: true, open: "00:00", close: "23:59" }]),
  );
}
function renameKey(obj: any, oldName: string, newName: string) {
  const out =
    obj && typeof obj === "object" && !Array.isArray(obj) ? { ...obj } : {};
  if (Object.prototype.hasOwnProperty.call(out, oldName)) {
    out[newName] = out[oldName];
    delete out[oldName];
  }
  return out;
}
async function audit(sess: any, action: string, detail: string) {
  const row = await stateRow("cc6_audit"),
    a = Array.isArray(row?.value) ? [...row.value] : [];
  a.unshift({
    time: new Date().toISOString(),
    user: `${sess.user.full_name || sess.user.username} (Admin)`,
    action,
    detail,
    orderNo: "",
  });
  await setState("cc6_audit", a.slice(0, 500));
}
async function activeAdminCount() {
  const r = await rest("cc_users?select=id&role=eq.Admin&active=eq.true");
  if (!r.ok) throw new Error(await r.text());
  const rows = await r.json();
  return Array.isArray(rows) ? rows.length : 0;
}
async function customUserWrite(req: Request, sess: any, body: any) {
  if (sess.role !== "Admin")
    return json({ error: "Admin permission required" }, 403);
  if (req.method === "POST") {
    const username = String(body.username || "").trim(),
      fullName = String(body.fullName || "")
        .trim()
        .slice(0, 100),
      role = String(body.role || ""),
      branch = role === "Branch Manager" ? String(body.branch || "") : null,
      password = String(body.password || "");
    if (!/^[A-Za-z0-9.-]{3,40}$/.test(username))
      return json({ error: "Invalid username" }, 400);
    if (fullName.length < 2)
      return json({ error: "Full name is required" }, 400);
    if (!ROLES.has(role)) return json({ error: "Invalid role" }, 400);
    if (role === "Branch Manager" && !(await branches()).includes(branch || ""))
      return json({ error: "Branch Manager requires a valid branch" }, 400);
    if (password.length < 8)
      return json({ error: "Password must be at least 8 characters" }, 400);
    if (await userByUsername(username))
      return json({ error: "Username already exists" }, 409);
    const pwd = await passwordRecord(password),
      r = await rest("cc_users", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          username,
          full_name: fullName,
          role,
          branch,
          ...pwd,
          active: true,
          created_by: sess.user.id,
          updated_at: new Date().toISOString(),
        }),
      });
    if (!r.ok) return json({ error: await r.text() }, 500);
    const rows = await r.json();
    return json({ user: publicUser(rows[0]) }, 201);
  }
  if (req.method === "PUT") {
    const id = String(body.id || ""),
      existing = await userById(id);
    if (!existing) return json({ error: "User not found" }, 404);
    const patch: any = { updated_at: new Date().toISOString() };
    if (body.fullName !== undefined) {
      const x = String(body.fullName || "")
        .trim()
        .slice(0, 100);
      if (x.length < 2) return json({ error: "Full name is required" }, 400);
      patch.full_name = x;
    }
    if (body.username !== undefined) {
      const x = String(body.username || "").trim();
      if (!/^[A-Za-z0-9.-]{3,40}$/.test(x))
        return json({ error: "Invalid username" }, 400);
      const other = await userByUsername(x);
      if (other && other.id !== id)
        return json({ error: "Username already exists" }, 409);
      patch.username = x;
    }
    const nextRole =
        body.role !== undefined ? String(body.role) : existing.role,
      nextBranch =
        nextRole === "Branch Manager"
          ? String(body.branch ?? existing.branch ?? "")
          : null;
    if (!ROLES.has(nextRole)) return json({ error: "Invalid role" }, 400);
    if (
      nextRole === "Branch Manager" &&
      !(await branches()).includes(nextBranch)
    )
      return json({ error: "Branch Manager requires a valid branch" }, 400);
    if (existing.id === sess.user.id && nextRole !== "Admin")
      return json({ error: "You cannot remove your own Admin role" }, 400);
    patch.role = nextRole;
    patch.branch = nextBranch;
    if (body.active !== undefined) {
      const active = !!body.active;
      if (existing.id === sess.user.id && !active)
        return json({ error: "You cannot disable your own account" }, 400);
      if (
        existing.role === "Admin" &&
        !active &&
        (await activeAdminCount()) <= 1
      )
        return json({ error: "At least one active Admin is required" }, 400);
      patch.active = active;
    }
    if (body.password) {
      const password = String(body.password);
      if (password.length < 8)
        return json({ error: "Password must be at least 8 characters" }, 400);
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
    )
      await rest(`cc_sessions?user_id=eq.${encodeURIComponent(id)}`, {
        method: "DELETE",
      }).catch(() => {});
    const rows = await r.json();
    return json({ user: publicUser(rows[0]) });
  }
  return json({ error: "Method not allowed" }, 405);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers: cors });
  const url = new URL(req.url),
    path = url.pathname.split("/").filter(Boolean).pop() || "";
  try {
    if (path === "health" && req.method === "GET")
      return json({
        ok: true,
        service: "city-center-live-api-v3",
        version: 5,
        time: new Date().toISOString(),
      });
    if (path === "login" && req.method === "POST") {
      const body = await req.json().catch(() => ({})),
        username = String(body.username || "").trim(),
        password = String(body.password || "");
      if (!/^[A-Za-z0-9.-]{3,40}$/.test(username) || !password)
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
      const u = await userByUsername(username);
      if (!u || !u.active) {
        await new Promise((r) => setTimeout(r, 400));
        return json({ error: "Invalid username or password" }, 401);
      }
      const derived = await pbkdf2(
        password,
        u.salt_b64,
        Number(u.iterations || 210000),
      );
      if (!constantTimeEq(derived, b64ToBytes(u.hash_b64))) {
        await new Promise((r) => setTimeout(r, 450));
        return json({ error: "Invalid username or password" }, 401);
      }
      if (
        !ROLES.has(u.role) ||
        (u.role === "Branch Manager" && !(await branches()).includes(u.branch))
      )
        return json({ error: "User account is not configured correctly" }, 403);
      const token = bytesToB64(crypto.getRandomValues(new Uint8Array(32)))
          .replaceAll("+", "-")
          .replaceAll("/", "_")
          .replaceAll("=", ""),
        tokenHash = await sha256Hex(token),
        now = new Date(),
        expires = new Date(now.getTime() + 12 * 60 * 60 * 1000),
        ins = await rest("cc_sessions", {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            token_hash: tokenHash,
            user_id: u.id,
            username: u.username,
            display_name: u.full_name || "",
            role: u.role,
            branch: u.branch || null,
            created_at: now.toISOString(),
            last_seen_at: now.toISOString(),
            expires_at: expires.toISOString(),
          }),
        });
      if (!ins.ok) return json({ error: "Could not create session" }, 500);
      await rest(`cc_users?id=eq.${encodeURIComponent(u.id)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ last_login_at: now.toISOString() }),
      }).catch(() => {});
      return json({
        token,
        user: publicUser(u),
        role: u.role,
        branch: u.branch || null,
        expiresAt: expires.toISOString(),
      });
    }
    const sess = await session(req);
    if (!sess) return json({ error: "Unauthorized" }, 401);
    if (path === "branches") {
      if (req.method === "GET") return json({ branches: await branches() });
      if (sess.role !== "Admin")
        return json({ error: "Admin permission required" }, 403);
      const body = await req.json().catch(() => ({}));
      if (req.method === "POST") {
        const name = cleanBranch(body.name);
        if (!validBranch(name))
          return json({ error: "Branch name must be 2–80 characters" }, 400);
        const list = await branches();
        if (list.some((b) => b.toLowerCase() === name.toLowerCase()))
          return json({ error: "Branch already exists" }, 409);
        list.push(name);
        const load = renameKey(
            (await stateRow("cc6_branch_load"))?.value,
            "__none__",
            "__none__",
          ),
          hours = renameKey(
            (await stateRow("cc6_hours"))?.value,
            "__none__",
            "__none__",
          ),
          av = renameKey(
            (await stateRow("cc6_avail"))?.value,
            "__none__",
            "__none__",
          ),
          modifierAvailability = renameKey(
            (await stateRow("cc6_modifier_avail"))?.value,
            "__none__",
            "__none__",
          );
        load[name] = {
          manualBusy: false,
          autoBusy: true,
          maxActive: 8,
          delayMinutes: 0,
        };
        hours[name] = defaultWeek();
        av[name] = av[name] || {};
        modifierAvailability[name] = modifierAvailability[name] || {};
        await setState("cc6_branches", list);
        await setState("cc6_branch_load", load);
        await setState("cc6_hours", hours);
        await setState("cc6_avail", av);
        await setState("cc6_modifier_avail", modifierAvailability);
        await audit(sess, "Branch added", name);
        return json({ ok: true, branch: name, branches: list }, 201);
      }
      if (req.method === "PUT") {
        const oldName = cleanBranch(body.oldName),
          newName = cleanBranch(body.newName),
          list = await branches(),
          i = list.indexOf(oldName);
        if (i < 0) return json({ error: "Branch not found" }, 404);
        if (!validBranch(newName))
          return json({ error: "Branch name must be 2–80 characters" }, 400);
        if (oldName === newName)
          return json({ ok: true, branch: newName, branches: list });
        if (list.some((b) => b.toLowerCase() === newName.toLowerCase()))
          return json({ error: "Another branch already uses that name" }, 409);
        list[i] = newName;
        for (const k of [
          "cc6_branch_load",
          "cc6_hours",
          "cc6_avail",
          "cc6_modifier_avail",
        ])
          await setState(
            k,
            renameKey((await stateRow(k))?.value, oldName, newName),
          );
        const rr = await stateRow("cc6_area_routes"),
          routes = (Array.isArray(rr?.value) ? rr.value : []).map((r: any) => ({
            ...r,
            branch: r.branch === oldName ? newName : r.branch,
            backups: Array.isArray(r.backups)
              ? r.backups.map((b: any) =>
                  typeof b === "string"
                    ? b === oldName
                      ? newName
                      : b
                    : {
                        ...b,
                        branch: b.branch === oldName ? newName : b.branch,
                      },
                )
              : r.backups,
          }));
        await setState("cc6_area_routes", routes);
        const renamedOrders = await rest("rpc/cc_rename_order_branch_v1", {
          method: "POST",
          body: JSON.stringify({
            p_old_branch: oldName,
            p_new_branch: newName,
            p_actor: sess.user.full_name || sess.user.username || sess.role,
            p_actor_user_id: sess.user.id,
            p_actor_role: sess.role,
          }),
        });
        if (!renamedOrders.ok) throw new Error(await renamedOrders.text());
        await setState("cc6_branches", list);
        await rest(
          `cc_users?role=eq.Branch%20Manager&branch=eq.${encodeURIComponent(oldName)}`,
          {
            method: "PATCH",
            headers: { Prefer: "return=minimal" },
            body: JSON.stringify({
              branch: newName,
              updated_at: new Date().toISOString(),
            }),
          },
        );
        await rest(`cc_sessions?branch=eq.${encodeURIComponent(oldName)}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ branch: newName }),
        });
        await audit(sess, "Branch renamed", `${oldName} → ${newName}`);
        return json({ ok: true, branch: newName, oldName, branches: list });
      }
      if (req.method === "DELETE") {
        const name = cleanBranch(body.name),
          list = await branches();
        if (!list.includes(name))
          return json({ error: "Branch not found" }, 404);
        if (list.length <= 1)
          return json({ error: "At least one branch must remain" }, 400);
        const ur = await rest(
            `cc_users?select=id,username&role=eq.Branch%20Manager&branch=eq.${encodeURIComponent(name)}&limit=1`,
          ),
          users = ur.ok ? await ur.json() : [];
        if (Array.isArray(users) && users.length)
          return json(
            {
              error: `Reassign or delete the Branch Manager account ${users[0].username} before deleting this branch`,
            },
            409,
          );
        const rr = await stateRow("cc6_area_routes"),
          routes = Array.isArray(rr?.value) ? rr.value : [],
          primary = routes.find((r: any) => r.branch === name);
        if (primary)
          return json(
            {
              error: `Reassign delivery area ${primary.area || primary.name || ""} before deleting this branch`,
            },
            409,
          );
        const or = await stateRow("cc6_orders"),
          orders = Array.isArray(or?.value) ? or.value : [],
          active = orders.find(
            (o: any) =>
              o.branch === name &&
              ["waiting", "accepted", "dispatched"].includes(
                String(o.status || ""),
              ),
          );
        if (active)
          return json(
            {
              error: `Order #${active.orderNo || active.id} is still active at this branch`,
            },
            409,
          );
        for (const k of [
          "cc6_branch_load",
          "cc6_hours",
          "cc6_avail",
          "cc6_modifier_avail",
        ]) {
          const obj = renameKey(
            (await stateRow(k))?.value,
            "__none__",
            "__none__",
          );
          delete obj[name];
          await setState(k, obj);
        }
        await setState(
          "cc6_area_routes",
          routes.map((r: any) => ({
            ...r,
            backups: Array.isArray(r.backups)
              ? r.backups.filter(
                  (b: any) => (typeof b === "string" ? b : b.branch) !== name,
                )
              : r.backups,
          })),
        );
        const left = list.filter((b) => b !== name);
        await setState("cc6_branches", left);
        await audit(sess, "Branch deleted", name);
        return json({ ok: true, deleted: name, branches: left });
      }
      return json({ error: "Method not allowed" }, 405);
    }
    if (path === "users" && (req.method === "POST" || req.method === "PUT")) {
      const body = await req
        .clone()
        .json()
        .catch(() => ({}));
      const targetRole = String(body.role || ""),
        targetBranch = String(body.branch || "");
      if (
        targetRole === "Branch Manager" &&
        !DEFAULT_BRANCHES.includes(targetBranch)
      )
        return customUserWrite(req, sess, body);
      if (req.method === "PUT" && body.id) {
        const existing = await userById(String(body.id));
        if (
          existing?.role === "Branch Manager" &&
          !DEFAULT_BRANCHES.includes(existing.branch || "")
        )
          return customUserWrite(req, sess, body);
      }
    }
    if (
      path === "state" &&
      req.method === "PUT" &&
      sess.role === "Branch Manager"
    )
      return branchManagerState(req, sess);
    if (path === "bootstrap" && req.method === "GET") {
      const r = await proxy(req, path),
        body = await r
          .clone()
          .json()
          .catch(() => null);
      if (!r.ok || !body) return r;
      const br = await stateRow("cc6_branches");
      body.state = body.state || {};
      body.versions = body.versions || {};
      body.state.cc6_branches = await branches();
      if (br?.updated_at) body.versions.cc6_branches = br.updated_at;
      return json(body, r.status);
    }
    if (path === "changes" && req.method === "GET") {
      const r = await proxy(req, path),
        body = await r
          .clone()
          .json()
          .catch(() => null);
      if (!r.ok || !body) return r;
      const since = url.searchParams.get("since") || new Date(0).toISOString(),
        br = await stateRow("cc6_branches");
      if (br?.updated_at && br.updated_at > since) {
        body.rows = Array.isArray(body.rows) ? body.rows : [];
        body.rows.push({
          key: "cc6_branches",
          value: await branches(),
          updated_at: br.updated_at,
        });
        if (!body.cursor || br.updated_at > body.cursor)
          body.cursor = br.updated_at;
      }
      return json(body, r.status);
    }
    return proxy(req, path);
  } catch (e) { if (e instanceof AuthenticationUnavailable) return json({ error: e.message, code: "TEMPORARILY_UNAVAILABLE" }, 503);
    console.error(e);
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});

