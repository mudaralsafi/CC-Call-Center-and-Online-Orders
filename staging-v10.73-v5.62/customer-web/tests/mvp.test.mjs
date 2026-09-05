import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const platform = resolve(root, "..");
const [html, css, app, config, customerApi, publicApi, adminApi, homeCardsMigration, localizationMigration, themeMigration, portabilityMigration, adminThemeDefaults, adminChannel, headers, robots, manifest] = await Promise.all([
  readFile(resolve(root, "public/index.html"), "utf8"),
  readFile(resolve(root, "public/styles.css"), "utf8"),
  readFile(resolve(root, "public/app.js"), "utf8"),
  readFile(resolve(root, "public/config.js"), "utf8"),
  readFile(resolve(platform, "backend-supabase/functions/city-center-customer-api/index.ts"), "utf8"),
  readFile(resolve(platform, "backend-supabase/functions/city-center-customer-public-api/index.ts"), "utf8"),
  readFile(resolve(platform, "backend-supabase/functions/city-center-customer-admin-api/index.ts"), "utf8"),
  readFile(resolve(platform, "backend-supabase/migrations/20260904100903_customer_home_cards.sql"), "utf8"),
  readFile(resolve(platform, "backend-supabase/migrations/20260904104524_customer_arabic_localization.sql"), "utf8"),
  readFile(resolve(platform, "backend-supabase/migrations/20260904143324_customer_web_theme_settings.sql"), "utf8"),
  readFile(resolve(platform, "backend-supabase/migrations/20260905120000_customer_home_asset_portability.sql"), "utf8"),
  readFile(resolve(platform, "web/editable-source/customer_theme_defaults.js"), "utf8"),
  readFile(resolve(platform, "web/editable-source/customer_channel_admin.js"), "utf8"),
  readFile(resolve(root, "public/_headers"), "utf8"),
  readFile(resolve(root, "public/robots.txt"), "utf8"),
  readFile(resolve(root, "public/manifest.webmanifest"), "utf8"),
]);

const combined = `${html}\n${css}\n${app}\n${config}\n${customerApi}\n${publicApi}\n${adminApi}\n${homeCardsMigration}\n${localizationMigration}\n${themeMigration}\n${portabilityMigration}\n${adminThemeDefaults}\n${adminChannel}\n${headers}\n${robots}\n${manifest}`;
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
assert.match(publicApi, /version:\s*4/, "Public bootstrap must expose the admin-theme v4 contract");
assert.match(publicApi, /REQUIRED_ARRAYS[\s\S]*providers/, "Public bootstrap must include delivery providers");
assert.match(adminApi, /cc_sessions/, "Customer Admin API must reuse the existing Staging admin session");
assert.match(adminApi, /role\s*!==\s*"Admin"/, "Customer channel configuration must remain Admin-only");
assert.doesNotMatch(adminApi, /mwlathgxxzhgawtxreqa/, "Admin API must never reference Live");

for (const path of ["styles.css?v=5.14.0", "submission.js?v=5.15.0", "app.js?v=5.15.0", "assets/logo.png"]) {
  assert.ok(`${html}\n${app}`.includes(path), `Restored app must reference ${path}`);
}

for (const splashMarker of ["splash-page", "splash-logo", "SPLASH_MIN_MS", "minimumSplash"]) {
  assert.ok(combined.includes(splashMarker), `White logo splash capability missing: ${splashMarker}`);
}
assert.doesNotMatch(app, /if\(!state\.welcomeSeen\)/, "The retired welcome page must not block entry to Home");
assert.match(html, /startup splash-page[\s\S]*splash-logo/, "Initial HTML must show only the white logo splash");

assert.match(app, /function homeProductLabel\(card\)[\s\S]*itemName\(card\.item\|\|card\)/, "Homepage products must display the selected product's real name");
assert.doesNotMatch(app, /label_ar:\s*['"]|label_en:\s*['"]/, "Homepage product cards must not replace real names with fixed marketing labels");
for (const matcher of ["بركر.*دجاج", "شاورما.*دجاج", "كنتاكي.*(10|١٠).*قطع", "بيف.*بركر"]) {
  assert.ok(app.includes(matcher), `Homepage product matching must support the Arabic Staging catalog: ${matcher}`);
}

for (const originalDesignMarker of [
  "kfc-home-fixed", "kfc-home-header", "kfc-service-strip", "kfc-exclusive-scroll", "kfc-category-grid", "kfc-bottom-nav",
]) assert.ok(app.includes(originalDesignMarker), `Original design marker missing: ${originalDesignMarker}`);

for (const asset of ["service-delivery.png", "service-car-delivery.png", "service-pickup.png"]) {
  assert.equal(existsSync(resolve(root, "public", "assets", "mockup", asset)), true, `Homepage service artwork must include ${asset}`);
}
for (const asset of ["banner-favourites-ar.jpg", "banner-favourites-en.jpg"]) {
  assert.equal(existsSync(resolve(root, "public", "assets", "promoted", asset)), true, `Promoted homepage artwork must include ${asset}`);
}
assert.match(portabilityMigration, /cc_customer_promo_redemptions_order_idx/, "Promo redemption order FK must have a covering index");
assert.match(portabilityMigration, /\/assets\/promoted\/banner-favourites-ar\.jpg/, "Arabic promoted banner must use a portable same-origin path");
assert.match(portabilityMigration, /\/assets\/promoted\/banner-favourites-en\.jpg/, "English promoted banner must use a portable same-origin path");

assert.match(app, /function cartSticky\(\)\{return''\}/, "The floating red cart banner must stay removed");
assert.match(css, /\[dir="rtl"\] \.kfc-address-copy\{align-items:flex-start;text-align:right\}/, "Arabic header controls must align beside the location pin");
assert.match(css, /\.kfc-image-service>img\{object-fit:contain\}/, "Service artwork must remain fully visible instead of being cropped");
assert.doesNotMatch(app, /service-dine-in|service-car-hop|في المطعم|من السيارة|Dine in|Car hop/, "Removed service modes must not appear on the customer homepage");

assert.match(app, /kfc-home-nav[\s\S]*data-view=\"\$\{x\.view\}\"/, "The raised center navigation control must link to Home");
assert.match(app, /\{view:'home',[\s\S]*center:true\}/, "Home must remain the center navigation action");
assert.match(app, /kfc-loyalty-banner[\s\S]*kfc-best-scroll[\s\S]*kfc-deal-scroll[\s\S]*kfc-favourites-banner[\s\S]*kfc-pickup-banner/, "Homepage sections must follow the supplied full-length reference order");

for (const marker of ["homeCardsManaged", "managedHomePage", "managedHomeCard", "kfc-image-card", "cc_customer_home_cards"]) {
  assert.ok(combined.includes(marker), `Managed image-only homepage capability missing: ${marker}`);
}
assert.match(app, /function managedHomeCard\(card\)[\s\S]*?<button class="kfc-image-card[\s\S]*?<img[^>]*><\/button>/, "Managed homepage cards must render as image-only buttons");
assert.match(app, /function managedHomeCardImage\(card\)[\s\S]*?image_url_ar[\s\S]*?image_url_en/, "Managed cards must choose artwork for the active language");
assert.match(publicApi, /image_url_ar,image_url_en/, "Public bootstrap must return both artwork languages");
assert.match(adminApi, /Upload both Arabic and English artwork|Upload both Arabic and English artwork/i, "Admin API must require both artwork languages");
for (const column of ["image_url_ar", "image_path_ar", "image_url_en", "image_path_en"]) {
  assert.ok(localizationMigration.includes(column), `Bilingual card migration must include ${column}`);
}
assert.match(homeCardsMigration, /alter table public\.cc_customer_home_cards enable row level security;/i, "Homepage cards table must enable RLS");
assert.match(homeCardsMigration, /revoke all on table public\.cc_customer_home_cards from public, anon, authenticated;/i, "Homepage cards must not be directly writable by browser roles");

for (const marker of ["cc_customer_web_theme", "copy_ar", "copy_en", "typography", "colors", "assets"]) {
  assert.ok(combined.includes(marker), `Customer theme capability missing: ${marker}`);
}
assert.match(themeMigration, /alter table public\.cc_customer_web_theme enable row level security;/i, "Customer theme table must enable RLS");
assert.match(themeMigration, /revoke all on table public\.cc_customer_web_theme from public, anon, authenticated;/i, "Customer theme table must reject direct browser access");
assert.match(adminApi, /role\s*!==\s*"Admin"[\s\S]*action === "theme"/, "Theme writes must remain behind the existing Admin session");
assert.match(adminApi, /THEME_ASSET_KEYS[\s\S]*theme-asset/, "Theme artwork uploads must use named server-side slots");
assert.match(publicApi, /fetchTheme[\s\S]*theme,/, "Public bootstrap must return the Customer Web theme");
assert.match(app, /function themeCopy[\s\S]*function applyTheme/, "Customer Web must apply admin-managed copy and appearance");
assert.match(app, /function applyTextScale\(/, "Customer Web must apply the configured text size across rendered interface text");
assert.match(app, /function icon\(name\)[\s\S]*themeAsset\(name\)/, "Customer Web icons must support admin replacements");
assert.match(adminChannel, /function design\(\)[\s\S]*Save Design & Text/, "Admin must expose the Design & Text manager");
assert.ok((adminThemeDefaults.match(/"auth\./g)||[]).length >= 10, "Admin text catalog must include account copy");
assert.ok((adminThemeDefaults.match(/"welcome\./g)||[]).length >= 5, "Admin text catalog must include welcome-screen copy");

assert.match(html, /<html lang="ar" dir="rtl">/);
assert.match(manifest, /تطبيق طلبات سيتي سنتر/);
assert.match(app, /language:'الإنجليزية'/, "Arabic language switch label must itself be Arabic");
assert.doesNotMatch(app, />Retry</, "Arabic-capable runtime must not hard-code an English retry button");
assert.doesNotMatch(app, /\+\$\{b\.delay_minutes\} min/, "Branch delays must use the selected-language minutes label");
assert.match(app, /function cartItemName[\s\S]*function cartModifierName/, "Cart labels must resolve again in the active language");
for (const table of ["cc_channel_menu_categories", "cc_channel_menu_items", "cc_channel_modifier_groups", "cc_channel_modifier_options"]) {
  assert.ok(localizationMigration.includes(table), `Arabic localization migration must cover ${table}`);
}

assert.match(headers, /X-City-Center-Environment: staging/i);
assert.match(headers, /X-Robots-Tag: noindex/i);
assert.match(headers, /connect-src 'self' https:\/\/crtaidddnnybksaupidx\.supabase\.co/i);
assert.match(robots, /Disallow: \//i);
console.log("MVP static contract checks passed");
