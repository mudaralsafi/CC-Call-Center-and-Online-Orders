const fs = require('fs');
const path = require('path');

const root = __dirname;
const platform = path.resolve(root, '..', '..');
const read = file => fs.readFileSync(file, 'utf8');
const html = read(path.join(root, 'index.html'));
const css = read(path.join(root, 'styles.css'));
const admin = read(path.join(root, 'customer_channel_admin.js'));
const publicApi = read(path.join(platform, 'backend-supabase', 'functions', 'city-center-customer-public-api', 'index.ts'));
const adminApi = read(path.join(platform, 'backend-supabase', 'functions', 'city-center-customer-admin-api', 'index.ts'));
const migration = read(path.join(platform, 'backend-supabase', 'migrations', '20260904100903_customer_home_cards.sql'));
const localizationMigration = read(path.join(platform, 'backend-supabase', 'migrations', '20260904104524_customer_arabic_localization.sql'));
const combined = `${html}\n${css}\n${admin}\n${publicApi}\n${adminApi}\n${migration}\n${localizationMigration}`;

for (const marker of [
  'Homepage Cards', 'Image-only Cards', 'Every card needs separate Arabic and English artwork.',
  'Recommended upload sizes', '1200 × 810 px', '1536 × 800 px', '1220 × 1000 px',
  '1640 × 800 px', '896 × 1600 px', '1632 × 600 px', '2010 × 600 px',
  'data-cc-save-home-card', 'data-cc-upload-home-card', "request('card-image','POST',form)",
  'cc_customer_home_cards', 'customer-web-cards', 'homeCardsManaged', 'homeCards:',
  'image_url_ar', 'image_url_en', 'Arabic artwork', 'English artwork',
]) {
  if (!combined.includes(marker)) throw new Error(`Missing homepage-card capability: ${marker}`);
}

for (const section of ['service', 'exclusive', 'category', 'loyalty', 'bestseller', 'deal', 'banner']) {
  if (!migration.includes(`'${section}'`)) throw new Error(`Missing managed card section: ${section}`);
}

if (!/alter table public\.cc_customer_home_cards enable row level security;/i.test(migration)) {
  throw new Error('Homepage cards table must enable RLS');
}
if (!/revoke all on table public\.cc_customer_home_cards from public, anon, authenticated;/i.test(migration)) {
  throw new Error('Homepage cards must not be directly writable from the browser');
}
if (!/role\s*!==\s*"Admin"/.test(adminApi)) throw new Error('Homepage card writes must remain Admin-only');
if (/mwlathgxxzhgawtxreqa|gbqoatngsvpzgduijngq/.test(combined)) throw new Error('Non-Staging project reference found');

console.log('PASS v10.75 Admin-managed image-only Customer Web homepage cards.');
