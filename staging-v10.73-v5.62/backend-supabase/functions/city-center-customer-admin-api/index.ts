import { authAwareFetch, AuthenticationUnavailable } from "../_shared/auth-fetch.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); }
  catch { return {}; }
})();
const SERVICE_KEY = SECRET_KEYS.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CHANNEL = "customer_web";
const CUSTOMER_WEB_OWNER_ID = Deno.env.get("CUSTOMER_WEB_OWNER_ID");
const CARD_BUCKET = "customer-web-cards";
const CARD_SECTIONS = new Set(["service", "exclusive", "category", "loyalty", "bestseller", "deal", "banner"]);
const CARD_TARGETS = new Set(["none", "view", "service", "category", "item", "promotion"]);
const THEME_ASSET_KEYS = new Set([
  "logo", "splashLogo", "homeLogo", "welcomeArtwork",
  "menu", "search", "back", "home", "receipt", "bell", "drink", "cart",
  "delivery", "pickup", "pin", "chevron", "tag", "heart", "heartFilled",
  "orders", "offers", "addresses", "language", "logout",
  "close", "add", "minus", "delete", "check", "arrow", "dropdown",
  "emptySearch", "emptyCart", "emptyOrders", "emptyOffers",
  "productPlaceholder",
  "sectionExclusive", "sectionMenu", "sectionBestseller", "sectionDeal",
]);
const THEME_COLOR_KEYS = new Set([
  "primary", "accent", "background", "surface", "text", "muted", "border",
  "success", "warning", "danger", "navigation", "navigationText",
]);
const THEME_FONT_KEYS = new Set(["system", "tajawal", "cairo", "noto", "arial"]);
const CARD_MIME_TYPES = new Map([
  ["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"], ["image/avif", "avif"],
]);
const MAX_CARD_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_ORIGIN = /^https:\/\/(?:[a-z0-9]+--)?city-center-(?:call-center|customer-web)-staging\.netlify\.app$/i;

function cors(req: Request) {
  const origin = req.headers.get("origin") || "";
  const allowed = ALLOWED_ORIGIN.test(origin) ? origin : "https://city-center-call-center-staging.netlify.app";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, content-type, x-client-info, apikey",
    "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  };
}
const json = (req: Request, data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: cors(req) });

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}

async function rest(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers || {});
  headers.set("apikey", SERVICE_KEY);
  if (!SERVICE_KEY.startsWith("sb_secret_")) headers.set("Authorization", `Bearer ${SERVICE_KEY}`);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return authAwareFetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers });
}

async function readRows(path: string) {
  const response = await rest(path);
  if (!response.ok) throw new Error(`Database read failed (${response.status})`);
  const body = await response.json();
  return Array.isArray(body) ? body : [];
}

async function readModifierCatalog(path: string) {
  const rows = [];
  const pageSize = 500;
  for (let offset = 0;;) {
    const page = await readRows(`${path}&limit=${pageSize}&offset=${offset}`);
    rows.push(...page);
    if (page.length < pageSize) return rows;
    offset += page.length;
  }
}

async function sessionFromRequest(req: Request) {
  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const sessions = await readRows(
    `cc_sessions?select=token_hash,user_id,expires_at&token_hash=eq.${tokenHash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`,
  );
  if (!sessions.length || !sessions[0].user_id) return null;
  const users = await readRows(
    `cc_users?select=id,username,full_name,role,active&id=eq.${encodeURIComponent(sessions[0].user_id)}&limit=1`,
  );
  const user = users[0];
  if (!user || !user.active || user.role !== "Admin") return null;
  return { tokenHash, user };
}

function text(value: unknown, max = 200) { return String(value ?? "").trim().slice(0, max); }
function hasArabicText(value: unknown) { return /[\u0600-\u06ff]/u.test(String(value ?? "")); }
function number(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
function bool(value: unknown, fallback = false) {
  return value === undefined || value === null ? fallback : Boolean(value);
}
function optionalUuid(value: unknown) {
  const result = text(value, 80);
  return result || null;
}

async function sharedOnlineModifier(kind: "groups" | "options", id: string | null) {
  if (!id) return false;
  const rows = await readRows(
    `cc_effective_channel_modifier_${kind}?select=uses_shared_rules&channel_code=eq.${CHANNEL}&id=eq.${encodeURIComponent(id)}&limit=1`,
  );
  return rows[0]?.uses_shared_rules === true;
}

async function writeRow(table: string, record: Record<string, unknown>, conflict: string) {
  const response = await rest(`${table}?on_conflict=${encodeURIComponent(conflict)}`, {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify(record),
  });
  if (!response.ok) throw new Error(await response.text());
  const rows = await response.json();
  return Array.isArray(rows) ? rows[0] : null;
}

async function patchRows(table: string, filter: string, record: Record<string, unknown>) {
  const response = await rest(`${table}?${filter}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(record),
  });
  if (!response.ok) throw new Error(await response.text());
  const rows = await response.json();
  return Array.isArray(rows) ? rows : [];
}

async function uploadCardImage(file: File, section: string, language: string) {
  const extension = CARD_MIME_TYPES.get(file.type);
  if (!extension) throw new Error("Use a JPG, PNG, WebP, or AVIF image");
  if (!file.size || file.size > MAX_CARD_FILE_BYTES) throw new Error("Card image must be smaller than 8 MB");
  const path = `home/${section}/${language}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
  const headers = new Headers({
    "apikey": SERVICE_KEY,
    "Content-Type": file.type,
    "Cache-Control": "31536000",
    "x-upsert": "false",
  });
  if (!SERVICE_KEY.startsWith("sb_secret_")) headers.set("Authorization", `Bearer ${SERVICE_KEY}`);
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/${CARD_BUCKET}/${path}`, {
    method: "POST",
    headers,
    body: await file.arrayBuffer(),
  });
  if (!response.ok) throw new Error(`Image upload failed (${response.status})`);
  return {
    path,
    url: `${SUPABASE_URL}/storage/v1/object/public/${CARD_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`,
  };
}

async function uploadThemeAsset(file: File, assetKey: string) {
  const extension = CARD_MIME_TYPES.get(file.type);
  if (!extension) throw new Error("Use a JPG, PNG, WebP, or AVIF image");
  if (!file.size || file.size > MAX_CARD_FILE_BYTES) throw new Error("Theme image must be smaller than 8 MB");
  const safeKey = text(assetKey, 80);
  if (!THEME_ASSET_KEYS.has(safeKey) && !/^[a-zA-Z0-9_.-]{1,80}$/.test(safeKey)) {
    throw new Error("Choose a valid image or icon slot");
  }
  const path = `theme/${safeKey.replace(/[^a-zA-Z0-9_.-]/g, "-")}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
  const headers = new Headers({
    "apikey": SERVICE_KEY,
    "Content-Type": file.type,
    "Cache-Control": "31536000",
    "x-upsert": "false",
  });
  if (!SERVICE_KEY.startsWith("sb_secret_")) headers.set("Authorization", `Bearer ${SERVICE_KEY}`);
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/${CARD_BUCKET}/${path}`, {
    method: "POST",
    headers,
    body: await file.arrayBuffer(),
  });
  if (!response.ok) throw new Error(`Theme image upload failed (${response.status})`);
  return {
    path,
    url: `${SUPABASE_URL}/storage/v1/object/public/${CARD_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`,
  };
}

function copyObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, string> = {};
  for (const [rawKey, rawValue] of Object.entries(value as Record<string, unknown>).slice(0, 240)) {
    const key = text(rawKey, 80);
    if (!/^[a-zA-Z0-9_.-]+$/.test(key)) continue;
    result[key] = String(rawValue ?? "").trim().slice(0, 500);
  }
  return result;
}

function colorObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, string> = {};
  for (const key of THEME_COLOR_KEYS) {
    const color = String((value as Record<string, unknown>)[key] ?? "").trim();
    if (/^#[0-9a-f]{6}$/i.test(color)) result[key] = color.toUpperCase();
  }
  return result;
}

function typographyObject(value: unknown) {
  const source = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const fontAr = THEME_FONT_KEYS.has(String(source.fontAr)) ? String(source.fontAr) : "system";
  const fontEn = THEME_FONT_KEYS.has(String(source.fontEn)) ? String(source.fontEn) : "system";
  return {
    fontAr,
    fontEn,
    scale: Math.max(75, Math.min(150, Math.round(number(source.scale, 100)))),
    headingWeight: Math.max(400, Math.min(950, Math.round(number(source.headingWeight, 900) / 50) * 50)),
    bodyWeight: Math.max(300, Math.min(900, Math.round(number(source.bodyWeight, 500) / 50) * 50)),
  };
}

function assetObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, { url: string; path: string | null }> = {};
  for (const key of THEME_ASSET_KEYS) {
    const raw = (value as Record<string, any>)[key];
    const url = text(typeof raw === "string" ? raw : raw?.url, 1000);
    if (!url || !/^https:\/\//i.test(url)) continue;
    result[key] = { url, path: text(raw?.path, 500) || null };
  }
  return result;
}

function siteConfigObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("A valid site configuration is required");
  const serialized = JSON.stringify(value);
  if (serialized.length > 2_000_000) throw new Error("Site configuration is too large");
  const parsed = JSON.parse(serialized);
  delete parsed._publishedBase;
  if (!Number.isFinite(Number(parsed.schemaVersion)) || !parsed.brand || !parsed.theme || !parsed.sections || !parsed.assets) {
    throw new Error("Site configuration is missing required design fields");
  }
  if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.items) || !Array.isArray(parsed.modifierGroups) || !Array.isArray(parsed.areas)) {
    throw new Error("Site configuration is missing required collections");
  }
  parsed.updatedAt = new Date().toISOString();
  parsed.version = Math.max(1, Math.round(number(parsed.version, 1)));
  return parsed as Record<string, unknown>;
}

async function readDesignRow() {
  return (await readRows(
    `cc_customer_web_theme?select=published_config,draft_config,published_at,draft_updated_at&channel_code=eq.${CHANNEL}&limit=1`,
  ))[0] || null;
}

async function updateDesignRow(row: Record<string, unknown> | null, changes: Record<string, unknown>) {
  const versions = ["published_at", "draft_updated_at"].map((column) => {
    const previous = row?.[column];
    return previous ? `&${column}=eq.${encodeURIComponent(String(previous))}` : `&${column}=is.null`;
  }).join("");
  const response = row
    ? await rest(`cc_customer_web_theme?channel_code=eq.${CHANNEL}${versions}`, {
        method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(changes),
      })
    : await rest("cc_customer_web_theme?on_conflict=channel_code", {
        method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
        body: JSON.stringify({ ...changes, channel_code: CHANNEL }),
      });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    if (body?.message === "Invalid or duplicate website promo code") throw new Error("تحقق من أكواد الخصم. يجب أن يكون كل كود صالحاً ومختلفاً.");
    if (body?.message === "Promo code is already managed by the main system") throw new Error("هذا الكود موجود في النظام الرئيسي. اختر كوداً مختلفاً.");
    throw new Error(`Design save failed (${response.status})`);
  }
  const rows = await response.json();
  return Array.isArray(rows) && rows.length === 1;
}

async function audit(session: any, action: string, type: string, id: unknown, before: unknown, after: unknown) {
  const response = await rest("cc_channel_admin_audit", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      channel_code: CHANNEL,
      actor_user_id: session.user.id,
      actor_label: session.user.full_name || session.user.username || "Admin",
      action: text(action, 120),
      resource_type: text(type, 80),
      resource_id: id == null ? null : text(id, 160),
      before_value: before ?? null,
      after_value: after ?? null,
    }),
  });
  if (!response.ok) console.error("Customer channel audit write failed", await response.text());
}

async function adminBootstrap() {
  const [settings, providers, categories, items, groups, options, channelBranches,
    coreBranches, hours, areas, backups, sharedDeliveryRoutes, availability, homeCards, theme, promotions, auditRows, coreCategories] = await Promise.all([
    readRows(`cc_sales_channels?select=*&code=eq.${CHANNEL}&limit=1`),
    readRows(`cc_channel_delivery_providers?select=*&channel_code=eq.${CHANNEL}&order=name_en.asc`),
    readRows(`cc_channel_menu_categories?select=*&channel_code=eq.${CHANNEL}&order=sort_order.asc,name_en.asc`),
    readRows(`cc_effective_channel_menu_items?select=*&channel_code=eq.${CHANNEL}&order=sort_order.asc,name_en.asc`),
    readModifierCatalog(`cc_effective_channel_modifier_groups?select=id,item_id,sort_order,name_en,name_ar,selection_type,required,min_select,max_select,is_active,uses_shared_rules&channel_code=eq.${CHANNEL}&order=sort_order.asc,name_en.asc,id.asc`),
    readModifierCatalog(`cc_effective_channel_modifier_options?select=id,group_id,sort_order,name_en,name_ar,price_delta,is_active,max_quantity&channel_code=eq.${CHANNEL}&order=sort_order.asc,name_en.asc,id.asc`),
    readRows(`cc_channel_branches?select=*&channel_code=eq.${CHANNEL}&order=sort_order.asc`),
    readRows("cc_branches_core?select=id,legacy_name,code,name_en,name_ar,active,accepting_orders&order=name_en.asc"),
    readRows(`cc_channel_branch_hours?select=*&channel_code=eq.${CHANNEL}&order=branch_id.asc,day_of_week.asc`),
    readRows(`cc_effective_channel_delivery_areas?select=*&channel_code=eq.${CHANNEL}&order=area.asc`),
    readRows(`cc_effective_channel_area_backups?select=*&channel_code=eq.${CHANNEL}&order=area_id.asc,rank.asc`),
    readRows("cc_area_routes_core?active=eq.true&select=id,area,primary_branch_id&order=area.asc"),
    readRows(`cc_channel_item_availability?select=*&channel_code=eq.${CHANNEL}`),
    readRows(`cc_customer_home_cards?select=*&channel_code=eq.${CHANNEL}&order=section_key.asc,sort_order.asc`),
    readRows(`cc_customer_web_theme?select=copy_ar,copy_en,typography,colors,assets,updated_at&channel_code=eq.${CHANNEL}&limit=1`),
    readRows("cc_customer_promotions?select=id,code,title_en,title_ar,active&order=sort_order.asc,title_en.asc"),
    readRows(`cc_channel_admin_audit?select=id,actor_label,action,resource_type,resource_id,created_at&channel_code=eq.${CHANNEL}&order=created_at.desc&limit=100`),
    readRows("cc_menu_categories_core?select=id,legacy_name&legacy_present=is.true"),
  ]);
  const branchById = new Map(coreBranches.map((branch: any) => [String(branch.id), branch]));
  const branches = channelBranches.map((row: any) => {
    const core = branchById.get(String(row.branch_id)) || {};
    return {
      ...core,
      ...row,
      id: row.branch_id,
      name_en: row.name_en || core.name_en || core.legacy_name || "",
      name_ar: row.name_ar || core.name_ar || "",
    };
  });
  return {
    channel: CHANNEL,
    unifiedMenuWrites: true,
    categoryManagement: true,
    settings: settings[0] || null,
    providers,
    categories,
    coreCategories,
    items,
    modifierGroups: groups,
    modifierOptions: options,
    branches,
    coreBranches,
    branchHours: hours,
    areas,
    backups,
    sharedDeliveryRoutes,
    availability,
    homeCards,
    theme: theme[0] || null,
    promotions,
    audit: auditRows,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (!["GET", "POST", "PUT"].includes(req.method)) return json(req, { error: "Method not allowed" }, 405);
  try {
    const session = await sessionFromRequest(req);
    if (!session) return json(req, { error: "Admin permission required" }, 403);
    const url = new URL(req.url);
    const parts = url.pathname.split("/").filter(Boolean);
    const slugIndex = parts.lastIndexOf("city-center-customer-admin-api");
    const action = slugIndex >= 0 ? (parts[slugIndex + 1] || "bootstrap") : (parts.at(-1) || "bootstrap");
    const owner = CUSTOMER_WEB_OWNER_ID && session.user.id === CUSTOMER_WEB_OWNER_ID;
    if (action === "bootstrap" && req.method === "GET") return json(req, await adminBootstrap());

    if (action === "branch-response-timeout" && ["GET", "POST"].includes(req.method)) {
      let args = {};
      if (req.method === "POST") {
        const body = await req.json().catch(() => null);
        if (typeof body?.enabled !== "boolean" || !Number.isInteger(body.waitMinutes)
            || body.waitMinutes < 1 || body.waitMinutes > 60
            || !Number.isInteger(body.revision) || body.revision < 1 || body.revision > 2147483647) {
          return json(req, { error: "Enter a wait time from 1 to 60 minutes." }, 400);
        }
        args = { p_enabled: body.enabled, p_wait_minutes: body.waitMinutes,
          p_expected_revision: body.revision, p_actor: session.user.id };
      }
      const response = await rest("rpc/cc_branch_response_timeout_settings_v1", {
        method: "POST", body: JSON.stringify(args),
      });
      const settings = await response.json();
      if (response.ok) return json(req, settings);
      if (settings?.code === "40001") return json(req, { error: "The settings changed. Reload and try again." }, 409);
      if (settings?.code === "42501") return json(req, { error: "Admin permission required" }, 403);
      console.error("Branch response timeout settings request failed", response.status, settings?.code);
      return json(req, { error: "Branch response timeout settings are unavailable." }, 503);
    }

    if (action === "delivery-boundary" && req.method === "GET") {
      const areaKey = text(url.searchParams.get("areaKey"), 150);
      if (!/^[A-Za-z0-9_-]+$/.test(areaKey)) return json(req, { error: "Area is required" }, 400);
      const [area] = await readRows(`cc_area_routes_core?select=id&active=eq.true&legacy_id=eq.${encodeURIComponent(areaKey)}&limit=1`);
      if (!area) return json(req, { error: "Delivery area was not found" }, 404);
      const [boundary] = await readRows(`cc_delivery_area_boundaries?select=vertices,updated_at,published_vertices,published_at&route_id=eq.${area.id}&limit=1`);
      return json(req, { vertices: boundary?.vertices || [], updatedAt: boundary?.updated_at || null,
        publishedVertices: boundary?.published_vertices || null, publishedAt: boundary?.published_at || null });
    }

    if (action === "item-pricing" && req.method === "GET") {
      const sku = text(url.searchParams.get("sku"), 80);
      if (!sku) return json(req, { error: "SKU is required." }, 400);
      const rows = await readRows(`cc_effective_channel_menu_items?select=*&channel_code=eq.${CHANNEL}&base_sku=eq.${encodeURIComponent(sku)}&limit=2`);
      if (rows.length > 1) return json(req, { error: "More than one online listing is linked to this item." }, 409);
      return json(req, { item: rows[0] || null });
    }

    if (action === "card-image") {
      const form = await req.formData();
      const file = form.get("file");
      const section = text(form.get("section"), 40);
      const language = text(form.get("language"), 2).toLowerCase();
      if (!(file instanceof File)) return json(req, { error: "Choose an image to upload" }, 400);
      if (!CARD_SECTIONS.has(section)) return json(req, { error: "Choose a valid homepage section" }, 400);
      if (!new Set(["ar", "en"]).has(language)) return json(req, { error: "Choose Arabic or English artwork" }, 400);
      const uploaded = await uploadCardImage(file, section, language);
      await audit(session, "upload", "home_card_image", uploaded.path, null, { language, image_url: uploaded.url });
      return json(req, { imageUrl: uploaded.url, imagePath: uploaded.path });
    }

    if (action === "theme-asset") {
      if (!owner) return json(req, { error: "إعدادات الموقع متاحة لصاحب الحساب فقط." }, 403);
      const form = await req.formData();
      const file = form.get("file");
      const assetKey = text(form.get("assetKey"), 80);
      if (!(file instanceof File)) return json(req, { error: "Choose an image to upload" }, 400);
      const uploaded = await uploadThemeAsset(file, assetKey);
      await audit(session, "upload", "theme_asset", assetKey, null, { image_url: uploaded.url });
      return json(req, { assetKey, imageUrl: uploaded.url, imagePath: uploaded.path });
    }

    const body = await req.json().catch(() => ({}));
    if (action === "delivery-boundary-route" && req.method === "POST") {
      const areaKey = text(body.areaKey, 150);
      const { latitude, longitude, published } = body;
      if (!/^[A-Za-z0-9_-]+$/.test(areaKey) || typeof published !== "boolean"
        || !Number.isFinite(latitude) || latitude < -85 || latitude > 85
        || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        return json(req, { error: "A delivery area and valid map pin are required" }, 400);
      }
      const areas = await readRows(
        `cc_effective_channel_delivery_areas?select=area&channel_code=eq.${CHANNEL}&active=eq.true&shared_area_key=eq.${areaKey}&limit=2`,
      );
      if (areas.length !== 1) return json(req, { status: "unavailable", reason: areas.length ? "ambiguous_area" : "area_not_listed" });
      const [area] = areas;
      if (published) {
        const response = await rest("rpc/cc_resolve_delivery_location_v1", {
          method: "POST", body: JSON.stringify({ p_channel: CHANNEL, p_latitude: latitude, p_longitude: longitude }),
        });
        if (!response.ok) throw new Error(`Delivery pin lookup failed (${response.status})`);
        const location = await response.json();
        if (location.status === "overlap") return json(req, { status: "overlap" });
        if (location.status !== "matched" || location.area?.routingKey !== area.area) return json(req, { status: "outside" });
      }
      // Checkout uses the same RPC for an immediate delivery after it resolves the address.
      const response = await rest("rpc/cc_route_customer_channel_order_secure", {
        method: "POST", body: JSON.stringify({ p_channel_code: CHANNEL, p_area: area.area }),
      });
      if (!response.ok) throw new Error(`Delivery routing preview failed (${response.status})`);
      const route = await response.json();
      const primaryAreaClosed = route.attempts?.find((attempt: { coverage: string }) => attempt.coverage === "primary")?.reason === "area closed by branch";
      if (!route.ok) {
        const reason = route.error === "CHANNEL_DISABLED" ? "channel_disabled"
          : route.error === "AREA_NOT_CONFIGURED" ? "area_not_listed" : "no_branch";
        return json(req, { status: "unavailable", reason, primaryAreaClosed });
      }
      return json(req, { status: "available", branch: route.branch, branchId: route.branchId,
        primaryBranch: route.primaryBranch, primaryBranchId: route.primaryBranchId,
        backup: route.rerouted, primaryAreaClosed, deliveryFee: route.deliveryFee, etaMinutes: route.eta });
    }
    if (action === "delivery-boundary-check" && req.method === "POST") {
      const areaKey = text(body.areaKey, 150);
      if (!/^[A-Za-z0-9_-]+$/.test(areaKey) || !body.updatedAt) {
        return json(req, { error: "A saved delivery boundary is required" }, 400);
      }
      const response = await rest("rpc/cc_check_delivery_boundary_v1", {
        method: "POST",
        body: JSON.stringify({ p_area_key: areaKey, p_expected_updated_at: text(body.updatedAt, 80) }),
      });
      const result = await response.json();
      return response.ok ? json(req, result) : json(req, { error: result?.message || "Could not check the boundary" }, 409);
    }
    if (action === "delivery-boundary-publication" && req.method === "POST") {
      const areaKey = text(body.areaKey, 150);
      if (!/^[A-Za-z0-9_-]+$/.test(areaKey) || typeof body.publish !== "boolean" || !body.updatedAt) {
        return json(req, { error: "A saved delivery boundary is required" }, 400);
      }
      const response = await rest("rpc/cc_publish_delivery_boundary_v1", {
        method: "POST",
        body: JSON.stringify({ p_area_key: areaKey, p_expected_updated_at: text(body.updatedAt, 80),
          p_expected_published_at: text(body.publishedAt, 80) || null, p_publish: body.publish, p_actor: session.user.id }),
      });
      const boundary = await response.json();
      if (!response.ok) {
        if (boundary?.code === "PZ001" && typeof boundary.details === "string") {
          return json(req, { error: boundary.message, conflicts: JSON.parse(boundary.details) }, 409);
        }
        return json(req, { error: boundary?.message || "Could not update boundary publication" }, 409);
      }
      await audit(session, body.publish ? "publish" : "unpublish", "delivery_boundary", areaKey, null,
        { published_at: boundary.publishedAt });
      return json(req, boundary);
    }

    if (action === "delivery-boundary" && req.method === "POST") {
      const areaKey = text(body.areaKey, 150);
      if (!/^[A-Za-z0-9_-]+$/.test(areaKey) || !Array.isArray(body.vertices)) {
        return json(req, { error: "A delivery area and boundary points are required" }, 400);
      }
      const response = await rest("rpc/cc_save_delivery_boundary_v1", {
        method: "POST",
        body: JSON.stringify({
          p_area_key: areaKey, p_vertices: body.vertices,
          p_expected_updated_at: text(body.updatedAt, 80) || null,
          p_actor: session.user.id,
        }),
      });
      const boundary = await response.json();
      if (!response.ok) return json(req, { error: boundary?.message || "Could not save boundary" }, 409);
      await audit(session, "save", "delivery_boundary", areaKey, null, { points: boundary.vertices.length });
      return json(req, boundary);
    }

    if (["site-config", "site-config-draft", "site-config-publish", "site-config-quick"].includes(action)) {
      if (!owner) {
        return json(req, { error: "إعدادات الموقع متاحة لصاحب الحساب فقط." }, 403);
      }
      const row = await readDesignRow();
      const published = row?.published_config ?? null;
      const { _publishedBase: base = published, ...storedDraft } = row?.draft_config ?? {};
      const draft = row?.draft_config ? storedDraft : published;
      const publishedAt = row?.published_at ? new Date(row.published_at).toISOString() : null;
      const draftUpdatedAt = row?.draft_updated_at ? new Date(row.draft_updated_at).toISOString() : null;
      if (action === "site-config" && req.method === "GET") return json(req, { config: published, publishedAt, draftUpdatedAt });
      if (action === "site-config-draft" && req.method === "GET") {
        return json(req, { config: draft, base, published, publishedAt, draftUpdatedAt });
      }
      const saveDraft = action === "site-config-draft" && req.method === "PUT";
      const publish = action === "site-config-publish" && req.method === "POST";
      const quick = action === "site-config-quick" && req.method === "POST";
      if (!saveDraft && !publish && !quick) return json(req, { error: "Method not allowed" }, 405);
      const conflict = () => json(req, { error: "تغيّرت الإعدادات أثناء الحفظ. راجع أحدث التغييرات وحاول مرة أخرى." }, 409);
      if (body.publishedAt !== publishedAt || body.draftUpdatedAt !== draftUpdatedAt) return conflict();
      const config = siteConfigObject(body.config);
      const now = new Date(Math.max(Date.now(), (Date.parse(publishedAt || "") || 0) + 1,
        (Date.parse(draftUpdatedAt || "") || 0) + 1)).toISOString();
      const changes: Record<string, unknown> = { updated_at: now };
      if (saveDraft) {
        changes.draft_config = { ...config, _publishedBase: base };
        changes.draft_updated_at = now;
      } else {
        changes.published_config = config;
        changes.published_at = now;
        if (publish) {
          changes.draft_config = null;
          changes.draft_updated_at = now;
        } else if (row?.draft_config && !Object.hasOwn(row.draft_config, "_publishedBase")) {
          changes.draft_config = { ...storedDraft, _publishedBase: base };
          changes.draft_updated_at = now;
        }
      }
      if (!await updateDesignRow(row, changes)) return conflict();
      await audit(session, saveDraft ? "save_draft" : quick ? "quick_publish" : "publish", "site_config",
        CHANNEL, saveDraft ? draft : published, config);
      return json(req, { config, publishedAt: changes.published_at ?? publishedAt, draftUpdatedAt: changes.draft_updated_at ?? draftUpdatedAt });
    }

    if (action === "theme") {
      if (!owner) return json(req, { error: "إعدادات الموقع متاحة لصاحب الحساب فقط." }, 403);
      const before = (await readRows(`cc_customer_web_theme?select=*&channel_code=eq.${CHANNEL}&limit=1`))[0] || null;
      const saved = await writeRow("cc_customer_web_theme", {
        channel_code: CHANNEL,
        copy_ar: copyObject(body.copyAr),
        copy_en: copyObject(body.copyEn),
        typography: typographyObject(body.typography),
        colors: colorObject(body.colors),
        assets: assetObject(body.assets),
        updated_at: new Date().toISOString(),
      }, "channel_code");
      await audit(session, "update", "theme", CHANNEL, before, saved);
      return json(req, { theme: saved });
    }

    if (action === "home-card") {
      const id = optionalUuid(body.id) || crypto.randomUUID();
      const before = (await readRows(`cc_customer_home_cards?select=*&channel_code=eq.${CHANNEL}&id=eq.${id}&limit=1`))[0] || null;
      const section = text(body.sectionKey || before?.section_key, 40);
      const targetType = text(body.targetType || before?.target_type || "none", 40);
      const targetValue = targetType === "none" ? null : text(body.targetValue, 200) || null;
      const imageUrlAr = text(body.imageUrlAr || before?.image_url_ar || before?.image_url, 1000);
      const imageUrlEn = text(body.imageUrlEn || before?.image_url_en || before?.image_url, 1000);
      const imageUrl = text(body.imageUrl || imageUrlAr || imageUrlEn || before?.image_url, 1000);
      const rawSlot = text(body.slotKey || before?.slot_key || `card-${id}`, 80).toLowerCase();
      const slotKey = rawSlot.replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
      const altTextEn = text(body.altTextEn || before?.alt_text_en, 240);
      const altTextAr = text(body.altTextAr || before?.alt_text_ar, 240);
      if (!CARD_SECTIONS.has(section)) return json(req, { error: "Choose a valid homepage section" }, 400);
      if (!CARD_TARGETS.has(targetType)) return json(req, { error: "Choose a valid tap action" }, 400);
      if (!imageUrlAr || !imageUrlEn) return json(req, { error: "Upload both Arabic and English artwork" }, 400);
      if (!altTextEn || !hasArabicText(altTextAr)) return json(req, { error: "Enter English accessibility text and a valid Arabic accessibility description" }, 400);
      if (targetType !== "none" && !targetValue) return json(req, { error: "Choose where this card should open" }, 400);
      if (!slotKey) return json(req, { error: "Card key is required" }, 400);
      const saved = await writeRow("cc_customer_home_cards", {
        channel_code: CHANNEL,
        id,
        slot_key: slotKey,
        section_key: section,
        image_url: imageUrl,
        image_path: text(body.imagePath || before?.image_path, 500) || null,
        image_url_ar: imageUrlAr,
        image_path_ar: text(body.imagePathAr || before?.image_path_ar || before?.image_path, 500) || null,
        image_url_en: imageUrlEn,
        image_path_en: text(body.imagePathEn || before?.image_path_en || before?.image_path, 500) || null,
        alt_text_en: altTextEn,
        alt_text_ar: altTextAr,
        target_type: targetType,
        target_value: targetValue,
        sort_order: Math.round(number(body.sortOrder, before?.sort_order || 0)),
        is_active: bool(body.active, true),
        updated_at: new Date().toISOString(),
      }, "channel_code,id");
      await audit(session, before ? "update" : "create", "home_card", id, before, saved);
      return json(req, { homeCard: saved });
    }

    if (action === "delivery-minimum") {
      const defaultMinOrder = Number(body.defaultMinOrder);
      if (body.defaultMinOrder == null || body.defaultMinOrder === "" || !Number.isFinite(defaultMinOrder) || defaultMinOrder < 0) {
        return json(req, { error: "A valid delivery minimum is required" }, 400);
      }
      const filter = `code=eq.${CHANNEL}`;
      const [before] = await readRows(`cc_sales_channels?select=*&${filter}&limit=1`);
      const expected = text(body.updatedAt, 80);
      const [saved] = await patchRows("cc_sales_channels",
        expected ? `${filter}&updated_at=eq.${encodeURIComponent(expected)}` : filter,
        { default_min_order: defaultMinOrder });
      if (!saved) return json(req, { error: "Online settings changed. Reload them before saving." }, 409);
      await audit(session,"update","delivery_minimum",CHANNEL,before,saved);
      return json(req,{ settings: saved });
    }

    if (action === "settings") {
      const before = (await readRows(`cc_sales_channels?select=*&code=eq.${CHANNEL}&limit=1`))[0] || null;
      const rows = await patchRows("cc_sales_channels", `code=eq.${CHANNEL}`, {
        name_en: text(body.nameEn || before?.name_en || "Customer Web", 120),
        name_ar: text(body.nameAr || before?.name_ar || "", 120) || null,
        active: bool(body.active, before?.active !== false),
        ...(body.defaultMinOrder === undefined ? {} : {
          default_min_order: Math.max(0, number(body.defaultMinOrder, before?.default_min_order || 0)),
        }),
        allow_scheduled_orders: bool(body.allowScheduledOrders, before?.allow_scheduled_orders !== false),
        inherit_physical_item_availability: bool(body.inheritPhysicalAvailability, before?.inherit_physical_item_availability !== false),
      });
      await audit(session, "update", "settings", CHANNEL, before, rows[0]);
      return json(req, { settings: rows[0] });
    }

    if (action === "provider") {
      const id = optionalUuid(body.id) || crypto.randomUUID();
      const before = (await readRows(`cc_channel_delivery_providers?select=*&channel_code=eq.${CHANNEL}&id=eq.${id}&limit=1`))[0] || null;
      const record = {
        channel_code: CHANNEL,
        id,
        code: text(body.code, 40).toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, ""),
        name_en: text(body.nameEn, 120),
        name_ar: text(body.nameAr, 120) || null,
        provider_type: ["in_house", "third_party", "pickup"].includes(body.providerType) ? body.providerType : "in_house",
        active: bool(body.active, true),
        eta_buffer_minutes: Math.max(0, Math.min(1440, Math.round(number(body.etaBufferMinutes, 0)))),
        contact_label: text(body.contactLabel, 160) || null,
      };
      if (!record.code || !record.name_en || !hasArabicText(record.name_ar)) return json(req, { error: "Provider code, English name, and a valid Arabic name are required" }, 400);
      const saved = await writeRow("cc_channel_delivery_providers", record, "channel_code,id");
      await audit(session, before ? "update" : "create", "provider", id, before, saved);
      return json(req, { provider: saved });
    }

    if (action === "category-create" && req.method === "POST") {
      const id = text(body.id, 80);
      const name = text(body.name, 160);
      const channels = body.channels;
      const nameAr = text(body.nameAr, 160) || name;
      const nameEn = text(body.nameEn, 160) || name;
      if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) || !name ||
          !["call", "website", "both"].includes(channels)) {
        return json(req, { error: "Enter a valid category name." }, 400);
      }
      if (channels !== "call" && !hasArabicText(nameAr)) {
        return json(req, { error: "Enter an Arabic category name for the website." }, 400);
      }
      const response = await rest("rpc/cc_admin_create_menu_category_v1", {
        method: "POST",
        body: JSON.stringify({ p_id: id, p_name: name, p_channels: channels, p_name_ar: nameAr, p_name_en: nameEn, p_actor: session.user.id }),
      });
      const saved = await response.json();
      if (!response.ok) {
        if (saved.code === "23505") return json(req, { error: saved.message }, 409);
        if (saved.code === "22023") return json(req, { error: saved.message }, 400);
        if (saved.code === "42501") return json(req, { error: "Admin permission required" }, 403);
        return json(req, { error: "Could not save the category. Please try again." }, 503);
      }
      if (saved.category && !saved.replayed) await audit(session, "create", "category", saved.category.id, null, saved.category);
      return json(req, saved);
    }

    if (action === "category-rename-call-center" && req.method === "POST") {
      const previous = text(body.previous, 160);
      const name = text(body.name, 160);
      if (!previous || !name) return json(req, { error: "Enter a valid category name." }, 400);
      const response = await rest("rpc/cc_admin_rename_call_category_v1", {
        method: "POST",
        body: JSON.stringify({ p_previous: previous, p_name: name, p_actor: session.user.id }),
      });
      const saved = await response.json();
      if (response.ok) return json(req, saved);
      if (saved.code === "23505" || saved.code === "40001") return json(req, { error: saved.message }, 409);
      if (saved.code === "22023") return json(req, { error: saved.message }, 400);
      if (saved.code === "42501") return json(req, { error: "Admin permission required" }, 403);
      return json(req, { error: "Could not save the category. Please try again." }, 503);
    }

    if (action === "category") {
      const id = optionalUuid(body.id) || crypto.randomUUID();
      const before = (await readRows(`cc_channel_menu_categories?select=*&channel_code=eq.${CHANNEL}&id=eq.${id}&limit=1`))[0] || null;
      const nameEn = text(body.nameEn, 160);
      const nameAr = text(body.nameAr, 160);
      if (!nameEn || !hasArabicText(nameAr)) return json(req, { error: "English name and a valid Arabic category name are required" }, 400);
      const saved = await writeRow("cc_channel_menu_categories", {
        channel_code: CHANNEL,
        id,
        source_category_id: before?.source_category_id || null,
        code: text(body.code, 80) || before?.code || null,
        legacy_name: text(body.legacyName || nameEn, 160),
        name_en: nameEn,
        name_ar: nameAr,
        description_en: text(body.descriptionEn, 500) || null,
        description_ar: text(body.descriptionAr, 500) || null,
        image_url: text(body.imageUrl, 1000) || null,
        sort_order: Math.round(number(body.sortOrder, before?.sort_order || 0)),
        is_active: bool(body.active, true),
      }, "channel_code,id");
      await audit(session, before ? "update" : "create", "category", id, before, saved);
      return json(req, { category: saved });
    }

    if (action === "item-pricing" && req.method === "POST") {
      const id = optionalUuid(body.id);
      const updatedAt = text(body.updatedAt, 80);
      if (!id || !updatedAt) return json(req, { error: "Open the item again before changing online pricing." }, 400);
      const nameAr = text(body.nameAr, 200);
      const nameEn = text(body.nameEn, 200);
      if (!nameEn || typeof body.active !== "boolean") {
        return json(req, { error: "Enter valid English and Arabic product names and online visibility." }, 400);
      }
      const override = body.priceOverride;
      if (override !== null && (typeof override !== "number" || !Number.isFinite(override) || override < 0)) {
        return json(req, { error: "Enter a valid online price." }, 400);
      }
      const filter = `channel_code=eq.${CHANNEL}&id=eq.${encodeURIComponent(id)}`;
      const before = (await readRows(`cc_effective_channel_menu_items?select=*&${filter}&limit=1`))[0];
      if (!before?.base_sku || !before.source_item_id) return json(req, { error: "Linked online item not found." }, 404);
      const inheritsArabic = before.use_main_name_ar === true && nameAr === before.name_ar;
      if (!inheritsArabic && !hasArabicText(nameAr)) {
        return json(req, { error: "Enter valid English and Arabic product names and online visibility." }, 400);
      }
      const rows = await patchRows("cc_channel_menu_items", `${filter}&updated_at=eq.${encodeURIComponent(updatedAt)}&source_item_id=eq.${encodeURIComponent(before.source_item_id)}`, {
        name_en: nameEn,
        name_ar: nameAr,
        use_main_name_en: before.use_main_name_en === true && nameEn === before.name_en,
        use_main_name_ar: inheritsArabic,
        is_active: body.active,
        price_override: override,
      });
      if (!rows.length) return json(req, { error: "Online item changed. Reopen it before saving again." }, 409);
      const saved = (await readRows(`cc_effective_channel_menu_items?select=*&${filter}&limit=1`))[0];
      await audit(session, "update", "item_pricing", id, before, saved);
      return json(req, { item: saved });
    }

    if (action === "item") {
      const priceMode = body.priceMode;
      const unified = priceMode !== undefined;
      const expected = text(body.updatedAt, 80);
      if (unified && (!optionalUuid(body.id) || !["inherit", "fixed", "standalone"].includes(priceMode) ||
          (priceMode !== "inherit" && (typeof body.price !== "number" || !Number.isFinite(body.price) || body.price < 0)))) {
        return json(req, { error: "Enter a valid website price." }, 400);
      }
      const id = optionalUuid(body.id) || crypto.randomUUID();
      const filter = `channel_code=eq.${CHANNEL}&id=eq.${encodeURIComponent(id)}`;
      const before = (await readRows(`cc_effective_channel_menu_items?select=*&${filter}&limit=1`))[0] || null;
      const sku = unified && before ? before.sku : text(body.sku || before?.sku, 80).toUpperCase();
      const nameEn = text(body.nameEn ?? before?.name_en, 200);
      const nameAr = text(body.nameAr ?? before?.name_ar, 200);
      // A new online listing for an existing SKU adopts the shared price by default.
      const sharedSku = unified ? text(body.sharedSku, 80) : before ? "" : sku;
      const shared = !sharedSku ? null : (await readRows(
        `cc_menu_items_core?select=id,price&sku=eq.${encodeURIComponent(sharedSku)}&legacy_present=is.true&limit=1`,
      ))[0];
      if (unified && ((priceMode !== "standalone" && !shared) || (priceMode === "standalone" && (sharedSku || before?.base_sku)))) {
        return json(req, { error: "Call Center listing changed. Reload the catalog before saving." }, 409);
      }
      const activeLink = Boolean(shared || before?.base_sku);
      const useMainNameEn = activeLink && (body.useMainNameEn ?? (before?.use_main_name_en === true && nameEn === before.name_en)) === true;
      const useMainNameAr = activeLink && (body.useMainNameAr ?? (before?.use_main_name_ar === true && nameAr === before.name_ar)) === true;
      if (!sku || !nameEn || (!useMainNameAr && !hasArabicText(nameAr))) {
        return json(req, { error: "SKU plus English and a valid Arabic product name are required" }, 400);
      }
      if (!unified && !before && !shared && (body.price === "" || body.price == null ||
        !Number.isFinite(Number(body.price)) || Number(body.price) < 0)) {
        return json(req, { error: "Enter a price for an online-only item." }, 400);
      }
      const record: Record<string, unknown> = {
        channel_code: CHANNEL,
        id,
        source_item_id: shared?.id || before?.source_item_id || null,
        sku,
        category_id: body.categoryId === undefined ? before?.category_id || null : optionalUuid(body.categoryId),
        name_en: nameEn,
        name_ar: nameAr,
        use_main_name_en: useMainNameEn,
        use_main_name_ar: useMainNameAr,
        description_en: text(body.descriptionEn ?? before?.description_en, 1000) || null,
        description_ar: text(body.descriptionAr ?? before?.description_ar, 1000) || null,
        image_url: text(body.imageUrl ?? before?.image_url, 1000) || null,
        allow_item_notes: bool(body.allowItemNotes, before?.allow_item_notes ?? true),
        sort_order: Math.round(number(body.sortOrder, before?.sort_order || 0)),
        is_active: bool(body.active, before?.is_active ?? true),
      };
      if (unified) {
        record.price = priceMode === "standalone" ? body.price : shared.price;
        record.price_override = priceMode === "fixed" || (priceMode === "standalone" && record.source_item_id) ? body.price : null;
        if (before && before.updated_at !== expected) {
          const sameListing = before.sku === sku && before.source_item_id === record.source_item_id &&
            before.use_main_name_en === useMainNameEn && (useMainNameEn || before.name_en === nameEn) &&
            before.use_main_name_ar === useMainNameAr && (useMainNameAr || before.name_ar === nameAr) &&
            before.category_id === record.category_id &&
            before.is_active === record.is_active && before.price_override === record.price_override &&
            (priceMode === "inherit" || Number(before.price) === body.price);
          if (sameListing) return json(req, { item: before });
          return json(req, { error: "Online item changed. Reload it before saving again." }, 409);
        }
        if (!before && expected) return json(req, { error: "Online item changed. Reload it before saving again." }, 409);
      } else if (shared) record.price = shared.price;
      else if (!before?.source_item_id) record.price = Math.max(0, number(body.price ?? before?.price, 0));
      else if (!before.base_sku && body.price !== undefined) {
        // Retired base items keep their existing listing and can be managed as online-only.
        record.price_override = Math.max(0, number(body.price, before.price));
      } else if (before.base_sku && body.price !== undefined && Number(body.price) !== Number(before.price)) {
        return json(req, { error: "Edit linked prices in the shared item editor." }, 409);
      }
      if (before) {
        const rows = await patchRows("cc_channel_menu_items", expected ? `${filter}&updated_at=eq.${encodeURIComponent(expected)}` : filter, record);
        if (!rows.length) return json(req, { error: "Online item changed. Reload it before saving again." }, 409);
      } else if (unified) {
        const response = await rest("cc_channel_menu_items", { method: "POST", body: JSON.stringify(record) });
        if (!response.ok) {
          const detail = await response.json();
          if (detail.code === "23505") return json(req, { error: "Online item changed. Reload it before saving again." }, 409);
          throw new Error("Could not create the website listing.");
        }
      } else {
        await writeRow("cc_channel_menu_items", record, "channel_code,id");
      }
      const saved = (await readRows(`cc_effective_channel_menu_items?select=*&${filter}&limit=1`))[0];
      await audit(session, before ? "update" : "create", "item", id, before, saved);
      return json(req, { item: saved });
    }

    if (action === "modifier-group") {
      const id = optionalUuid(body.id) || crypto.randomUUID();
      if (body.id && await sharedOnlineModifier("groups", id)) {
        return json(req, { error: "Manage this group in shared Modifiers." }, 409);
      }
      const before = (await readRows(`cc_channel_modifier_groups?select=*&channel_code=eq.${CHANNEL}&id=eq.${id}&limit=1`))[0] || null;
      const min = Math.max(0, Math.round(number(body.minSelect, 0)));
      const max = Math.max(min, Math.round(number(body.maxSelect, 99)));
      const nameEn = text(body.nameEn, 160);
      const nameAr = text(body.nameAr, 160);
      if (!nameEn || !hasArabicText(nameAr)) return json(req, { error: "English name and a valid Arabic modifier group name are required" }, 400);
      const saved = await writeRow("cc_channel_modifier_groups", {
        channel_code: CHANNEL,
        id,
        source_group_id: before?.source_group_id || null,
        item_id: optionalUuid(body.itemId),
        sort_order: Math.round(number(body.sortOrder, before?.sort_order || 0)),
        name_en: nameEn,
        name_ar: nameAr,
        selection_type: body.selectionType === "single" ? "single" : "multi",
        required: bool(body.required, false),
        min_select: min,
        max_select: max,
        is_active: bool(body.active, true),
      }, "channel_code,id");
      await audit(session, before ? "update" : "create", "modifier_group", id, before, saved);
      return json(req, { modifierGroup: saved });
    }

    if (action === "modifier-option") {
      const id = optionalUuid(body.id) || crypto.randomUUID();
      const groupId = optionalUuid(body.groupId);
      if ((body.id && await sharedOnlineModifier("options", id)) || await sharedOnlineModifier("groups", groupId)) {
        return json(req, { error: "Manage this option in shared Modifiers." }, 409);
      }
      const before = (await readRows(`cc_channel_modifier_options?select=*&channel_code=eq.${CHANNEL}&id=eq.${id}&limit=1`))[0] || null;
      const nameEn = text(body.nameEn, 160);
      const nameAr = text(body.nameAr, 160);
      if (!nameEn || !hasArabicText(nameAr)) return json(req, { error: "English name and a valid Arabic modifier option name are required" }, 400);
      const saved = await writeRow("cc_channel_modifier_options", {
        channel_code: CHANNEL,
        id,
        source_option_id: before?.source_option_id || null,
        group_id: groupId,
        sort_order: Math.round(number(body.sortOrder, before?.sort_order || 0)),
        name_en: nameEn,
        name_ar: nameAr,
        price_delta: number(body.priceDelta, 0),
        is_active: bool(body.active, true),
      }, "channel_code,id");
      await audit(session, before ? "update" : "create", "modifier_option", id, before, saved);
      return json(req, { modifierOption: saved });
    }

    if (action === "branch") {
      const branchId = optionalUuid(body.branchId);
      if (!branchId) return json(req, { error: "Branch is required" }, 400);
      const before = (await readRows(`cc_channel_branches?select=*&channel_code=eq.${CHANNEL}&branch_id=eq.${branchId}&limit=1`))[0] || null;
      if (!before) return json(req, { error: "Customer-web branch was not found" }, 404);
      const phone = body.supportPhone === undefined ? undefined : String(body.supportPhone ?? "").trim()
        .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
        .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0))
        .replace(/[\s()-]/g, "");
      if (phone && !/^\+?[0-9]{7,15}$/.test(phone)) return json(req, { code: "invalid_branch_phone", error: "رقم هاتف الفرع غير صالح. أدخل من 7 إلى 15 رقماً." }, 400);
      const nameEn = text(body.nameEn || before.name_en, 160);
      const nameAr = text(body.nameAr || before.name_ar, 160);
      if (!nameEn || !hasArabicText(nameAr)) return json(req, { error: "English name and a valid Arabic branch name are required" }, 400);
      const rows = await patchRows("cc_channel_branches", `channel_code=eq.${CHANNEL}&branch_id=eq.${branchId}`, {
        ...(phone === undefined ? {} : { support_phone: phone || null }),
        name_en: nameEn,
        name_ar: nameAr,
        provider_id: optionalUuid(body.providerId),
        active: bool(body.active, before.active),
        delivery_enabled: bool(body.deliveryEnabled, before.delivery_enabled),
        pickup_enabled: bool(body.pickupEnabled, before.pickup_enabled),
        accepting_orders: bool(body.acceptingOrders, before.accepting_orders),
        pickup_eta_minutes: Math.max(1, Math.min(1440, Math.round(number(body.pickupEtaMinutes, before.pickup_eta_minutes)))),
        extra_delay_minutes: Math.max(0, Math.min(1440, Math.round(number(body.extraDelayMinutes, before.extra_delay_minutes)))),
      });
      await audit(session, "update", "branch", branchId, before, rows[0]);
      return json(req, { branch: rows[0] });
    }

    if (action === "area") {
      const id = optionalUuid(body.id) || crypto.randomUUID();
      const before = (await readRows(`cc_channel_delivery_areas?select=*&channel_code=eq.${CHANNEL}&id=eq.${id}&limit=1`))[0] || null;
      const sourceRouteId = before?.source_route_id || (!before ? optionalUuid(body.sourceRouteId) : null);
      if (sourceRouteId) {
        const [route] = await readRows(`cc_area_routes_core?select=id,area,city,primary_branch_id,delivery_fee,base_eta_minutes,backup_mode,active&id=eq.${encodeURIComponent(sourceRouteId)}&limit=1`);
        if (!route || (!before && !route.active)) return json(req, { error: "Shared delivery area was not found" }, 404);
        const nameEn = text(body.nameEn || before?.name_en || route.area, 160);
        const nameAr = text(body.nameAr || before?.name_ar || route.area, 160);
        if (!nameEn || !hasArabicText(nameAr)) return json(req, { error: "English and Arabic display names are required" }, 400);
        const online = {
          name_en: nameEn, name_ar: nameAr, provider_id: optionalUuid(body.providerId),
          minimum_order: Math.max(0, number(body.minimumOrder, 0)), active: bool(body.active, true),
        };
        const filter = `channel_code=eq.${CHANNEL}&id=eq.${id}`;
        if (before) {
          const expected = text(body.updatedAt, 80);
          const saved = await patchRows("cc_channel_delivery_areas", expected ? `${filter}&updated_at=eq.${encodeURIComponent(expected)}` : filter, online);
          if (!saved.length) return json(req, { error: "Online settings changed. Reload the area before saving." }, 409);
        } else {
          await writeRow("cc_channel_delivery_areas", {
            ...online, channel_code: CHANNEL, id, source_route_id: sourceRouteId, area: route.area,
            normalized_area: route.area, city: route.city, primary_branch_id: route.primary_branch_id,
            delivery_fee: route.delivery_fee, base_eta_minutes: route.base_eta_minutes, backup_mode: route.backup_mode,
          }, "channel_code,id");
        }
        const [saved] = await readRows(`cc_effective_channel_delivery_areas?select=*&${filter}&limit=1`);
        await audit(session, before ? "update" : "create", "area", id, before, saved);
        return json(req, { area: saved });
      }
      const areaName = text(body.area, 160);
      const nameEn = text(body.nameEn || before?.name_en || areaName, 160);
      const nameAr = text(body.nameAr || before?.name_ar, 160);
      const primaryBranchId = optionalUuid(body.primaryBranchId);
      if (!areaName || !nameEn || !hasArabicText(nameAr) || !primaryBranchId) return json(req, { error: "Routing key, English name, valid Arabic area name, and primary branch are required" }, 400);
      const saved = await writeRow("cc_channel_delivery_areas", {
        channel_code: CHANNEL,
        id,
        source_route_id: before?.source_route_id || null,
        city: text(body.city || "Baghdad", 120),
        area: areaName,
        normalized_area: areaName,
        name_en: nameEn,
        name_ar: nameAr,
        primary_branch_id: primaryBranchId,
        provider_id: optionalUuid(body.providerId),
        delivery_fee: Math.max(0, number(body.deliveryFee, 0)),
        base_eta_minutes: Math.max(1, Math.min(1440, Math.round(number(body.baseEtaMinutes, 45)))),
        minimum_order: Math.max(0, number(body.minimumOrder, 0)),
        backup_mode: body.backupMode === "manual" ? "manual" : "auto",
        active: bool(body.active, true),
      }, "channel_code,id");
      if (Array.isArray(body.backups)) {
        const deletion = await rest(`cc_channel_area_backups?channel_code=eq.${CHANNEL}&area_id=eq.${id}`, { method: "DELETE" });
        if (!deletion.ok) throw new Error(await deletion.text());
        const backupRows = body.backups
          .map((entry: any, index: number) => ({
            channel_code: CHANNEL, area_id: id, branch_id: optionalUuid(entry.branchId),
            rank: Math.max(1, Math.round(number(entry.rank, index + 1))), active: entry.active !== false,
          }))
          .filter((entry: any) => entry.branch_id && entry.branch_id !== primaryBranchId);
        if (backupRows.length) {
          const inserted = await rest("cc_channel_area_backups", {
            method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(backupRows),
          });
          if (!inserted.ok) throw new Error(await inserted.text());
        }
      }
      await audit(session, before ? "update" : "create", "area", id, before, saved);
      return json(req, { area: saved });
    }

    if (action === "hours") {
      const branchId = optionalUuid(body.branchId);
      const day = Math.round(number(body.dayOfWeek, -1));
      if (!branchId || day < 0 || day > 6) return json(req, { error: "Valid branch and day are required" }, 400);
      const saved = await writeRow("cc_channel_branch_hours", {
        channel_code: CHANNEL, branch_id: branchId, day_of_week: day,
        enabled: bool(body.enabled, true), open_time: text(body.openTime || "00:00", 8),
        close_time: text(body.closeTime || "23:59", 8),
      }, "channel_code,branch_id,day_of_week");
      await audit(session, "update", "branch_hours", `${branchId}:${day}`, null, saved);
      return json(req, { hours: saved });
    }

    if (action === "availability") {
      const branchId = optionalUuid(body.branchId);
      const itemId = optionalUuid(body.itemId);
      if (!branchId || !itemId) return json(req, { error: "Branch and item are required" }, 400);
      const saved = await writeRow("cc_channel_item_availability", {
        channel_code: CHANNEL, branch_id: branchId, item_id: itemId,
        available: bool(body.available, true), changed_at: new Date().toISOString(),
        changed_by_user_id: session.user.id,
        changed_by_label: session.user.full_name || session.user.username || "Admin",
      }, "channel_code,branch_id,item_id");
      await audit(session, "update", "availability", `${branchId}:${itemId}`, null, saved);
      return json(req, { availability: saved });
    }

    if (action === "archive") {
      const type = text(body.type, 40);
      const id = optionalUuid(body.id);
      const resources: Record<string, { table: string; id: string; activeColumn: string }> = {
        provider: { table: "cc_channel_delivery_providers", id: "id", activeColumn: "active" },
        category: { table: "cc_channel_menu_categories", id: "id", activeColumn: "is_active" },
        item: { table: "cc_channel_menu_items", id: "id", activeColumn: "is_active" },
        modifier_group: { table: "cc_channel_modifier_groups", id: "id", activeColumn: "is_active" },
        modifier_option: { table: "cc_channel_modifier_options", id: "id", activeColumn: "is_active" },
        area: { table: "cc_channel_delivery_areas", id: "id", activeColumn: "active" },
      };
      const resource = resources[type];
      if (!resource || !id) return json(req, { error: "Valid resource is required" }, 400);
      if ((type === "modifier_group" && await sharedOnlineModifier("groups", id))
          || (type === "modifier_option" && await sharedOnlineModifier("options", id))) {
        return json(req, { error: "Manage this group or option in shared Modifiers." }, 409);
      }
      const before = (await readRows(`${resource.table}?select=*&channel_code=eq.${CHANNEL}&${resource.id}=eq.${id}&limit=1`))[0] || null;
      if (!before) return json(req, { error: "Resource not found" }, 404);
      const rows = await patchRows(
        resource.table,
        `channel_code=eq.${CHANNEL}&${resource.id}=eq.${id}`,
        { [resource.activeColumn]: false },
      );
      await audit(session, "archive", type, id, before, rows[0]);
      return json(req, { archived: true });
    }

    return json(req, { error: "Not found" }, 404);
  } catch (error) { if (error instanceof AuthenticationUnavailable) return json(req, { error: error.message, code: "TEMPORARILY_UNAVAILABLE" }, 503);
    console.error(error);
    return json(req, { error: error instanceof Error ? error.message : String(error) }, 409);
  }
});
