const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = __dirname;
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const i18n = read('i18n.js');
const admin = read('customer_channel_admin.js');
const html = read('index.html');

const window = {
  alert() {},
  confirm() { return true; },
};
const context = {
  window,
  document: { addEventListener() {} },
  localStorage: { getItem() { return 'ar'; }, setItem() {} },
  console,
};
window.window = window;
vm.runInNewContext(i18n, context, { filename: 'i18n.js' });
const t = window.CCI18N.t;

const customerAdminText = [
  'CUSTOMER WEB', 'Customer Web', 'Homepage Cards', 'Independent Customer Web settings.',
  'SEPARATE FROM CALL CENTER', 'Active Products', 'Enabled Branches', 'CHANNEL SETTINGS',
  'Customer Web Rules', 'ACTIVE', 'PAUSED', 'Default Minimum Order',
  'Channel accepting customer orders', 'Allow scheduled delivery',
  'Also respect physical branch sold-out status', 'These settings apply only to Customer Web.',
  'Save Customer Settings', 'ISOLATION', 'Call Center remains unchanged',
  'Call Center Configuration', 'Customer Web Configuration',
  'Products, prices, areas, fees, ETA, providers and enabled branches on this page are stored independently. Orders still enter the shared branch order pipeline.',
  'HOMEPAGE CONTENT', 'Image-only Cards', 'Every card needs separate Arabic and English artwork.',
  'Arabic mode uses the Arabic image and English mode uses the English image. Put all visible text inside the artwork. Product prices used at checkout still come securely from Menu & Prices.',
  'Recommended upload sizes', 'Use these exact canvas sizes to avoid cropping and keep text sharp on phones.',
  'Service options', 'Exclusive offers', 'Menu categories', 'Loyalty banner', 'Bestsellers',
  'Best offers', 'Wide banners', 'Optional card key', 'English accessibility text',
  'Arabic accessibility text', 'Arabic artwork', 'English artwork', '+ Upload Both Images',
  'The selected section shows its required size in the list. Upload JPG, PNG, WebP, or AVIF up to 8 MB; WebP is recommended. Keep important text at least 5% away from every edge.',
  'Section', 'Card key', 'Tap action', 'Opens', 'Order', 'Visible on website',
  'Hidden from website', 'Arabic replacement', 'English replacement', 'Upload Arabic',
  'Upload English', 'Save Card', 'No homepage cards yet. Upload the first card above.',
  'No action', 'Open a page', 'Choose service', 'Open category', 'Add product',
  'Apply promotion', 'Home', 'Menu', 'Offers', 'Orders', 'Delivery', 'Pickup',
  'CUSTOMER CATEGORIES', 'New category name', 'Arabic name', '+ Add', 'Visible',
  'CUSTOMER CATALOG', 'Products & Prices', 'products', 'SKU', 'English product name',
  'Arabic product name', 'Price', '+ Add Product', 'Search customer product, SKU or category...',
  'Changes here do not change Call Center prices.', 'Product', 'Category', 'Customer Price',
  'Status', 'Hidden', 'No products match the search.', 'CUSTOMER MODIFIERS',
  'Modifier Groups & Extra Prices', 'groups', 'options',
  'Each option and price is independent from Call Center.', 'Arabic group name',
  'Single choice', 'Multiple choice', 'Save Group', 'Option', 'Extra Price',
  'No options in this group.', 'No modifier groups configured.', 'CUSTOMER DELIVERY',
  'Areas, Fees, Providers & ETA', 'areas', 'Routing area key', 'English display name',
  'Arabic display name', 'Fee', 'ETA', '+ Add Area', 'Routing key', 'English', 'Arabic',
  'Primary Branch', 'Provider', 'Minimum', 'CUSTOMER BRANCHES', 'Branch Access & Timing',
  'Physical operational safety still applies', 'Branch names', 'Services', 'Pickup ETA',
  'Extra Delay', 'Accepting', 'Enabled on Customer Web', 'DELIVERY PROVIDERS',
  'Customer Delivery Providers', 'provider_code', 'Provider name', 'In-house', 'Third party',
  'ETA buffer', '+ Add Provider', 'Type', 'ETA Buffer', 'AUDIT', 'Customer Web Changes',
  'Latest 100 changes', 'No customer-channel changes yet.',
  'Loading independent Customer Web configuration…', 'Could not load Customer Web settings',
  'Retry', 'Saving…', 'Customer Web configuration saved.', 'Sign in again to manage Customer Web.',
  'Choose both Arabic and English artwork.', 'Uploading both…',
  'Arabic and English homepage artwork uploaded.', 'Uploading…',
  'Choose a replacement Arabic image first.', 'Choose a replacement English image first.',
  'Arabic image uploaded. Click Save Card to publish it.',
  'English image uploaded. Click Save Card to publish it.',
  '— None —', '— Default / none —', '— Uncategorized —', 'Unknown branch',
  'No provider', 'Uncategorized', '(disabled)', '(hidden)', '(inactive)',
];

for (const text of customerAdminText) {
  const translated = t(text);
  if (/[A-Za-z]/.test(translated)) {
    throw new Error(`Arabic admin translation still contains Latin text: ${text} -> ${translated}`);
  }
}

for (const marker of [
  "record?.name_ar||record?.name_en",
  "toLocaleString(isArabic()?'ar-IQ':'en-US')",
  "document.addEventListener('cc:languagechange'",
  "ar.textContent = lang === 'ar' ? 'العربية' : 'Arabic'",
  "en.textContent = lang === 'ar' ? 'الإنجليزية' : 'English'",
  'customer_channel_admin.js?v=10.83.0-staging-admin-shortcut',
  'i18n.js?v=10.83.0-staging-admin-shortcut',
]) {
  if (!`${admin}\n${i18n}\n${html}`.includes(marker)) throw new Error(`Missing Arabic admin behavior: ${marker}`);
}

if (/الزبون Web/.test(i18n)) throw new Error('Mixed Arabic/English Customer Web label remains');
console.log('PASS v10.77 complete Arabic localization for Customer Web admin.');
