// City Center ordering app — data models the UI expects.
// Prices are integers in IQD. Text is Arabic. IDs are strings (UUIDs from the backend).

export type ID = string;

export interface Category {
  id: ID;
  name: string;          // full name, section title, e.g. "كنتاكي سنتر"
  short: string;         // short name under the circle, e.g. "كنتاكي"
  imageUrl: string;      // square image for circle + homepage card
  sort: number;
  visible: boolean;
}

export interface ItemSize {
  label: 'صغير' | 'وسط' | 'كبير' | string;
  price: number;         // full price for this size
  modifierGroupIds?: ID[]; // size-specific add-ons (e.g. extra cheese price differs by size)
}

export interface MenuItem {
  id: ID;
  categoryId: ID;
  name: string;
  description: string;
  imageUrl?: string;     // falls back to the category image
  price: number;         // used when there are no sizes
  sizes?: ItemSize[];    // 2–3 sizes => ONE card listing all prices
  modifierGroupIds: ID[];
  removable?: string[];  // "بدون X" options, free
  isMeal?: boolean;      // shows "يشمل:" above the description
  spicy?: boolean;       // "حار" label
  vegetarian?: boolean;  // "نباتي" label
  tag?: string;          // custom ribbon, e.g. "جديد"
  inBestSellers?: boolean; inFamily?: boolean; inNew?: boolean; isWeeklyOffer?: boolean;
  visible: boolean;
  sort: number;
}

export type ModifierType = 'one' | 'many' | 'quota' | 'remove';
export interface ModifierOption { name: string; price: number; }
export interface ModifierGroup {
  id: ID;
  name: string;          // e.g. "الإضافات", "اختر نوعين"
  type: ModifierType;    // one = single required radio; many = paid add-ons with qty (max 10 each);
                         // quota = pick exactly `max` (repeats allowed); remove = "بدون" toggles
  required: boolean;
  max?: number;          // quota size
  options: ModifierOption[];
}

export interface DeliveryArea {
  id: ID;
  name: string;          // "حي الجامعة"
  fee: number;           // IQD
  etaMinutes: number;    // promised time
  zone?: GeoJSON.Polygon; // used to detect the area from the map pin
  active: boolean;
}

export interface Address {
  id: ID;
  label: 'البيت' | 'العمل' | 'أخرى';
  areaId: ID;
  street: string;        // required
  floor?: string;
  landmark?: string;
  lat: number; lng: number;
  phone: string;         // local format without +964, e.g. "770 123 4567"
}

export interface CartLine {
  itemId: ID;
  sizeLabel?: string;
  selections: Record<ID, number | Record<number, number> | number[]>; // per group: one=index, many/quota=index→qty, remove=indexes
  note?: string;         // ≤ 150 chars
  qty: number;
  unitPrice: number;     // computed: base/size price + paid options
}

export interface Order {
  id: ID;
  number: string;        // "CC-4474"
  createdAt: string;     // ISO
  status: 'received' | 'preparing' | 'on_the_way' | 'delivered' | 'cancelled';
  addressId: ID;
  areaId: ID;
  lines: (CartLine & { nameSnapshot: string; optionsSnapshot: string[] })[];
  kitchenNote?: string;  // ≤ 150 chars
  subtotal: number; deliveryFee: number; discount: number; total: number;
  promoCode?: string;
  payment: 'cash';
  deliveryTime: 'asap';
}

export interface Promotion {
  id: ID;
  kind: 'item_offer' | 'category_offer' | 'promo_code' | 'info';
  kicker: string;        // "عرض اليوم"
  title: string;         // "خصم 20% على كل البيتزا"
  subtitle?: string;
  imageUrl?: string;
  ctaLabel?: string;     // "اطلب الآن"
  targetCategoryId?: ID; targetItemId?: ID;
  code?: string;         // for promo_code
  theme: 'offer_red' | 'accent' | 'dark' | 'light';
  sort: number; active: boolean; startsAt?: string; endsAt?: string;
}

export interface PromoCode { code: string; percent: number; active: boolean; }

export interface Customer {
  id: ID;
  name: string;
  phone: string;
  email?: string;
  language: 'ar' | 'en';
  notifications: boolean;
}

export type ComplaintType = 'تأخير بالتوصيل' | 'الطلب ناقص أو غلط' | 'جودة الأكل' | 'تعامل السائق' | 'مشكلة بالتطبيق' | 'أخرى';
export interface Complaint {
  id: ID;
  reference: string;     // "CP-4821"
  type: ComplaintType;
  orderId?: ID;
  details: string;       // 10–500 chars
  photoUrl?: string;
  contactPhone: string;
  createdAt: string;
  status: 'open' | 'in_progress' | 'resolved';
}

export interface AppSettings {
  splash: { mode: 'image' | 'video' | 'plain'; imageUrl?: string; videoUrl?: string };
  welcomeSlides: { imageUrl: string; title: string; subtitle: string }[];
  minOrder: number;           // 0 = none
  freeDeliveryOver: number;   // 0 = never
  openingHours: { open: string; close: string };
  busyMessage?: string;
  whatsappNumber: string; callNumber: string;
  cardPaymentEnabled: false;  // shown as "قريباً"
  scheduledOrdersEnabled: false;
}
