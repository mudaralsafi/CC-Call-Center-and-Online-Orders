/**
 * The customization schema. Every visible string, colour, asset, toggle and order in the
 * customer website is described here and nowhere else.
 *
 * Rules the implementation relies on:
 *  - Every key is stable and machine-readable. Never identify an element by CSS selector
 *    or by its visible text.
 *  - Every user-visible string is an L10n pair: { ar, en }. Both are required.
 *  - Anything that can be hidden carries `enabled`; anything that can be reordered
 *    carries `order` (ascending, 1-based).
 *  - `status: 'not-in-approved-design'` marks a section the approved Claude design does
 *    not contain. It ships disabled, with a note, so the admin UI can show it honestly
 *    instead of pretending the screen exists.
 */

import type { QuickDesign } from './quickDesign';

export type Locale = 'ar' | 'en';

/** A translated string. Both languages are mandatory — see tests/i18n.spec.ts. */
export interface L10n { ar: string; en: string }

export interface AssetRef {
  /** Relative path under /public (e.g. "assets/logo.png") or an absolute https URL. */
  src: string;
  /** Optional narrow-screen variant, served below 431px. */
  srcMobile?: string;
  alt?: L10n;
  /** CSS object-position, e.g. "center", "50% 30%" — the focal point for crops. */
  focal?: string;
  fit?: 'cover' | 'contain';
  enabled?: boolean;
  source?: 'catalog' | 'admin';
}

export interface SectionConfig {
  key: string;
  enabled: boolean;
  /** 1-based. Only sections listed as orderable in CUSTOMIZATION-MAP.md re-flow. */
  order: number;
  status: 'live' | 'not-in-approved-design';
  note?: string;
  promotional?: boolean;
  orderable?: boolean;
  /** ISO 8601 or null. Promotional sections show only inside the window. */
  startAt?: string | null;
  endAt?: string | null;
  title?: L10n;
  /** For home.featured: which menu item the banner opens. */
  itemKey?: string;
}

export interface AreaConfig {
  key: string; name: L10n;
  /** Stable backend routing value. Display names may be translated independently. */
  routingKey?: string;
  primaryBranchId?: string;
  hasPublishedBoundary?: boolean;
  /** IQD. The frontend displays this; the backend remains the source of truth. */
  deliveryFee: number;
  deliveryMinutes: number;
  enabled: boolean; order: number;
}

export interface CategoryConfig {
  key: string; name: L10n; short: L10n;
  enabled: boolean; order: number;
  /** Asset slot key for the category tile. */
  image?: string;
}

export interface ModifierOptionConfig { key: string; name: L10n; price: number; enabled: boolean; repeatable?: boolean; maxQuantity?: number }

export interface ModifierGroupConfig {
  key: string; name: L10n;
  /** one = single required choice · many = paid add-ons with steppers · quota = pick N, repeats allowed */
  type: 'one' | 'many' | 'quota' | 'remove';
  required: boolean;
  min?: number;
  max: number | null;
  enabled: boolean;
  options: ModifierOptionConfig[];
}

export interface ItemConfig {
  key: string; category: string;
  /** Secure backend lookup key used when quoting and creating an order. */
  sku?: string;
  name: L10n; description: L10n;
  /** IQD, whole numbers. Display only — the backend quotes the trusted price. */
  price: number;
  tag: L10n | null;
  modifierGroups: string[];
  removable: { key: string; name: L10n }[];
  image?: string;
  enabled: boolean; order: number;
}

export interface ThemeConfig {
  colors: Record<string, string>;
  type: {
    headingFamily: string; bodyFamily: string;
    headingWeight: number; bodyWeight: number;
    headingLetterSpacing: string; baseSize: string; bodyLineHeight: number;
    scale: Record<string, string>;
  };
  radius: Record<string, string>;
  shadows: Record<string, string>;
  spacing: Record<string, string>;
  frame: { maxWidth: string; showSideRules: boolean };
}

export interface CCConfig {
  quickDesign?: QuickDesign;
  /** Stable visual element IDs; business data and callbacks cannot be replaced here. */
  elements?: Record<string, ElementConfig>;
  version: number;
  schemaVersion: number;
  updatedAt: string;
  locale: { default: Locale; available: Locale[]; forceWesternDigits: boolean };
  brand: { name: L10n; logo: string; logoWide: string; currency: L10n; accent: string };
  theme: ThemeConfig;
  features: Record<string, boolean>;
  ordering: {
    minOrder: number; freeDeliveryOver: number; addonMax: number;
    itemNoteMaxLength: number; orderNoteMaxLength: number;
    openingHours: { open: string; close: string };
    busyMessage: string;
  };
  payment: {
    methods: { key: string; label: L10n; enabled: boolean; note: L10n | null }[];
    promo: { key: string; code: string; percent: number; enabled: boolean; startAt: string | null; endAt: string | null };
  };
  sections: Record<string, SectionConfig>;
  assets: Record<string, AssetRef>;
  /** Overrides on top of src/i18n/{ar,en}.ts, keyed by the same translation keys. */
  copy: { ar: Record<string, string>; en: Record<string, string> };
  areas: AreaConfig[];
  categories: CategoryConfig[];
  modifierGroups: ModifierGroupConfig[];
  items: ItemConfig[];
  addressLabels: { key: string; name: L10n }[];
  upsellTabs: { key: string; name: L10n; category: string }[];
}

export interface ElementConfig {
  enabled?: boolean;
  style?: Record<string, string | number>;
  image?: AssetRef;
  text?: Partial<L10n>;
}
