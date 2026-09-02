import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const platform = resolve(root, "..");
const [html, css, app, config, customerApi, publicApi, adminApi, headers, robots, manifest] = await Promise.all([
  readFile(resolve(root, "public/index.html"), "utf8"),
  readFile(resolve(root, "public/styles.css"), "utf8"),
  readFile(resolve(root, "public/app.js"), "utf8"),
  readFile(resolve(root, "public/config.js"), "utf8"),
  readFile(resolve(platform, "backend-supabase/functions/city-center-customer-api/index.ts"), "utf8"),
  readFile(resolve(platform, "backend-supabase/functions/city-center-customer-public-api/index.ts"), "utf8"),
  readFile(resolve(platform, "backend-supabase/functions/city-center-customer-admin-api/index.ts"), "utf8"),
  readFile(resolve(root, "public/_headers"), "utf8"),
  readFile(resolve(root, "public/robots.txt"), "utf8"),
  readFile(resolve(root, "public/manifest.webmanifest"), "utf8"),
]);

const combined = `${html}\n${css}\n${app}\n${config}\n${customerApi}\n${publicApi}\n${adminApi}\n${headers}\n${robots}\n${manifest}`;
assert.match(combined, /crtaidddnnybksaupidx/, "Active Staging project must be pinned");
assert.doesNotMatch(combined, /mwlathgxxzhgawtxreqa/, "Live project must never be referenced");
assert.doesNotMatch(combined, /gbqoatngsvpzgduijngq/, "Deleted Staging project must never be referenced");
assert.doesNotMatch(`${html}\n${css}\n${app}`, /service[_-]?role/i, "Privileged keys must not ship to the browser");

for (const required of [
  "city-center-customer-public-api", "city-center-customer-api", "apiCustomer('quote'",
  "apiCustomer('create-order'", "apiCustomer('track'", "modifierGroup", "cartPage", "placeOrder", "trackModal",
  "signUpWithEmail", "signInWithEmail", "token?grant_type=password", "sessionFromAuthRedirect",
  "profile-update", "normalizeIqPhone(rawPhone)", 'type="password"',
  "reviewOrder", "checkoutModal", 'data-action="confirm-order"', "assignedBranch",
  "deliveryProvider", 'CUSTOMER_CHANNEL = "customer_web"', "cc_quote_customer_channel_order_secure",
  "cc_quote_customer_channel_pickup_order_secure", "cc_customer_public_bootstrap_v2",
  "cc_create_customer_channel_order_v1",
]) assert.ok(combined.includes(required), `Missing MVP capability: ${required}`);

assert.doesNotMatch(app, /auth\/v1\/otp|send-otp|verify-otp/, "Phone OTP must not appear before an SMS provider is configured");
assert.doesNotMatch(app, /onclick="event\.stopPropagation\(\)"/, "Modal interaction must not depend on CSP-blocked inline JavaScript");
assert.ok(app.includes("el.classList.contains('modal-backdrop')&&e.target!==el"), "Clicks inside a modal must not close its backdrop");
assert.ok(app.includes("el.dataset.busy==='1'"), "Address saving must block duplicate clicks");
assert.ok(customerApi.includes("addressFingerprint"), "Customer API must deduplicate identical addresses");
assert.ok(customerApi.includes("duplicate: true"), "Customer API must return an existing identical address");
assert.match(publicApi, /version:\s*2/, "Public bootstrap must expose the channel-aware v2 contract");
assert.match(publicApi, /REQUIRED_ARRAYS[\s\S]*providers/, "Public bootstrap must include delivery providers");
assert.match(adminApi, /cc_sessions/, "Customer Admin API must reuse the existing Staging admin session");
assert.match(adminApi, /role\s*!==\s*"Admin"/, "Customer channel configuration must remain Admin-only");
assert.doesNotMatch(adminApi, /mwlathgxxzhgawtxreqa/, "Admin API must never reference Live");

for (const path of ["styles.css?v=5.7.0", "app.js?v=5.7.0", "assets/logo.png", "assets/mockup/hero-food.png?v=5.7.0"]) {
  assert.ok(`${html}\n${app}`.includes(path), `Restored app must reference ${path}`);
}

for (const welcomeMarker of [
  "cc_welcome_seen", "welcomePage", "welcome-active", 'data-action="get-started"',
  'data-action="welcome-language"', "assets/welcome-ordering-illustration.png?v=5.6.1", "welcome-title-accent",
]) assert.ok(combined.includes(welcomeMarker), `Welcome screen capability missing: ${welcomeMarker}`);
assert.match(app, /if\(!state\.welcomeSeen\)[\s\S]*welcomePage\(\)/, "First-time visitors must see the welcome screen before the app");
assert.match(app, /get-started[\s\S]*cc_welcome_seen[\s\S]*setHash\('home'\)/, "Get Started must remember completion and enter the Home page");
assert.match(app, /sessionFromAuthRedirect[\s\S]*cc_welcome_seen/, "Authentication redirects must bypass first-visit onboarding");

assert.match(app, /function homeProductLabel\(card\)[\s\S]*itemName\(card\.item\|\|card\)/, "Homepage products must display the selected product's real name");
assert.doesNotMatch(app, /label_ar:\s*['"]|label_en:\s*['"]/, "Homepage product cards must not replace real names with fixed marketing labels");
for (const matcher of ["بركر.*دجاج", "شاورما.*دجاج", "كنتاكي.*(10|١٠).*قطع", "بيف.*بركر"]) {
  assert.ok(app.includes(matcher), `Homepage product matching must support the Arabic Staging catalog: ${matcher}`);
}

for (const originalDesignMarker of [
  "kfc-home-header", "kfc-service-strip", "kfc-exclusive-scroll", "kfc-category-grid", "kfc-bottom-nav",
]) assert.ok(app.includes(originalDesignMarker), `Original design marker missing: ${originalDesignMarker}`);

assert.match(app, /kfc-home-nav[\s\S]*data-view=\"\$\{x\.view\}\"/, "The raised center navigation control must link to Home");
assert.match(app, /\{view:'home',[\s\S]*center:true\}/, "Home must remain the center navigation action");
assert.match(app, /kfc-loyalty-banner[\s\S]*kfc-best-scroll[\s\S]*kfc-deal-scroll[\s\S]*kfc-favourites-banner[\s\S]*kfc-pickup-banner/, "Homepage sections must follow the supplied full-length reference order");

assert.match(html, /<html lang="ar" dir="rtl">/);
assert.match(manifest, /City Center Customer Web App/);

assert.match(headers, /X-City-Center-Environment: staging/i);
assert.match(headers, /X-Robots-Tag: noindex/i);
assert.match(headers, /connect-src 'self' https:\/\/crtaidddnnybksaupidx\.supabase\.co/i);
assert.match(robots, /Disallow: \//i);
console.log("MVP static contract checks passed");
