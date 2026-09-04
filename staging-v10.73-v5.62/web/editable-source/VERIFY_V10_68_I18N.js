const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = __dirname;
const htmlSource = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const i18nSource = fs.readFileSync(path.join(root, 'i18n.js'), 'utf8');
const appSource = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

const sandbox = {
  console,
  localStorage: { getItem: () => 'ar', setItem: () => {} },
  document: { addEventListener: () => {}, dispatchEvent: () => {} },
  Element: class Element {},
  Text: class Text {},
  Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 },
  NodeFilter: { SHOW_ELEMENT: 1, SHOW_TEXT: 4 },
  MutationObserver: class MutationObserver { observe() {} disconnect() {} },
  CustomEvent: class CustomEvent {},
  setTimeout,
  clearTimeout
};
sandbox.window = {
  alert: () => {},
  confirm: () => true,
  renderLiveChip: () => {}
};
sandbox.window.window = sandbox.window;
vm.runInNewContext(i18nSource, sandbox, { filename: 'i18n.js' });

const t = sandbox.window.CCI18N.t;
function equal(actual, expected, label) {
  if (actual !== expected) throw new Error(`${label}\nExpected: ${expected}\nActual:   ${actual}`);
}
function contains(source, fragment, label) {
  if (!source.includes(fragment)) throw new Error(`${label}: missing ${fragment}`);
}
function noLatin(value, label, allow = []) {
  const cleaned = allow.reduce((text, token) => text.split(token).join(''), String(value));
  if (/[A-Za-z]{2}/.test(cleaned)) throw new Error(`${label}: Arabic output still contains English: ${value}`);
}

equal(t('BRANCHES'), 'الفروع', 'uppercase branch heading');
contains(htmlSource, 'STAGING v10.79.0', 'web release identity');
contains(htmlSource, 'data-admin-ui-version="10.79.0"', 'admin UI release identity');
equal(t('Automatic'), 'تلقائي', 'automatic mode');
equal(t('That reason already exists.'), 'هذا السبب موجود بالفعل.', 'reason validation');
equal(t('Order Rejection Reasons'), 'أسباب رفض الطلب', 'order rejection settings tab');
equal(t('Failed Delivery Reasons'), 'أسباب تعذر التوصيل', 'failed delivery settings tab');
equal(t('REVISION REQUIRES APPROVAL:'), 'التعديل يحتاج موافقة:', 'revision approval banner');
equal(t('Acknowledge Note'), 'تأكيد استلام الملاحظة', 'note acknowledgement action');
equal(t('Could not mark failed delivery.'), 'تعذر تسجيل حالة تعذر التوصيل.', 'failed delivery error');
equal(t('Enter 11 digits in the format 07XXXXXXXXX'), 'أدخل 11 رقماً بالصيغة 07XXXXXXXXX', 'phone guidance');

const unavailable = t('2 branches unavailable');
equal(unavailable, 'غير متاح في 2 من الفروع', 'branch availability count');
noLatin(unavailable, 'branch availability count');
const requiredModifier = t('A required modification is unavailable at Harithiya.');
noLatin(requiredModifier, 'required modifier message');
const auditNote = t('بركر item note: none -> "بدون بصل"');
noLatin(auditNote, 'revision audit note');

contains(i18nSource, 'const wholePhrase = new RegExp', 'word-safe fallback');
if (i18nSource.includes('out = out.split(k).join(AR[k])')) throw new Error('unsafe substring replacement is still present');
contains(i18nSource, "document.dispatchEvent(new CustomEvent('cc:languagechange'", 'language-change event');
contains(appSource, "document.addEventListener('cc:languagechange',rerenderForLanguageChange)", 'language rerender listener');
contains(appSource, "dashboardText('رفض الطلب','Reject Order')", 'Arabic reject action');
contains(appSource, "dashboardText('تعذر التوصيل','Failed Delivery')", 'Arabic failed-delivery action');
contains(appSource, "dashboardText('تأكيد استلام الملاحظة','Acknowledge Note')", 'Arabic acknowledgement action');

console.log('PASS v10.68 complete Arabic UI verification');
