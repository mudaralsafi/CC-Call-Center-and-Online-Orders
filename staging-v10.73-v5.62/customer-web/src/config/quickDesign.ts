import approvedDefaults from './quick-design-defaults.json';
import type { CCConfig } from './schema';

type QuickDefaults = typeof approvedDefaults;

export interface QuickDesign {
  home: QuickDefaults['home'];
  coupon: QuickDefaults['coupon'];
  promo: { codes: { code: string; percent: number; min: number; on: boolean }[] };
  upsell: QuickDefaults['upsell'];
  hours: Omit<QuickDefaults['hours'], 'off'> & { off: number[] };
  payment: QuickDefaults['payment'];
  account: QuickDefaults['account'];
  contact: QuickDefaults['contact'];
  complaints: QuickDefaults['complaints'];
  splash: QuickDefaults['splash'];
  legal: QuickDefaults['legal'];
  cart: { freeDeliveryOver: number; minOrder: number; busyMessage: string };
}

export interface QuickSettings extends Omit<QuickDesign, 'cart'> {
  brand: QuickDefaults['brand'];
  features: QuickDefaults['features'];
  ordering: QuickDefaults['ordering'];
  copy: QuickDefaults['copy'];
}

const copyKeys = {
  offersTitle: 'home.offers',
  catsTitle: 'home.chooseCategory',
  menuSearchPh: 'copy.searchPlaceholder',
  checkoutLabel: 'cart.checkoutButton',
  welcomeSignin: 'auth.signIn',
  welcomeGuest: 'home.continueAsGuest',
  emptyCartTitle: 'copy.emptyCartTitle',
  emptyCartBody: 'copy.emptyCartBody',
  itemNotesTitle: 'copy.itemNotesTitle',
  itemNotesHint: 'copy.itemNotesHint',
  noResults: 'copy.noResults',
  outsideZone: 'copy.outsideZone',
  promoTitle: 'copy.promoTitle',
  promoPlaceholder: 'copy.promoPlaceholder',
} satisfies Record<keyof QuickDefaults['copy'], string>;

export function quickSettings(config: CCConfig): QuickSettings {
  const { brand, features, ordering, copy, home, coupon, promo, upsell, hours, payment, account, contact, complaints, splash, legal } = structuredClone(approvedDefaults);
  const design = config.quickDesign;
  return {
    ...design,
    brand: {
      name: config.brand.name.ar || brand.name,
      accent: config.brand.accent,
      logo: config.assets['brand.logo']?.src ?? (config.brand.logo === 'assets/logo-tight.png' ? '' : config.brand.logo),
    },
    features: {
      ...features,
      poster: config.features.poster ?? config.sections['home.poster']?.enabled ?? features.poster,
      upsell: config.features.upsell ?? features.upsell,
      promoCodes: config.features.promoCodes ?? features.promoCodes,
      savedAddresses: config.features.savedAddresses ?? features.savedAddresses,
      guestCheckout: config.features.guestBrowse ?? features.guestCheckout,
    },
    copy: {
      ...copy,
      ...Object.fromEntries(Object.entries(copyKeys).flatMap(([key, dictionaryKey]) =>
        config.copy.ar[dictionaryKey] === undefined ? [] : [[key, config.copy.ar[dictionaryKey]]])),
    },
    home: design?.home ?? { ...home, offers: [], rows: [], codeSlide: false },
    coupon: design?.coupon ?? {
      ...coupon, on: false, code: config.payment.promo.code || '', percent: config.payment.promo.percent || 0,
      details: '', minOrder: 0,
    },
    promo: design?.promo ?? promo,
    upsell: design?.upsell ?? { ...upsell, rules: '' },
    hours: design?.hours ?? hours,
    payment: design?.payment ?? payment,
    account: design?.account ?? account,
    contact: design?.contact ?? { ...contact, phone: '' },
    complaints: design?.complaints ?? complaints,
    splash: design?.splash ?? splash,
    legal: design?.legal ?? legal,
    ordering: {
      ...ordering,
      addonMax: config.ordering.addonMax,
      itemNoteMaxLength: config.ordering.itemNoteMaxLength,
      orderNoteMaxLength: config.ordering.orderNoteMaxLength,
      minOrder: design?.cart.minOrder ?? config.ordering.minOrder,
      freeDeliveryOver: design?.cart.freeDeliveryOver ?? config.ordering.freeDeliveryOver,
      busyMessage: design?.cart.busyMessage ?? ordering.busyMessage,
    },
  };
}

export function applyQuickSettings(config: CCConfig, settings: QuickSettings): CCConfig {
  const { brand, copy, features, ordering, ...design } = settings;
  const assets = { ...config.assets };
  if (brand.logo) assets['brand.logo'] = { ...assets['brand.logo'], src: brand.logo, source: 'admin', enabled: true };
  else delete assets['brand.logo'];
  return {
    ...config,
    brand: { ...config.brand, name: { ...config.brand.name, ar: brand.name }, accent: brand.accent,
      logo: brand.logo || 'assets/logo-tight.png' },
    assets,
    copy: { ...config.copy, ar: {
      ...config.copy.ar,
      ...Object.fromEntries(Object.entries(copyKeys).map(([key, dictionaryKey]) => [dictionaryKey, copy[key as keyof typeof copy]])),
    } },
    features: { ...config.features, poster: features.poster, upsell: features.upsell,
      promoCodes: features.promoCodes, savedAddresses: features.savedAddresses, guestBrowse: features.guestCheckout },
    ordering: { ...config.ordering, addonMax: ordering.addonMax, itemNoteMaxLength: ordering.itemNoteMaxLength,
      orderNoteMaxLength: ordering.orderNoteMaxLength },
    quickDesign: { ...design, cart: { minOrder: ordering.minOrder, freeDeliveryOver: ordering.freeDeliveryOver, busyMessage: ordering.busyMessage } },
  };
}

export function validateQuickField(path: string, value: string, badInput = false): string {
  if (badInput) return 'اكتب رقماً صالحاً.';
  if (/^complaints\.types\.\d+$/.test(path) && (!value.trim() || value.trim().length > 80)) return 'اكتب اسم النوع بحد أقصى ٨٠ حرفاً.';
  if (path.endsWith('.percent') && (value === '' || Number(value) < 0 || Number(value) > 100)) return 'اكتب نسبة بين ٠ و١٠٠.';
  if (path === 'splash.sec' && (value === '' || Number(value) < 1 || Number(value) > 5)) return 'اكتب مدة بين ثانية و٥ ثوانٍ.';
  if ((/^ordering\.(?:minOrder|freeDeliveryOver|addonMax|itemNoteMaxLength|orderNoteMaxLength)$/.test(path)
      || /^(?:coupon\.minOrder|promo\.codes\.\d+\.min)$/.test(path)) &&
      (value === '' || !Number.isSafeInteger(Number(value)) || Number(value) < 0)) return 'اكتب رقماً صحيحاً يساوي صفراً أو أكثر.';
  if (/^(?:coupon|promo\.codes\.\d+)\.code$/.test(path) && !/^[A-Z0-9_-]{1,40}$/i.test(value.trim())) {
    return 'اكتب رمزاً من حروف إنجليزية أو أرقام.';
  }
  return '';
}
