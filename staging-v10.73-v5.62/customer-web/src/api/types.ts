import type { L10n } from '../config/schema';

/** Wire shapes the customer frontend expects from the City Center backend. */

export interface ApiArea { id: string; name: L10n; deliveryFee: number; deliveryMinutes: number; enabled: boolean }
export interface ApiCategory { id: string; name: L10n; short: L10n; order: number; enabled: boolean; imageUrl?: string }
export interface ApiModifierOption { id: string; name: L10n; price: number; available: boolean }
export interface ApiModifierGroup {
  id: string; name: L10n; type: 'one' | 'many' | 'quota' | 'remove';
  required: boolean; max: number | null; options: ApiModifierOption[];
}
export interface ApiMenuItem {
  id: string; categoryId: string; name: L10n; description: L10n;
  price: number; tag: L10n | null; available: boolean; order: number;
  imageUrl?: string; thumbUrl?: string;
  modifierGroupIds: string[];
  removable: { id: string; name: L10n }[];
}
export interface ApiMenu {
  categories: ApiCategory[]; items: ApiMenuItem[]; modifierGroups: ApiModifierGroup[];
  /** Server clock — used for promo windows and opening hours. */
  serverTime: string;
}

export interface ApiAddress {
  id: string; label: L10n | string; street: string; landmark: string; phone: string; areaId: string;
}

/** A server-signed quote. The frontend never computes a trusted total. */
export interface ApiQuoteRequest {
  areaId: string;
  lines: { itemId: string; quantity: number; selections: { groupId: string; optionIds: string[]; counts?: Record<string, number> }[]; note?: string }[];
  promoCode?: string;
}
export interface ApiQuote {
  quoteId: string; subtotal: number; deliveryFee: number; discount: number; total: number;
  currency: 'IQD'; etaMinutes: number; expiresAt: string;
  /** Branch assignment is decided server-side. */
  branchId: string;
}

export interface ApiOrder {
  id: string; number: string; status: 'received' | 'preparing' | 'on-the-way' | 'delivered' | 'cancelled';
  placedAt: string; total: number; etaMinutes: number;
  lines: { name: L10n; quantity: number; total: number; notes: string[] }[];
}

export interface ApiSession { customerId: string; phone: string; token: string; expiresAt: string }
