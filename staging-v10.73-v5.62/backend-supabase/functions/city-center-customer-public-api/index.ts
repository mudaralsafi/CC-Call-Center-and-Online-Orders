import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); }
  catch { return {}; }
})();
const SERVICE_KEY = SECRET_KEYS.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CUSTOMER_CHANNEL = "customer_web";
const FETCH_TIMEOUT_MS = 5_000;
const RETRY_DELAY_MS = 200;
const REQUIRED_ARRAYS = [
  "categories", "items", "modifierGroups", "modifierOptions", "providers",
  "branches", "branchHours", "areas", "unavailable", "promotions",
] as const;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "public, max-age=20, stale-while-revalidate=60",
};
const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, ...extra } });
const noStore = { "Cache-Control": "no-store" };

type BootstrapData = Record<(typeof REQUIRED_ARRAYS)[number], unknown[]> & {
  settings?: Record<string, unknown>;
};
type BootstrapPayload = BootstrapData & {
  version: number;
  channel: string;
  generatedAt: string;
  currency: string;
  services: string[];
  paymentMethods: string[];
  homeCards: unknown[];
  homeCardsManaged: boolean;
  theme: Record<string, unknown> | null;
  siteConfig: Record<string, unknown> | null;
  notificationsAvailable: boolean;
};

let lastGoodPayload: BootstrapPayload | null = null;
let lastGoodAt = 0;
let bootstrapInFlight: Promise<BootstrapPayload> | null = null;

const sleep = (milliseconds: number) => new Promise(resolve => setTimeout(resolve, milliseconds));

async function rest(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers || {});
  headers.set("apikey", SERVICE_KEY);
  if (!SERVICE_KEY.startsWith("sb_secret_")) headers.set("Authorization", `Bearer ${SERVICE_KEY}`);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function validateBootstrap(value: unknown): BootstrapData {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Bootstrap RPC returned an invalid object");
  }
  const record = value as Record<string, unknown>;
  for (const key of REQUIRED_ARRAYS) {
    if (!Array.isArray(record[key])) throw new Error(`Bootstrap RPC returned an invalid ${key} collection`);
  }
  return record as BootstrapData;
}

async function fetchHomeCards() {
  const response = await rest(
    `cc_customer_home_cards?select=id,slot_key,section_key,image_url,image_url_ar,image_url_en,alt_text_en,alt_text_ar,target_type,target_value,sort_order&channel_code=eq.${CUSTOMER_CHANNEL}&is_active=eq.true&order=section_key.asc,sort_order.asc`,
  );
  if (response.status === 404) return { cards: [], managed: false };
  if (!response.ok) throw new Error(`Homepage cards read failed (${response.status})`);
  const body = await response.json();
  return { cards: Array.isArray(body) ? body : [], managed: true };
}

async function fetchTheme() {
  const response = await rest(
    `cc_customer_web_theme?select=copy_ar,copy_en,typography,colors,assets,published_config,published_at,updated_at&channel_code=eq.${CUSTOMER_CHANNEL}&limit=1`,
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Customer theme read failed (${response.status})`);
  const body = await response.json();
  return Array.isArray(body) ? (body[0] || null) : null;
}

async function fetchLocalizedChannelNames() {
  const [branchResponse, areaResponse] = await Promise.all([
    rest(`cc_channel_branches?select=branch_id,name_en,name_ar,support_phone&channel_code=eq.${CUSTOMER_CHANNEL}`),
    rest(`cc_channel_delivery_areas?select=id,name_en,name_ar&channel_code=eq.${CUSTOMER_CHANNEL}`),
  ]);
  if (!branchResponse.ok || !areaResponse.ok) throw new Error("Localized channel names could not be loaded");
  const [branches, areas] = await Promise.all([branchResponse.json(), areaResponse.json()]);
  return {
    branches: Array.isArray(branches) ? branches : [],
    areas: Array.isArray(areas) ? areas : [],
  };
}

function applyLocalizedChannelNames(data: BootstrapData, localized: { branches: any[]; areas: any[] }) {
  const branchNames = new Map(localized.branches.map(row => [String(row.branch_id), row]));
  const areaNames = new Map(localized.areas.map(row => [String(row.id), row]));
  data.branches = data.branches.map((row: any) => ({
    ...row,
    ...(branchNames.get(String(row.id || row.branch_id)) || {}),
  }));
  data.areas = data.areas.map((row: any) => ({
    ...row,
    ...(areaNames.get(String(row.id)) || {}),
  }));
  return data;
}

async function fetchBootstrapData() {
  let lastError: unknown = new Error("Bootstrap RPC did not run");
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await rest("rpc/cc_customer_public_bootstrap_v2", {
        method: "POST",
        body: JSON.stringify({ p_channel_code: CUSTOMER_CHANNEL }),
      });
      if (!response.ok) throw new Error(`Bootstrap RPC failed (${response.status})`);
      const data = validateBootstrap(await response.json());
      const [home, localized, theme] = await Promise.all([fetchHomeCards(), fetchLocalizedChannelNames(), fetchTheme()]);
      applyLocalizedChannelNames(data, localized);
      return { data, home, theme };
    } catch (error) {
      lastError = error;
      if (attempt === 0) await sleep(RETRY_DELAY_MS);
    }
  }
  throw lastError;
}

async function loadBootstrap() {
  if (!bootstrapInFlight) {
    bootstrapInFlight = fetchBootstrapData()
      .then(result => {
        const { data, home, theme } = result;
        const settings = data.settings || {};
        const payload: BootstrapPayload = {
          version: 5,
          channel: CUSTOMER_CHANNEL,
          generatedAt: new Date().toISOString(),
          currency: String(settings.currency || "IQD"),
          services: Array.isArray(settings.services) ? settings.services.map(String) : ["delivery", "pickup"],
          paymentMethods: Array.isArray(settings.payment_methods) ? settings.payment_methods.map(String) : ["cash"],
          homeCards: home.cards,
          homeCardsManaged: home.managed,
          theme,
          siteConfig: theme?.published_config && typeof theme.published_config === "object"
            ? theme.published_config as Record<string, unknown>
            : null,
          notificationsAvailable: Boolean(Deno.env.get("CUSTOMER_PUSH_PUBLIC_KEY")),
          ...data,
        };
        lastGoodPayload = payload;
        lastGoodAt = Date.now();
        return payload;
      })
      .finally(() => { bootstrapInFlight = null; });
  }
  return bootstrapInFlight;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (!["GET", "POST"].includes(req.method)) return json({ error: "Method not allowed" }, 405);
  const parts = new URL(req.url).pathname.split("/").filter(Boolean);
  const path = parts[parts.length - 1] || "bootstrap";
  const action = path === "city-center-customer-public-api" ? "bootstrap" : path;
  if (action === "site-config") {
    if (req.method !== "GET") return json({ error: "Method not allowed" }, 405, noStore);
    try {
      const theme = await fetchTheme();
      const publication = theme?.published_at || theme?.updated_at || "initial";
      if (new URL(req.url).searchParams.get("revision") === publication) {
        return new Response(null, { status: 204, headers: { ...cors, ...noStore } });
      }
      return json({ config: theme?.published_config ?? null, revision: publication }, 200, noStore);
    } catch (error) {
      console.error("Could not read published design", error);
      return json({ error: "Published design is temporarily unavailable" }, 503, noStore);
    }
  }
  if (action === "ordering-status") {
    if (req.method !== "GET") return json({ error: "Method not allowed" }, 405, noStore);
    try {
      const response = await rest("rpc/cc_customer_website_is_open_v1", { method: "POST", body: "{}" });
      if (!response.ok) throw new Error(`Ordering status read failed (${response.status})`);
      const acceptingOrders = await response.json();
      if (typeof acceptingOrders !== "boolean") throw new Error("Customer channel status is missing");
      return json({ acceptingOrders }, 200, noStore);
    } catch (error) {
      console.error("Customer ordering status read failed", error);
      return json({ error: "Ordering status is temporarily unavailable" }, 503, noStore);
    }
  }
  if (action !== "bootstrap") return json({ error: "Not found" }, 404);
  try {
    return json(await loadBootstrap(), 200, { "X-City-Center-Cache": "fresh" });
  } catch (error) {
    console.error("Customer channel bootstrap refresh failed", error);
    if (lastGoodPayload) {
      return json(lastGoodPayload, 200, {
        "Warning": '110 - "Response is stale"',
        "X-City-Center-Cache": "stale",
        "X-City-Center-Stale-Age": String(Math.max(0, Math.floor((Date.now() - lastGoodAt) / 1000))),
      });
    }
    return json({ error: "Customer menu is temporarily unavailable", retryable: true }, 503, {
      "Cache-Control": "no-store", "Retry-After": "2",
    });
  }
});
