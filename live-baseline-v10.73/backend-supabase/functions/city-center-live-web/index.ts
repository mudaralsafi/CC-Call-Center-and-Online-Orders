import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); }
  catch { return {}; }
})();
const SERVICE_KEY = SECRET_KEYS.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

async function rest(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers || {});
  headers.set("apikey", SERVICE_KEY);
  headers.set("Authorization", `Bearer ${SERVICE_KEY}`);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers });
}

function b64ToBytes(s: string) {
  const bin = atob(s);
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}

async function gunzipBase64Text(b64: string) {
  const compressed = b64ToBytes(b64);
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(stream).text();
}

async function loadAsset(asset: string) {
  const r = await rest(`cc_web_assets?select=data&asset=eq.${encodeURIComponent(asset)}&order=part.asc`);
  if (!r.ok) throw new Error(await r.text());
  const rows = await r.json();
  const b64 = Array.isArray(rows) ? rows.map((x: any) => x.data || "").join("") : "";
  if (!b64) return "";
  return await gunzipBase64Text(b64);
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const path = url.pathname;

  let asset = "index.html";
  let type = "text/html; charset=utf-8";
  if (path.endsWith("/styles.css")) {
    asset = "styles.css";
    type = "text/css; charset=utf-8";
  } else if (path.endsWith("/app.js")) {
    asset = "app.js";
    type = "application/javascript; charset=utf-8";
  }

  try {
    let body = await loadAsset(asset);
    if (!body) return new Response("City Center web asset not found", { status: 503 });

    if (asset === "index.html") {
      body = body
        .replace('href="styles.css"', 'href="/functions/v1/city-center-live-web/styles.css"')
        .replace('src="app.js"', 'src="/functions/v1/city-center-live-web/app.js"');
    }

    return new Response(body, {
      status: 200,
      headers: {
        "content-type": type,
        "cache-control": asset === "index.html" ? "no-store" : "public, max-age=30",
        "x-content-type-options": "nosniff",
        "referrer-policy": "same-origin"
      }
    });
  } catch (e) {
    console.error(e);
    return new Response("City Center hosted app failed to load", { status: 500 });
  }
});
