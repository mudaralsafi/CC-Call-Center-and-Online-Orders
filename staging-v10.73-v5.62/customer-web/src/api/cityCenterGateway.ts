import { defaultConfig } from '../config/defaultConfig';
import type {
  AssetRef,
  CCConfig,
  CategoryConfig,
  ItemConfig,
  L10n,
  ModifierGroupConfig,
} from '../config/schema';

type JsonObject = Record<string, any>;

interface RuntimeConfig {
  environment?: string;
  supabaseUrl?: string;
  publishableKey?: string;
  publicApi?: string;
  customerApi?: string;
  adminApi?: string;
  staffApi?: string;
}

declare global {
  interface Window { CC_CONFIG?: RuntimeConfig }
}

export interface CustomerSession {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  expires_at?: number;
  token_type?: string;
  user?: { id?: string; email?: string; phone?: string };
}

export interface CustomerProfile {
  id: string;
  phone: string;
  firstName: string;
  lastName: string;
  vip: boolean;
  canOrder: boolean;
  birthDate?: string | null;
  contactEmail?: string | null;
  gender?: 'male' | 'female' | null;
}

export interface CustomerAddress {
  id: string;
  label: string;
  city: string;
  area: string;
  street: string;
  details: string;
  latitude?: number | null;
  longitude?: number | null;
  hasMapPin?: boolean;
}

export interface DeliveryPin { latitude: number; longitude: number }
export interface DeliveryMapArea { routingKey: string; nameAr: string; nameEn: string; deliveryFee: number; baseEta: number }
export type DeliveryLocation = { status: 'matched'; area: DeliveryMapArea } | { status: 'outside' | 'overlap' };
export type ConfirmedDeliveryPin = DeliveryPin & { routingKey: string };

export interface TrustedQuote {
  serviceType: 'delivery' | 'pickup';
  items: JsonObject[];
  addressId: string | null;
  branchId: string | null;
  branch: string;
  area: string;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  promoCode: string;
  finalTotal: number;
  eta: number;
  providerId: string | null;
  providerCode: string;
  provider: string;
}

export type OrderDeliveryAddress = { street: string; area: string; phone: string };
export type CustomerHistoryCursor = { at: string; source: number; id: string };

export interface CustomerOrder {
  orderNo: string | number;
  status: string;
  serviceType?: string;
  branch?: string;
  branchId?: string;
  eta?: number | null;
  expectedAt?: string | null;
  deliveryDelayed?: boolean;
  stateUpdatedAt?: string | null;
  address?: OrderDeliveryAddress;
  finalTotal?: number;
  subtotal?: number;
  deliveryFee?: number;
  discount?: number;
  total?: number;
  createdAt?: string;
  acceptedAt?: string | null;
  dispatchedAt?: string | null;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
  historyPosition?: CustomerHistoryCursor;
  items?: JsonObject[];
  confirmedItems?: JsonObject[];
}

const SESSION_KEY = 'cc.customer.session.v1';
const ADMIN_TOKEN_KEY = 'cc.customer.admin.token.v1';
let bootstrapPromise: Promise<JsonObject> | null = null;

function runtime(): Required<RuntimeConfig> {
  const c = window.CC_CONFIG ?? {};
  const supabaseUrl = String(c.supabaseUrl ?? '').replace(/\/$/, '');
  return {
    environment: String(c.environment ?? 'staging'),
    supabaseUrl,
    publishableKey: String(c.publishableKey ?? ''),
    publicApi: String(c.publicApi ?? (supabaseUrl ? supabaseUrl + '/functions/v1/city-center-customer-public-api' : '')),
    customerApi: String(c.customerApi ?? (supabaseUrl ? supabaseUrl + '/functions/v1/city-center-customer-api' : '')),
    adminApi: String(c.adminApi ?? (supabaseUrl ? supabaseUrl + '/functions/v1/city-center-customer-admin-api' : '')),
    staffApi: String(c.staffApi ?? (supabaseUrl ? supabaseUrl + '/functions/v1/city-center-live-api-v3' : '')),
  };
}

export class CustomerRequestError extends Error {
  constructor(message: string, public status: number, public code = '') { super(message); }
}
async function responseJson(response: Response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new CustomerRequestError(String(body?.error || body?.message || body?.msg || `Request failed (${response.status})`),
    response.status, String(body?.error_code || ''));
  return body;
}

function publicHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const c = runtime();
  return { apikey: c.publishableKey, ...extra };
}

export async function getBootstrap(force = false): Promise<JsonObject> {
  if (force) bootstrapPromise = null;
  if (!bootstrapPromise) {
    const c = runtime();
    bootstrapPromise = fetch(c.publicApi, { headers: publicHeaders(), cache: 'no-store' })
      .then(responseJson)
      .catch((error) => { bootstrapPromise = null; throw error; });
  }
  return bootstrapPromise;
}

export async function getOrderingAvailability(signal: AbortSignal): Promise<boolean> {
  const url = runtime().publicApi.replace(/\/$/, '').replace(/\/bootstrap$/, '');
  if (!url) return true;
  const response = await fetch(`${url}/ordering-status`, { headers: publicHeaders(), cache: 'no-store', signal });
  const status = await responseJson(response);
  if (typeof status.acceptingOrders !== 'boolean') throw new Error('Invalid ordering status');
  return status.acceptingOrders;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function mergeObjects<T>(base: T, overlay: unknown): T {
  if (!overlay || typeof overlay !== 'object' || Array.isArray(overlay)) return clone(base);
  const out: JsonObject = clone(base) as JsonObject;
  for (const [key, value] of Object.entries(overlay as JsonObject)) {
    if (value && typeof value === 'object' && !Array.isArray(value)
      && out[key] && typeof out[key] === 'object' && !Array.isArray(out[key])) {
      out[key] = mergeObjects(out[key], value);
    } else {
      out[key] = clone(value);
    }
  }
  return out as T;
}

function designOverrides(values: object, defaults: object): JsonObject {
  const baseline = defaults as JsonObject;
  const entries: [string, unknown][] = [];
  for (const [key, value] of Object.entries(values)) {
    if (!Object.prototype.hasOwnProperty.call(baseline, key)) {
      entries.push([key, value]);
      continue;
    }
    const original = baseline[key];
    if (value && original && typeof value === 'object' && typeof original === 'object'
      && !Array.isArray(value) && !Array.isArray(original)) {
      const nested = designOverrides(value, original);
      if (Object.keys(nested).length) entries.push([key, nested]);
    } else if (JSON.stringify(value) !== JSON.stringify(original)) {
      entries.push([key, value]);
    }
  }
  return Object.fromEntries(entries);
}

function storedDesign(config: CCConfig) {
  const { brand, theme, locale, copy, elements, ordering, features, sections, assets, quickDesign } = config;
  return {
    schemaVersion: config.schemaVersion,
    version: config.version,
    brand: designOverrides(brand, defaultConfig.brand),
    theme: designOverrides(theme, defaultConfig.theme),
    locale: designOverrides(locale, defaultConfig.locale),
    copy: designOverrides(copy, defaultConfig.copy),
    elements,
    quickDesign,
    ordering: designOverrides({
      addonMax: ordering.addonMax,
      itemNoteMaxLength: ordering.itemNoteMaxLength,
      orderNoteMaxLength: ordering.orderNoteMaxLength,
    }, defaultConfig.ordering),
    features: designOverrides(features, {
      ...defaultConfig.features, scheduledOrders: features.scheduledOrders, cardPayment: features.cardPayment,
    }),
    sections: Object.fromEntries(Object.entries(sections).flatMap(([key, section]) => {
      const { enabled, order, startAt, endAt, title, itemKey } = section;
      const changes = designOverrides({ enabled, order, startAt, endAt, title, itemKey }, defaultConfig.sections[key] || {});
      return Object.values(changes).some((value) => value !== undefined) ? [[key, changes]] : [];
    })),
    assets: Object.fromEntries(Object.entries(assets).filter(([key, asset]) => asset.source !== 'catalog'
      && Object.keys(designOverrides(asset, defaultConfig.assets[key] || {})).length > 0)),
    // Retain the API's schema-v1 collections. The storefront fetches current catalog data separately.
    items: [], categories: [], modifierGroups: [], areas: [],
  };
}

const l10n = (row: JsonObject, ar = 'name_ar', en = 'name_en'): L10n => ({
  ar: String(row?.[ar] || row?.[en] || ''),
  en: String(row?.[en] || row?.[ar] || ''),
});

function assetRef(src: unknown, alt: L10n): AssetRef | null {
  const value = String(src || '').trim();
  return value ? { src: value, alt, focal: 'center' } : null;
}

function homeCardAsset(cards: JsonObject[], type: string, value: string, locale: 'ar' | 'en' = 'ar') {
  const card = cards.find((row) => String(row?.target_type) === type && String(row?.target_value) === value);
  if (!card) return '';
  return String(card[`image_url_${locale}`] || card.image_url || card.image_url_ar || card.image_url_en || '');
}

function modifierType(group: JsonObject, options: JsonObject[]): ModifierGroupConfig['type'] {
  if (String(group.selection_type).toLowerCase() === 'single' || Number(group.max_select) === 1) return 'one';
  const names = [group.name_ar, group.name_en, ...options.map((option) => option.name_ar)].join(' ').toLowerCase();
  if (options.length > 0 && options.every((option) => Number(option.price_delta || 0) === 0)
    && options.every((option) => option.repeatable !== true)
    && /(بدون|remove|without|no )/.test(names)) return 'remove';
  if (Number(group.min_select || 0) > 0 && Number(group.max_select || 0) > 1) return 'quota';
  return 'many';
}

function mapBackendContent(base: CCConfig, payload: JsonObject): CCConfig {
  const config = clone(base);
  const cards: JsonObject[] = Array.isArray(payload.homeCards) ? payload.homeCards : [];
  const assets: Record<string, AssetRef> = { ...config.assets };
  const categoryRows: JsonObject[] = Array.isArray(payload.categories) ? payload.categories : [];
  const itemRows: JsonObject[] = Array.isArray(payload.items) ? payload.items : [];
  const groupRows: JsonObject[] = Array.isArray(payload.modifierGroups) ? payload.modifierGroups : [];
  const optionRows: JsonObject[] = Array.isArray(payload.modifierOptions) ? payload.modifierOptions : [];
  const unavailable: JsonObject[] = Array.isArray(payload.unavailable) ? payload.unavailable : [];
  const unavailableEverywhere = new Set<string>();
  for (const item of itemRows) {
    const disabledAt = unavailable.filter((row) => String(row.item_id) === String(item.id) && row.available === false);
    if (disabledAt.length > 0 && payload.branches?.length && disabledAt.length >= payload.branches.length) {
      unavailableEverywhere.add(String(item.id));
    }
  }

  const categories: CategoryConfig[] = categoryRows.map((row, index) => {
    const key = String(row.id);
    const name = l10n(row);
    const slot = `category.${key}`;
    const asset = assetRef(row.image_url || homeCardAsset(cards, 'category', key), name);
    if (asset && (!Object.prototype.hasOwnProperty.call(assets, slot) || assets[slot].source === 'catalog')) assets[slot] = { ...asset, source: 'catalog' };
    return { key, name, short: name, enabled: true, order: Number(row.sort_order ?? index + 1), image: slot };
  });

  const optionsByGroup = new Map<string, JsonObject[]>();
  for (const option of optionRows) {
    const key = String(option.group_id || '');
    const list = optionsByGroup.get(key) || [];
    list.push(option);
    optionsByGroup.set(key, list);
  }
  const groups: ModifierGroupConfig[] = groupRows.map((row) => {
    const rawOptions = (optionsByGroup.get(String(row.id)) || [])
      .slice().sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
    return {
      key: String(row.id),
      name: l10n(row),
      type: modifierType(row, rawOptions),
      required: Boolean(row.required) || Number(row.min_select || 0) > 0,
      min: Number(row.min_select || 0),
      max: Number(row.max_select || 0) || null,
      enabled: true,
      options: rawOptions.map((option) => ({
        key: String(option.id), name: l10n(option), price: Number(option.price_delta || 0), enabled: true,
        repeatable: option.repeatable === true,
        maxQuantity: option.repeatable === true
          ? Math.max(1, Math.min(99, Number(option.max_quantity) || 1))
          : option.repeatable === false ? 1 : undefined,
      })),
    };
  });
  const groupsByItem = new Map<string, string[]>();
  for (const group of groupRows.slice().sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0))) {
    const itemId = String(group.item_id || '');
    const list = groupsByItem.get(itemId) || [];
    list.push(String(group.id));
    groupsByItem.set(itemId, list);
  }

  const items: ItemConfig[] = itemRows.map((row, index) => {
    const key = String(row.id);
    const name = l10n(row);
    const slot = `item.${key}`;
    const asset = assetRef(row.image_url || homeCardAsset(cards, 'item', key), name);
    if (asset && (!Object.prototype.hasOwnProperty.call(assets, slot) || assets[slot].source === 'catalog')) assets[slot] = { ...asset, source: 'catalog' };
    return {
      key,
      sku: String(row.sku || key),
      category: String(row.category_id || ''),
      name,
      description: l10n(row, 'description_ar', 'description_en'),
      price: Number(row.price || 0),
      tag: null,
      modifierGroups: groupsByItem.get(key) || [],
      removable: [],
      image: slot,
      enabled: !unavailableEverywhere.has(key),
      order: Number(row.sort_order ?? index + 1),
    };
  });

  const areaRows: JsonObject[] = Array.isArray(payload.areas) ? payload.areas : [];
  config.areas = areaRows.filter((row) => row.active !== false).map((row, index) => ({
    key: String(row.id),
    routingKey: String(row.area || row.name_en || row.name_ar || ''),
    primaryBranchId: row.primary_branch_id ? String(row.primary_branch_id) : undefined,
    hasPublishedBoundary: row.has_published_boundary === true,
    name: l10n(row),
    deliveryFee: Number(row.delivery_fee || 0),
    deliveryMinutes: Number(row.base_eta_minutes || 0),
    enabled: row.active !== false,
    order: index + 1,
  }));
  config.categories = categories;
  config.items = items;
  config.modifierGroups = groups;
  config.assets = assets;

  const settings = payload.settings || {};
  // Business values always come from the channel. Presentation overrides survive reloads.
  if (!config.brand.name.ar && !config.brand.name.en) config.brand.name = l10n(settings);
  config.ordering.minOrder = Math.max(Number(settings.default_min_order ?? 0), config.quickDesign?.cart.minOrder ?? 0);
  config.features.delivery = config.features.delivery !== false && (Array.isArray(payload.services) ? payload.services.includes('delivery') : true);
  config.features.pickup = config.features.pickup === true && Array.isArray(payload.services) && payload.services.includes('pickup');
  config.features.scheduledOrders = Boolean(settings.allow_scheduled_orders);
  config.features.cardPayment = Array.isArray(payload.paymentMethods) && payload.paymentMethods.includes('card');
  config.features.notificationsAvailable = payload.notificationsAvailable === true;
  const promotion = Array.isArray(payload.promotions) ? payload.promotions.find((row: JsonObject) => row.active !== false) : null;
  if (promotion) {
    config.payment.promo.enabled = config.payment.promo.enabled !== false;
    config.payment.promo.code = String(promotion.code || '');
    config.payment.promo.percent = Number(promotion.discount_value || promotion.percent || 0);
  } else {
    const hasWebsitePromo = Boolean(config.quickDesign?.promo.codes.some((code) => code.on) ||
      (config.quickDesign?.coupon.code && config.quickDesign.coupon.percent > 0));
    config.payment.promo.enabled = hasWebsitePromo;
  }
  // The appearance editor never publishes invented fees, promotions or prices.
  config.ordering.freeDeliveryOver = config.quickDesign?.cart.freeDeliveryOver ?? 0;
  config.updatedAt = String(payload.generatedAt || new Date().toISOString());

  return config;
}

function applyLegacyTheme(config: CCConfig, theme: JsonObject | null | undefined) {
  if (!theme) return config;
  const out = clone(config);
  const colors = theme.colors && typeof theme.colors === 'object' ? theme.colors : {};
  const typography = theme.typography && typeof theme.typography === 'object' ? theme.typography : {};
  const copyAr = theme.copy_ar && typeof theme.copy_ar === 'object' ? theme.copy_ar : {};
  const copyEn = theme.copy_en && typeof theme.copy_en === 'object' ? theme.copy_en : {};
  Object.assign(out.theme.colors, colors);
  Object.assign(out.theme.type, typography);
  Object.assign(out.copy.ar, copyAr);
  Object.assign(out.copy.en, copyEn);
  for (const [slot, value] of Object.entries(theme.assets || {})) {
    if (typeof value === 'string' && value) out.assets[slot] = { src: value, focal: 'center' };
    else if (value && typeof value === 'object' && (value as JsonObject).src) out.assets[slot] = value as AssetRef;
  }
  return out;
}

export async function loadCustomerConfig(theme?: { config: unknown }): Promise<CCConfig> {
  const payload = await getBootstrap();
  const stored = theme ? theme.config : payload.siteConfig || payload.theme?.published_config;
  const foundation = stored && typeof stored === 'object'
    ? mergeObjects(defaultConfig, stored)
    : applyLegacyTheme(defaultConfig, payload.theme);
  return mapBackendContent(foundation, payload);
}

export async function refreshPublishedDesign(revision: string, signal: AbortSignal) {
  const url = runtime().publicApi.replace(/\/$/, '').replace(/\/bootstrap$/, '');
  if (!url) return null;
  const response = await fetch(`${url}/site-config?revision=${encodeURIComponent(revision)}`, {
    headers: publicHeaders(), cache: 'no-store', signal,
  });
  if (response.status === 204) return null;
  const body = await responseJson(response);
  if (typeof body.revision !== 'string') return null;
  return { revision: body.revision, config: await loadCustomerConfig({ config: body.config }) };
}

export function readCustomerSession(): CustomerSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) as CustomerSession : null;
  } catch { return null; }
}

export function saveCustomerSession(session: CustomerSession | null) {
  if (!session) localStorage.removeItem(SESSION_KEY);
  else localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function tokenExpiresSoon(session: CustomerSession) {
  let expiresAt = Number(session.expires_at || 0);
  if (!expiresAt && session.access_token) {
    try {
      const raw = session.access_token.split('.')[1].split('-').join('+').split('_').join('/');
      expiresAt = Number(JSON.parse(atob(raw)).exp || 0);
    } catch { expiresAt = 0; }
  }
  return !expiresAt || expiresAt * 1000 < Date.now() + 45_000;
}

async function requestPhoneAuth(action: 'otp' | 'verify', body: JsonObject) {
  const c = runtime();
  const response = await fetch(`${c.supabaseUrl}/auth/v1/${action}`, {
    signal: AbortSignal.timeout(20_000),
    method: 'POST',
    headers: publicHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify(body),
  });
  return responseJson(response);
}

export async function sendCustomerWhatsAppCode(phone: string) {
  // The project's Send SMS hook routes phone OTPs exclusively to WhatsApp Cloud API.
  await requestPhoneAuth('otp', { phone, create_user: true });
}

export async function verifyCustomerWhatsAppCode(phone: string, token: string) {
  // Supabase uses the phone OTP type for both WhatsApp and SMS verification.
  const session = await requestPhoneAuth('verify', { phone, token, type: 'sms' }) as CustomerSession;
  const userId = session?.user?.id;
  if (!session?.access_token || !session.refresh_token || !userId) {
    throw new Error('Missing verified customer session');
  }
  if (session.expires_in && !session.expires_at) session.expires_at = Math.floor(Date.now() / 1000) + session.expires_in;
  saveCustomerSession(session);
  return userId;
}

export async function refreshCustomerSession() {
  const current = readCustomerSession();
  if (!current?.refresh_token) return current;
  const c = runtime();
  const response = await fetch(`${c.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
    signal: AbortSignal.timeout(20_000),
    method: 'POST', headers: publicHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify({ refresh_token: current.refresh_token }),
  });
  const session = await responseJson(response) as CustomerSession;
  if (session.expires_in && !session.expires_at) session.expires_at = Math.floor(Date.now() / 1000) + session.expires_in;
  saveCustomerSession(session);
  return session;
}

export async function customerToken() {
  let session = readCustomerSession();
  if (session && tokenExpiresSoon(session)) session = await refreshCustomerSession();
  return session?.access_token || '';
}

export async function signOutCustomer() {
  const c = runtime();
  const token = await customerToken().catch(() => '');
  if (token) {
    await fetch(`${c.supabaseUrl}/auth/v1/logout`, {
      method: 'POST', headers: publicHeaders({ Authorization: `Bearer ${token}` }),
    }).catch(() => undefined);
  }
  saveCustomerSession(null);
}

export async function customerRequest<T = JsonObject>(action: string, body: JsonObject = {}, refreshed = false): Promise<T> {
  const c = runtime();
  const token = await customerToken();
  if (!token) throw new Error('Please sign in to continue');
  const response = await fetch(`${c.customerApi.replace(/\/$/, '')}/${action}`, {
    signal: AbortSignal.timeout(20_000),
    method: 'POST',
    headers: publicHeaders({ Authorization: `Bearer ${token}`, 'content-type': 'application/json' }),
    body: JSON.stringify(body),
  });
  if (response.status === 401 && !refreshed && readCustomerSession()?.refresh_token) {
    await refreshCustomerSession();
    return customerRequest<T>(action, body, true);
  }
  return responseJson(response) as Promise<T>;
}

export function readAdminToken() {
  return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

export function saveAdminToken(token: string) {
  if (token) sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
  else sessionStorage.removeItem(ADMIN_TOKEN_KEY);
}

export async function signInAdmin(username: string, password: string) {
  const c = runtime();
  const response = await fetch(`${c.staffApi.replace(/\/$/, '')}/login`, {
    method: 'POST', headers: publicHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify({ username, password }),
  });
  const body = await responseJson(response);
  if (body?.user?.role !== 'Admin') throw new Error('Admin permission required');
  saveAdminToken(String(body.token || ''));
  return body;
}

export async function adminRequest<T = JsonObject>(action: string, init: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const c = runtime();
  const token = readAdminToken();
  if (!token) throw new Error('Admin sign-in required');
  const headers = publicHeaders({ Authorization: `Bearer ${token}` });
  if (!init.form) headers['content-type'] = 'application/json';
  const response = await fetch(`${c.adminApi.replace(/\/$/, '')}/${action}`, {
    method: init.method || 'POST', headers,
    body: init.form || (init.body === undefined ? undefined : JSON.stringify(init.body)),
  });
  if (response.status === 401 || response.status === 403) saveAdminToken('');
  return responseJson(response) as Promise<T>;
}

export interface DesignRevision {
  publishedAt: string | null;
  draftUpdatedAt: string | null;
}

export async function loadDesignState(kind: 'published' | 'draft') {
  const [body, bootstrap] = await Promise.all([
    adminRequest<Partial<DesignRevision> & { config?: CCConfig | null; base?: CCConfig | null; published?: CCConfig | null }>(
      kind === 'draft' ? 'site-config-draft' : 'site-config', { method: 'GET' }),
    getBootstrap(),
  ]);
  const hydrate = (raw?: CCConfig | null) => mapBackendContent(
    raw ? mergeObjects(defaultConfig, raw) : applyLegacyTheme(defaultConfig, bootstrap.theme), bootstrap,
  );
  return {
    config: hydrate(body.config),
    base: hydrate(body.base === undefined ? body.config : body.base),
    published: hydrate(body.published === undefined ? body.config : body.published),
    branches: Array.isArray(bootstrap.branches) ? bootstrap.branches : [],
    revision: { publishedAt: body.publishedAt ?? null, draftUpdatedAt: body.draftUpdatedAt ?? null },
  };
}

export async function loadAdminConfig(kind: 'published' | 'draft') {
  return (await loadDesignState(kind)).config;
}

export async function saveAdminDraft(config: CCConfig, revision?: DesignRevision) {
  return adminRequest<DesignRevision>('site-config-draft', {
    method: 'PUT', body: { config: storedDesign(config), ...(revision ?? (await loadDesignState('draft')).revision) },
  });
}

export async function publishAdminConfig(config: CCConfig, revision?: DesignRevision, quick = false) {
  const saved = await adminRequest<DesignRevision>(quick ? 'site-config-quick' : 'site-config-publish', {
    method: 'POST', body: { config: storedDesign(config), ...(revision ?? (await loadDesignState('draft')).revision) },
  });
  bootstrapPromise = null;
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel('cc.published-design');
    channel.postMessage('published');
    channel.close();
  }
  return saved;
}

export async function uploadAdminAsset(file: File, slot: string) {
  const form = new FormData();
  form.append('file', file);
  form.append('assetKey', slot);
  const body = await adminRequest<{ imageUrl: string; imagePath: string; assetKey: string }>('theme-asset', { form });
  return { url: body.imageUrl, id: body.imagePath, bytes: file.size };
}
