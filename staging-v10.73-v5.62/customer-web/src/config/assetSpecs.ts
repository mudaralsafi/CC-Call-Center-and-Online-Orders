import type { L10n } from './schema';

/**
 * Upload rules per image slot. The admin interface shows these next to every upload
 * control, and rejects a file that misses the format or size budget.
 */
export interface AssetSpec {
  slot: string;
  label: L10n;
  /** Recommended pixel size of the desktop/retina asset. */
  width: number;
  height: number;
  aspect: string;
  /** Narrow-screen variant, when the crop differs meaningfully. */
  mobile?: { width: number; height: number };
  formats: string[];
  maxKB: number;
  /** How the image is cropped into the slot. */
  crop: 'cover' | 'contain';
  focalDefault: string;
  notes: L10n;
}

export const assetSpecs: AssetSpec[] = [
  { slot: 'home.hero', label: { ar: 'صورة رئيسية', en: 'Home hero' },
    width: 1290, height: 564, aspect: '860:376', mobile: { width: 780, height: 376 },
    formats: ['webp', 'jpg'], maxKB: 300, crop: 'cover', focalDefault: 'center',
    notes: { ar: 'قد تُقص الجوانب على الشاشات الضيقة — خلّي الطبق في الوسط. المقاسات للعرض الافتراضي.',
             en: 'Narrow screens may crop the sides — keep the dish centred. Sizes assume the default layout.' } },
  { slot: 'brand.logo', label: { ar: 'شعار', en: 'Logo' },
    width: 440, height: 132, aspect: 'free', formats: ['png', 'webp'], maxKB: 500,
    crop: 'contain', focalDefault: 'center',
    notes: { ar: 'PNG أو WebP شفاف. يمكن تعديل مقاس العرض من عناصر الصفحة.', en: 'Transparent PNG or WebP. Change its display size in Page elements.' } },
  { slot: 'category.tile', label: { ar: 'صورة القسم', en: 'Category tile' },
    width: 640, height: 384, aspect: '5:3', formats: ['webp', 'jpg'], maxKB: 180,
    crop: 'cover', focalDefault: 'center',
    notes: { ar: 'تظهر خلف لوحة الاسم في الأسفل — تجنّب النص في الزاوية.',
             en: 'Sits behind the name plate at the bottom — avoid detail in that corner.' } },
  { slot: 'item.photo', label: { ar: 'صورة الصنف', en: 'Item photo' },
    width: 1290, height: 588, aspect: '215:98', mobile: { width: 780, height: 392 },
    formats: ['webp', 'jpg'], maxKB: 220, crop: 'cover', focalDefault: 'center',
    notes: { ar: 'مقاس العرض الافتراضي 430×196؛ نسخة الموبايل 390×196 بدقة مضاعفة. تُقص أيضاً كمصغّرة مربعة 70 بكسل.',
             en: 'Default display: 430×196; mobile: 390×196 at 2×. Also cropped into a 70px square list thumbnail.' } },
  { slot: 'item.thumb', label: { ar: 'مصغّرة الصنف', en: 'Item thumbnail' },
    width: 210, height: 210, aspect: '1:1', formats: ['webp', 'jpg'], maxKB: 60,
    crop: 'cover', focalDefault: 'center',
    notes: { ar: 'اختيارية — إذا فُقدت تُقص من صورة الصنف.', en: 'Optional — falls back to a crop of the item photo.' } },
  { slot: 'promo.banner', label: { ar: 'بانر إعلاني', en: 'Promotional banner' },
    width: 1290, height: 660, aspect: '43:22', formats: ['webp', 'jpg'], maxKB: 300,
    crop: 'cover', focalDefault: 'center',
    notes: { ar: 'يقبل جدولة بداية ونهاية.', en: 'Supports start/end scheduling.' } },
];

export function assetSpec(slot: string): AssetSpec | undefined {
  const exact = assetSpecs.find((s) => s.slot === slot);
  if (exact) return exact;
  if (slot.startsWith('element.')) return {
    slot, label: { ar: 'صورة العنصر أو الرمز', en: 'Element image or icon' }, width: 256, height: 256,
    aspect: '1:1', formats: ['png', 'webp', 'jpg'], maxKB: 500, crop: 'contain', focalDefault: 'center',
    notes: { ar: 'للرموز استخدم صورة شفافة 256×256. للصور الكبيرة استخدم ضعف مقاس العرض المحدد للعنصر.', en: 'Use a transparent 256×256 image for icons. For larger pictures, upload at twice the configured display size.' },
  };
  if (slot.startsWith('item.') || slot === 'product.card') return assetSpecs.find((s) => s.slot === 'item.photo');
  if (slot.startsWith('category.')) return assetSpecs.find((s) => s.slot === 'category.tile');
  return undefined;
}
