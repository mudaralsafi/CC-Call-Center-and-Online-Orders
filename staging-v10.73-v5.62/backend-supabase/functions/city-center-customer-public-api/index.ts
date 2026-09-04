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
    `cc_customer_home_cards?select=id,slot_key,section_key,image_url,alt_text_en,alt_text_ar,target_type,target_value,sort_order&channel_code=eq.${CUSTOMER_CHANNEL}&is_active=eq.true&order=section_key.asc,sort_order.asc`,
  );
  if (response.status === 404) return { cards: [], managed: false };
  if (!response.ok) throw new Error(`Homepage cards read failed (${response.status})`);
  const body = await response.json();
  return { cards: Array.isArray(body) ? body : [], managed: true };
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
      const home = await fetchHomeCards();
      return { data, home };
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
        const { data, home } = result;
        const settings = data.settings || {};
        const payload: BootstrapPayload = {
          version: 2,
          channel: CUSTOMER_CHANNEL,
          generatedAt: new Date().toISOString(),
          currency: String(settings.currency || "IQD"),
          services: Array.isArray(settings.services) ? settings.services.map(String) : ["delivery", "pickup"],
          paymentMethods: Array.isArray(settings.payment_methods) ? settings.payment_methods.map(String) : ["cash"],
          homeCards: home.cards,
          homeCardsManaged: home.managed,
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
