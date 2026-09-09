import type { L10n } from '../config/schema';

/**
 * The admin interface is generated from this registry — not hand-wired per control.
 * Every entry names a stable config path (see admin/lib/path.ts for the syntax). No CSS
 * selector and no visible string is ever used as an identifier, so editing copy can never
 * break the admin.
 */
export type FieldKind =
  | 'l10n-text' | 'l10n-textarea' | 'text' | 'number' | 'money' | 'toggle'
  | 'order' | 'color' | 'font' | 'length' | 'asset' | 'schedule' | 'select';

export interface Field {
  path: string;
  kind: FieldKind;
  label: L10n;
  help?: L10n;
  options?: { value: string; label: L10n }[];
  /** For asset fields: which spec in assetSpecs.ts describes the upload. */
  slot?: string;
  min?: number;
  max?: number;
  step?: number;
}

export interface AdminGroup {
  id: string;
  label: L10n;
  /** Which customer page this group controls — shown in the sidebar. */
  page: L10n;
  fields: Field[];
  /** A list editor instead of flat fields. */
  list?: 'items' | 'categories' | 'areas' | 'modifierGroups' | 'sections' | 'copy';
}

const L = (ar: string, en: string): L10n => ({ ar, en });

export const adminGroups: AdminGroup[] = [
  {
    id: 'brand', label: L('العلامة', 'Brand'), page: L('كل الصفحات', 'All pages'),
    fields: [
      { path: 'brand.name', kind: 'l10n-text', label: L('اسم المطعم', 'Restaurant name') },
      { path: 'brand.accent', kind: 'color', label: L('اللون الأساسي', 'Accent colour'),
        help: L('يستخدم للأزرار الرئيسية والبوستر والشرائط.', 'Used for primary buttons, the poster and badges.') },
      { path: 'brand.currency', kind: 'l10n-text', label: L('رمز العملة', 'Currency symbol') },
      { path: 'brand.logo', kind: 'asset', slot: 'brand.logo', label: L('الشعار', 'Logo') },
      { path: 'locale.default', kind: 'select', label: L('اللغة الافتراضية', 'Default language'),
        options: [{ value: 'ar', label: L('العربية', 'Arabic') }, { value: 'en', label: L('الإنجليزية', 'English') }] },
    ],
  },
  {
    id: 'theme', label: L('الألوان والخطوط', 'Colours & type'), page: L('كل الصفحات', 'All pages'),
    fields: [
      { path: 'theme.colors.bg', kind: 'color', label: L('خلفية الصفحة', 'Page background') },
      { path: 'theme.colors.surface', kind: 'color', label: L('خلفية البطاقات', 'Card background') },
      { path: 'theme.colors.ink', kind: 'color', label: L('لون النص', 'Text colour') },
      { path: 'theme.colors.divider', kind: 'color', label: L('لون الفواصل', 'Divider colour') },
      { path: 'theme.colors.mutedText', kind: 'color', label: L('نص ثانوي', 'Secondary text') },
      { path: 'theme.type.headingFamily', kind: 'font', label: L('خط العناوين', 'Heading font') },
      { path: 'theme.type.bodyFamily', kind: 'font', label: L('خط النصوص', 'Body font') },
      { path: 'theme.type.headingWeight', kind: 'number', label: L('وزن العناوين', 'Heading weight'), min: 400, max: 900, step: 100 },
      { path: 'theme.type.baseSize', kind: 'length', label: L('حجم النص الأساسي', 'Base text size') },
      { path: 'theme.type.bodyLineHeight', kind: 'number', label: L('تباعد الأسطر', 'Line height'), min: 1, max: 2.4, step: 0.05 },
      { path: 'theme.type.headingLetterSpacing', kind: 'length', label: L('تباعد الحروف', 'Letter spacing'),
        help: L('اتركه 0 للعربية — القيم السالبة تفصل الحروف.', 'Keep at 0 for Arabic — negative values break letter joins.') },
      { path: 'theme.radius.md', kind: 'length', label: L('استدارة الحواف', 'Corner radius') },
      { path: 'theme.shadows.md', kind: 'text', label: L('الظل', 'Shadow') },
      { path: 'theme.spacing.screenPadding', kind: 'length', label: L('هامش الشاشة', 'Screen padding') },
      { path: 'theme.spacing.sectionGap', kind: 'length', label: L('المسافة بين الأقسام', 'Section gap') },
      { path: 'theme.spacing.ruleWeight', kind: 'length', label: L('سماكة الخط الفاصل', 'Rule weight') },
      { path: 'theme.frame.maxWidth', kind: 'length', label: L('أقصى عرض للإطار', 'Max frame width') },
    ],
  },
  { id: 'sections', label: L('الأقسام والترتيب', 'Sections & order'), page: L('كل الصفحات', 'All pages'), list: 'sections', fields: [] },
  {
    id: 'home', label: L('الصفحة الرئيسية', 'Home page'), page: L('الرئيسية', 'Home'),
    fields: [
      { path: 'sections["home.poster"].enabled', kind: 'toggle', label: L('إظهار البوستر', 'Show poster') },
      { path: 'sections["home.poster"].order', kind: 'order', label: L('ترتيب البوستر', 'Poster order') },
      { path: 'sections["home.poster"].startAt', kind: 'schedule', label: L('بداية عرض البوستر', 'Poster starts') },
      { path: 'sections["home.poster"].endAt', kind: 'schedule', label: L('نهاية عرض البوستر', 'Poster ends') },
      { path: 'sections["home.featured"].enabled', kind: 'toggle', label: L('إظهار البانر المميز', 'Show featured banner') },
      { path: 'sections["home.featured"].order', kind: 'order', label: L('ترتيب البانر', 'Banner order') },
      { path: 'sections["home.featured"].itemKey', kind: 'text', label: L('الصنف المرتبط بالبانر', 'Banner links to item key') },
      { path: 'assets["home.hero"]', kind: 'asset', slot: 'home.hero', label: L('الصورة الرئيسية', 'Hero image') },
      { path: 'sections["home.search"].enabled', kind: 'toggle', label: L('إظهار البحث', 'Show search') },
      { path: 'sections["home.search"].order', kind: 'order', label: L('ترتيب البحث', 'Search order') },
      { path: 'sections["home.categoryNav"].enabled', kind: 'toggle', label: L('إظهار شريط الأقسام', 'Show category strip') },
      { path: 'sections["home.categoryNav"].order', kind: 'order', label: L('ترتيب شريط الأقسام', 'Category strip order') },
      { path: 'sections.cartBar.enabled', kind: 'toggle', label: L('شريط السلة العائم', 'Floating cart bar') },
      { path: 'sections.bottomNav.enabled', kind: 'toggle', label: L('شريط التنقل السفلي', 'Bottom navigation') },
    ],
  },
  {
    id: 'ordering', label: L('قواعد الطلب', 'Ordering rules'), page: L('السلة وإتمام الطلب', 'Cart & checkout'),
    fields: [
      { path: 'ordering.minOrder', kind: 'money', label: L('الحد الأدنى للطلب', 'Minimum order') },
      { path: 'ordering.freeDeliveryOver', kind: 'money', label: L('توصيل مجاني فوق', 'Free delivery over') },
      { path: 'ordering.addonMax', kind: 'number', label: L('أقصى كمية للإضافة', 'Max add-on quantity'), min: 1, max: 50 },
      { path: 'ordering.itemNoteMaxLength', kind: 'number', label: L('طول ملاحظة الصنف', 'Item note length'), min: 40, max: 400 },
      { path: 'ordering.orderNoteMaxLength', kind: 'number', label: L('طول ملاحظة الطلب', 'Order note length'), min: 40, max: 400 },
      { path: 'ordering.openingHours.open', kind: 'text', label: L('وقت الافتتاح', 'Opens') },
      { path: 'ordering.openingHours.close', kind: 'text', label: L('وقت الإغلاق', 'Closes') },
      { path: 'ordering.busyMessage', kind: 'text', label: L('رسالة الضغط', 'Busy message') },
      { path: 'payment.promo.code', kind: 'text', label: L('كود الخصم', 'Promo code') },
      { path: 'payment.promo.percent', kind: 'number', label: L('نسبة الخصم %', 'Discount %'), min: 0, max: 90 },
      { path: 'payment.promo.enabled', kind: 'toggle', label: L('تشغيل الخصم', 'Promo enabled') },
      { path: 'payment.promo.startAt', kind: 'schedule', label: L('بداية الخصم', 'Promo starts') },
      { path: 'payment.promo.endAt', kind: 'schedule', label: L('نهاية الخصم', 'Promo ends') },
      { path: 'payment.methods.0.enabled', kind: 'toggle', label: L('الدفع نقداً', 'Cash on delivery') },
      { path: 'payment.methods.1.enabled', kind: 'toggle', label: L('الدفع بالبطاقة', 'Card payment') },
    ],
  },
  {
    id: 'features', label: L('المزايا', 'Feature switches'), page: L('كل الصفحات', 'All pages'),
    fields: [
      { path: 'features.delivery', kind: 'toggle', label: L('التوصيل', 'Delivery') },
      { path: 'features.pickup', kind: 'toggle', label: L('الاستلام من المطعم', 'Pickup') },
      { path: 'features.curbside', kind: 'toggle', label: L('الاستلام من السيارة', 'Curbside') },
      { path: 'features.search', kind: 'toggle', label: L('البحث', 'Search') },
      { path: 'features.poster', kind: 'toggle', label: L('البوستر', 'Poster') },
      { path: 'features.featuredBanner', kind: 'toggle', label: L('البانر المميز', 'Featured banner') },
      { path: 'features.upsell', kind: 'toggle', label: L('أكمل وجبتك', 'Upsell strip') },
      { path: 'features.promoCodes', kind: 'toggle', label: L('أكواد الخصم', 'Promo codes') },
      { path: 'features.scheduledOrders', kind: 'toggle', label: L('الطلبات المجدولة', 'Scheduled orders') },
      { path: 'features.cardPayment', kind: 'toggle', label: L('الدفع بالبطاقة', 'Card payment') },
      { path: 'features.tipping', kind: 'toggle', label: L('البخشيش', 'Tipping') },
      { path: 'features.loyalty', kind: 'toggle', label: L('الولاء', 'Loyalty') },
      { path: 'features.orderTracking', kind: 'toggle', label: L('تتبع الطلب', 'Order tracking') },
      { path: 'features.guestCheckout', kind: 'toggle', label: L('الطلب بدون حساب', 'Guest checkout') },
      { path: 'features.kitchenNotes', kind: 'toggle', label: L('ملاحظات المطبخ', 'Kitchen notes') },
      { path: 'features.savedAddresses', kind: 'toggle', label: L('العناوين المحفوظة', 'Saved addresses') },
    ],
  },
  { id: 'copy', label: L('النصوص', 'Copy'), page: L('كل الصفحات', 'All pages'), list: 'copy', fields: [] },
  { id: 'menu', label: L('قائمة الطعام', 'Menu items'), page: L('الرئيسية وصفحة الصنف', 'Home & item page'), list: 'items', fields: [] },
  { id: 'categories', label: L('الأقسام', 'Categories'), page: L('الرئيسية والأقسام', 'Home & categories'), list: 'categories', fields: [] },
];

export const FONT_OPTIONS = [
  "'Noto Kufi Arabic', system-ui, sans-serif",
  "'IBM Plex Sans Arabic', system-ui, sans-serif",
  "'Cairo', system-ui, sans-serif",
  "'Tajawal', system-ui, sans-serif",
];

export const COLOR_SWATCHES = ['#ec3013', '#201e1d', '#f3f2f2', '#ffffff', '#c1121f', '#15803d'];
