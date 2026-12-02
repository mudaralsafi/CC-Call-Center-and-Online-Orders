import React from 'react';
import { draftKey, emptyDraft, readDraft, saveDraft, type CartLine, type PendingOrder, type ReorderReviewLine } from './orderDraft';
import { AppScreens } from '../screens/AppScreens';
import { OrderFailureSheet } from '../screens/OrderFailureSheet';
import { animateCartAddition } from './cartMotion';
import { disableOrderNotifications, enableOrderNotifications, notificationsOn } from './orderNotifications';
import { customizeTree } from '../config/appearance';
import { money, fill, formatIraqiPhone, normalizeIraqiMobile, profileBirthDate, westernDigits, PHONE_CODE_LENGTH } from '../lib/format';
import { pathFor, parsePath, returnOrderNumber, validOrderNumber } from './router';
import { categoryIllustration } from './categoryIllustration';
import { groupCatalogProducts, type CatalogProduct } from './catalogProducts';
import { snapshotOrderLines, type ConfirmedOrderLine } from './orderDetails';
import { mergeOrderHistory, ORDER_HISTORY_PAGE_SIZE } from './orderHistory';
import { activeOrder, deliveryEstimate, orderProgress, orderStatus } from './orderStatus';
import type { Screen } from './types.routes';
import type {
  AddressLabelVM, AreaRowVM, CartLineVM, CategoryStripVM, Dir, GroupVM,
  HistoryRowVM, Locale, MenuItemVM, ModifierCounts, ModifierSelection,
  ModifierValue, OptionVM, QuotaBarVM, SavedAddressVM, UpsellItemVM, UpsellTabVM,
  ViewModel,
} from './types';
import type { CCConfig, ItemConfig, L10n, ModifierGroupConfig } from '../config/schema';
import { sectionVisible } from '../config/ConfigProvider';
import type { Dictionary } from '../i18n';
import {
  customerRequest,
  CustomerRequestError,
  getOrderingAvailability,
  readCustomerSession,
  saveCustomerSession,
  sendCustomerWhatsAppCode,
  verifyCustomerWhatsAppCode,
  signOutCustomer,
  type ConfirmedDeliveryPin,
  type CustomerAddress,
  type CustomerHistoryCursor,
  type CustomerOrder,
  type CustomerProfile,
  type OrderDeliveryAddress,
  type TrustedQuote,
} from '../api/cityCenterGateway';

type MotionScreen = Screen | 'map' | 'order-detail' | 'account-setup';
const screenDepth: Record<MotionScreen, number> = {
  menu: 0, catalog: 0, cart: 0, orders: 0, account: 0,
  cats: 1, item: 1, checkout: 1, 'order-detail': 1, addresses: 1, profile: 1,
  complaint: 1, area: 1, signin: 1, language: 1,
  terms: 2, privacy: 2, 'phone-code': 2, confirm: 2, map: 2,
  address: 3, 'account-setup': 3,
};

/**
 * OrderingApp — all customer behaviour of the approved design.
 *
 * This is a faithful port of the logic behind the approved Claude design: the same state
 * shape, the same selection rules (single required choice / paid add-ons with steppers /
 * pick-N quota with repeats / "without" toggles), the same cart maths and the same
 * navigation. What changed on the way in:
 *   - menu, areas, copy, colours and toggles are read from the customization config
 *   - every string comes from the translation dictionary, so AR and EN are complete
 *   - each screen has a URL, so back/forward/refresh work
 *
 * Money shown here is for display. The trusted subtotal, delivery fee, discount and total
 * come from the backend quote (src/api) — see INTEGRATION.md.
 */

/* Readers for one modifier group's stored value. The shape depends on the group type,
   so each reader states which shape it expects and returns an empty one otherwise. */
const asIndex = (v: ModifierValue | undefined): number | null => (typeof v === 'number' ? v : null);
const asList = (v: ModifierValue | undefined): number[] => (Array.isArray(v) ? v : []);
const asCounts = (v: ModifierValue | undefined): ModifierCounts =>
  v != null && typeof v === 'object' && !Array.isArray(v) ? v : {};

const MAX_CART_LINE_QUANTITY = 100;
const ORDERING_STATUS_INTERVAL_MS = 15_000;
const PHONE_CODE_VALID_MS = 5 * 60_000;
const PHONE_CODE_MAX_ATTEMPTS = 3;
const DISABLED_CHANNEL_ERROR = /^(Customer|Delivery|Pickup) channel is disabled$/i;
const addressChoiceKey = (scope: string) => 'cc.customer.address.v2:' + scope;

function rememberAddressChoice(scope: string, addressId: string | null) {
  try { localStorage.setItem(addressChoiceKey(scope), addressId ?? ''); }
  catch { /* The active checkout still uses the in-memory selection. */ }
}

function mergeCartLine(cart: CartLine[], line: CartLine): CartLine[] {
  const optionKey = JSON.stringify([...line.optionIds].sort());
  const index = cart.findIndex((entry) => entry.itemKey === line.itemKey && entry.unit === line.unit
    && entry.note === line.note && JSON.stringify([...entry.optionIds].sort()) === optionKey);
  if (index < 0) return [...cart, line];
  const qty = cart[index].qty + line.qty;
  if (qty > MAX_CART_LINE_QUANTITY) return [...cart, line];
  return cart.map((entry, position) => position === index ? { ...entry, qty } : entry);
}

interface Props {
  config: CCConfig;
  locale: Locale;
  dir: Dir;
  t: Dictionary;
  editorPreview?: boolean;
}

type Text = L10n | string;
interface OrderTracking {
  no: string; status?: string; eta?: number | null; expectedAt?: string | null;
  deliveryDelayed?: boolean; stateUpdatedAt?: string | null;
}
type HistoryLine = Text | ConfirmedOrderLine;
interface HistoryOrder extends OrderTracking {
  when: Text; total: number; lines: HistoryLine[]; address?: OrderDeliveryAddress; historyPosition?: CustomerHistoryCursor;
  detail?: Pick<CustomerOrder, 'branch' | 'createdAt' | 'acceptedAt' | 'dispatchedAt' | 'deliveredAt' | 'subtotal' | 'deliveryFee' | 'discount'>;
}
type HistoryPage = { orders: HistoryOrder[]; nextCursor: CustomerHistoryCursor | null; updates: HistoryOrder[] };
type CheckoutAmounts = { subtotal: number; finalTotal: number };
type DeliveryRejection = 'unavailable' | 'addressMissing';

function deliveryRejection(cause: unknown): DeliveryRejection | null {
  if (!(cause instanceof CustomerRequestError)) return null;
  const message = cause.message.trim();
  if (/^address not found$/i.test(message)) return 'addressMissing';
  if (/^(no customer-web branch (?:is )?available|no branch is available for this order|delivery channel is disabled|no customer delivery rule for this area)$/i.test(message)) {
    return 'unavailable';
  }
  return null;
}
type PromoIssue =
  | { key: 'cart.promoMinimum'; amount: number }
  | { key: 'cart.promoFirstOrder'; previous?: CheckoutAmounts }
  | { key: 'cart.promoInvalid' | 'cart.promoExpired' | 'cart.promoInactive' | 'cart.promoOrderType'
      | 'cart.promoCheckFailed' | 'cart.promoNeedsAddress'; amount?: never };

function promoRejection(cause: unknown): PromoIssue | null {
  if (!(cause instanceof CustomerRequestError)) return null;
  const message = cause.message.trim().toLowerCase();
  switch (message) {
    case 'promo code is not valid': return { key: 'cart.promoInvalid' };
    case 'promo code has expired': return { key: 'cart.promoExpired' };
    case 'promo code is not active yet': return { key: 'cart.promoInactive' };
    case 'promo code does not apply to this order type': return { key: 'cart.promoOrderType' };
    case 'this promo is for the first order only': return { key: 'cart.promoFirstOrder' };
    default: {
      const minimum = /^minimum order for this promo is ([\d,.]+) iqd$/.exec(message);
      const amount = minimum ? Number(minimum[1].replace(/,/g, '')) : NaN;
      return Number.isFinite(amount) ? { key: 'cart.promoMinimum', amount } : null;
    }
  }
}

function checkoutAmounts(subtotal: unknown, finalTotal: unknown): CheckoutAmounts | null {
  return typeof subtotal === 'number' && Number.isFinite(subtotal) && subtotal >= 0 &&
    typeof finalTotal === 'number' && Number.isFinite(finalTotal) && finalTotal >= 0
    ? { subtotal, finalTotal } : null;
}

function quotedLineTotals(quote: TrustedQuote, items: { sku: string; qty: number }[]): string[] {
  // The server quotes one row per requested line in cart order, even for the same SKU.
  if (!Array.isArray(quote.items) || quote.items.length !== items.length) return [];
  let subtotal = 0;
  const totals: string[] = [];
  for (const [index, { sku, qty }] of items.entries()) {
    const row = quote.items[index];
    if (row?.sku !== sku || row.qty !== qty ||
        typeof row.unitPrice !== 'number' || !Number.isFinite(row.unitPrice) || row.unitPrice < 0) return [];
    const total = row.unitPrice * qty;
    subtotal += total;
    totals.push(money(total));
  }
  return Math.abs(subtotal - quote.subtotal) < 0.01 ? totals : [];
}

const emptyHistory = {
  history: [] as HistoryOrder[], historyNextCursor: null, historyPaged: false,
  historyLoadingMore: false, historyPageError: false,
};

function isOrderLine(line: HistoryLine): line is ConfirmedOrderLine {
  return Boolean(line && typeof line === 'object' && 'title' in line);
}

function formatOrderTime(value?: string | null, includeDate = false): string {
  if (!value || !Number.isFinite(Date.parse(value))) return '';
  const date = new Date(value);
  const timeZone = 'Asia/Baghdad';
  const time = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
  if (!includeDate) return time;
  const day = new Intl.DateTimeFormat('en-GB', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  return day + ' · ' + time;
}

function trackingDetails(order: CustomerOrder, previousEta?: number | null): OrderTracking {
  const deliveryDelayed = orderStatus(order.status) === 'waiting' && order.deliveryDelayed === true;
  let eta = previousEta;
  if (deliveryDelayed || order.eta === null) eta = null;
  else if (typeof order.eta === 'number' && Number.isFinite(order.eta) && order.eta >= 0) eta = order.eta;
  return { no: String(order.orderNo), status: order.status, eta, expectedAt: deliveryDelayed ? null : order.expectedAt,
    deliveryDelayed, stateUpdatedAt: order.stateUpdatedAt };
}

interface State {
  screen: Screen;
  cat: number;
  itemKey: string | null;
  sel: ModifierSelection;
  qty: number;
  notes: string;
  reviewItemOptions: boolean;
  cart: CartLine[];
  reorderReview: ReorderReviewLine[];
  areaIdx: number;
  promo: string;
  promoIssue: PromoIssue | null;
  phoneInput: string;
  code: string;
  sentPhone: string;
  resendAvailableAt: number;
  authError: string;
  busy: boolean;
  error: string;
  orderingPaused: boolean;
  signedIn: boolean;
  accountLoading: boolean;
  profile: CustomerProfile | null;
  profileDetails: Partial<Pick<CustomerProfile, 'firstName' | 'lastName' | 'contactEmail' | 'birthDate' | 'gender'>>;
  addresses: CustomerAddress[];
  selectedAddressId: string | null;
  addressAvailability: AddressAvailability | null;
  addressPickerOpen: boolean;
  editingAddressId: string | null;
  addressRemoval: 'confirm' | 'removing' | 'error' | null;
  addressAreaIdx: number | null;
  addressMapOpen: boolean;
  addressPin: ConfirmedDeliveryPin | null;
  quote: TrustedQuote | null;
  deliveryRecovery: { issue: DeliveryRejection; target: Screen } | null;
  priceReview: CheckoutAmounts | null;
  desiredAfterAuth: Screen | null;
  pendingOrder: PendingOrder | null;
  lastOrder: HistoryOrder | null;
  viewedOrderNo: string | null;
  orderUnavailable: boolean;
  timeMode: 'asap' | 'later';
  notif: boolean;
  menuQuery: string;
  drawerOpen: boolean;
  offline: boolean;
  orderFailureOpen: boolean;
  upsellTab: number;
  orderNote: string;
  kitchenNoteOpen: boolean;
  areaQuery: string;
  addr: { street: Text; landmark: Text; label: Text; useAsDefault?: boolean };
  history: HistoryOrder[];
  historyNextCursor: CustomerHistoryCursor | null;
  historyPaged: boolean;
  historyLoadingMore: boolean;
  historyPageError: boolean;
  trackingInterrupted: boolean;
}

type Group = ModifierGroupConfig;
type DeliveryAvailability = { available: true; eta: number } | { available: false };
type AddressAvailability = { address: CustomerAddress } & (
  { status: 'checking' | 'unavailable' | 'error' } | { status: 'available'; eta: number }
);

type ItemEdit = { kind: 'cart' | 'reorder'; id: string };
type ItemEditorValues = Pick<State, 'qty' | 'sel' | 'notes' | 'reviewItemOptions'>;
type AccountDestination = { screen: Screen; orderNo?: string };
const PHONE_RESEND_SECONDS = 60;

function profileComplete(profile: CustomerProfile | null) {
  return Boolean(profile?.firstName && profile.lastName && profile.phone);
}

export class OrderingApp extends React.Component<Props, State> {
  private submitting = false;
  private orderingStatusTimer?: number;
  private orderingStatusRequest?: AbortController;
  private resumePromo = false;
  private availabilityRequest = 0;
  private itemReturn: Screen = 'catalog';
  private itemReturnScroll = 0;
  private itemEdit: ItemEdit | null = null;
  private reorderRequest: { scope: string } | null = null;
  private trackingTimer?: number;
  private trackingClock?: number;
  private phoneResendTimer?: number;
  private trackingRequest: { scope: string; screen: Screen; target: string } | null = null;
  private historyPageRequest: { scope: string; cursor: CustomerHistoryCursor } | null = null;
  private historyRefreshOffset = 0;
  private addressReturn: Screen = 'menu';
  private scope = this.props.editorPreview ? 'design-preview' : readCustomerSession()?.user?.id || 'guest';
  private restored = this.props.editorPreview ? emptyDraft() : readDraft(this.scope);

  state: State = {
    screen: 'menu',
    cat: 0,
    itemKey: null,
    sel: {},
    qty: 1,
    notes: '',
    reviewItemOptions: false,
    cart: this.restored.cart,
    reorderReview: this.restored.reorderReview,
    areaIdx: 0,
    promo: this.restored.promo,
    promoIssue: null,
    phoneInput: '',
    code: '',
    sentPhone: '',
    resendAvailableAt: 0,
    authError: '',
    busy: false,
    error: '',
    orderingPaused: false,
    signedIn: !this.props.editorPreview && Boolean(readCustomerSession()),
    accountLoading: !this.props.editorPreview && Boolean(readCustomerSession()),
    profile: null,
    profileDetails: {},
    addresses: [],
    selectedAddressId: null,
    addressAvailability: null,
    addressPickerOpen: false,
    editingAddressId: null,
    addressRemoval: null,
    addressAreaIdx: null,
    addressMapOpen: false,
    addressPin: null,
    quote: null,
    deliveryRecovery: null,
    priceReview: null,
    desiredAfterAuth: null,
    pendingOrder: null,
    lastOrder: null,
    viewedOrderNo: null,
    orderUnavailable: false,
    timeMode: 'asap',
    notif: false,
    menuQuery: '',
    drawerOpen: false,
    offline: !navigator.onLine,
    orderFailureOpen: false,
    upsellTab: 0,
    orderNote: this.restored.orderNote,
    kitchenNoteOpen: false,
    areaQuery: '',
    addr: { street: '', landmark: '', label: { ar: 'البيت', en: 'Home' } },
    ...emptyHistory,
    trackingInterrupted: false,
  };

  /* ------------------------------------------------------------------ config views */

  get cfg() { return this.props.config; }
  get t() { return this.props.t; }
  private nm(l: L10n | string | null | undefined): string {
    if (!l) return '';
    if (typeof l === 'string') return l;
    return l[this.props.locale] || l.ar || '';
  }
  private byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;

  get AREAS() { return this.cfg.areas.filter((a) => a.enabled).slice().sort(this.byOrder); }
  get CATS() { return this.cfg.categories.filter((c) => c.enabled).slice().sort(this.byOrder); }
  get ITEMS() { return this.cfg.items.filter((i) => i.enabled).slice().sort(this.byOrder); }
  get GROUPS() { return new Map(this.cfg.modifierGroups.filter((g) => g.enabled).map((g) => [g.key, g])); }
  get ADDON_MAX() { return Number(this.cfg.ordering.addonMax ?? 10); }

  private catIndexOf(item: ItemConfig) { return this.CATS.findIndex((c) => c.key === item.category); }
  private itemByKey(key: string | null) { return key ? this.ITEMS.find((i) => i.key === key) ?? null : null; }
  private flag(name: string, fallback = true) {
    const v = this.cfg.features[name];
    return v === undefined ? fallback : !!v;
  }

  /** Modifier groups for one item, plus the generated "without" group from its removables. */
  private groupsFor(item: ItemConfig | null): Group[] {
    if (!item) return [];
    const out: Group[] = [];
    for (const key of item.modifierGroups) {
      const g = this.GROUPS.get(key);
      if (g) out.push(g);
    }
    if (item.removable.length) {
      out.push({
        key: 'group.remove',
        name: { ar: 'بدون', en: 'Without' },
        type: 'remove',
        required: false,
        max: null,
        enabled: true,
        options: item.removable.map((r) => ({ key: r.key, name: r.name, price: 0, enabled: true })),
      });
    }
    return out;
  }

  /* --------------------------------------------------------------------- ordering */

  private quotaCount(v: ModifierValue | undefined) {
    const counts = asCounts(v);
    let total = 0;
    for (const k of Object.keys(counts)) total += counts[Number(k)] || 0;
    return total;
  }

  private modifierLimit(group: Group, option: Group['options'][number]) {
    if (group.type === 'one' || group.type === 'remove') return 1;
    return option.maxQuantity ?? (group.type === 'quota' ? group.max ?? this.ADDON_MAX : this.ADDON_MAX);
  }

  private groupMinimum(group: Group) {
    return group.min ?? (group.type === 'quota' ? group.max ?? 0 : Number(group.required));
  }

  private unitPrice(item: ItemConfig | null, sel: ModifierSelection) {
    if (!item) return 0;
    let price = item.price;
    for (const g of this.groupsFor(item)) {
      const v = sel[g.key];
      if (g.type === 'one') {
        const chosen = asIndex(v);
        if (chosen != null && g.options[chosen]) price += g.options[chosen].price;
      } else if (g.type === 'many' || g.type === 'quota') {
        const counts = asCounts(v);
        for (const k of Object.keys(counts)) {
          const i = Number(k);
          if (g.options[i]) price += g.options[i].price * (counts[i] || 0);
        }
      } else if (g.type === 'remove') {
        for (const i of asList(v)) if (g.options[i]) price += g.options[i].price;
      }
    }
    return price;
  }

  /** One human line per chosen modifier — this is what the kitchen ticket shows. */
  private summarize(item: ItemConfig | null, sel: ModifierSelection, notes: string) {
    const out: string[] = [];
    const portionLabel = (option: Group['options'][number], count: number) => {
      const name = this.nm(option.name);
      return count > 1 || option.repeatable ? `${count} × ${name}` : name;
    };
    for (const g of this.groupsFor(item)) {
      const v = sel[g.key];
      if (g.type === 'one') {
        const chosen = asIndex(v);
        if (chosen != null && g.options[chosen]) out.push(this.nm(g.options[chosen].name));
      } else if (g.type === 'many') {
        const counts = asCounts(v);
        for (const k of Object.keys(counts)) {
          const i = Number(k);
          const n = counts[i] || 0;
          if (n > 0) out.push('+ ' + portionLabel(g.options[i], n));
        }
      } else if (g.type === 'remove') {
        for (const i of asList(v)) out.push(fill(this.t['group.without'], { name: this.nm(g.options[i].name) }));
      } else if (g.type === 'quota') {
        const counts = asCounts(v);
        const parts: string[] = [];
        for (const k of Object.keys(counts)) {
          const i = Number(k);
          const n = counts[i] || 0;
          if (n > 0) parts.push(portionLabel(g.options[i], n));
        }
        if (parts.length) out.push(parts.join('، '));
      }
    }
    if (notes && notes.trim()) out.push(fill(this.t['line.note'], { text: notes.trim() }));
    return out;
  }

  /** Stable option IDs in the same repeated-array shape accepted by the secure quote RPC. */
  private optionIds(item: ItemConfig | null, sel: ModifierSelection) {
    const ids: string[] = [];
    for (const group of this.groupsFor(item)) {
      const value = sel[group.key];
      if (group.type === 'one') {
        const index = asIndex(value);
        if (index != null && group.options[index]) ids.push(group.options[index].key);
      } else if (group.type === 'remove') {
        for (const index of asList(value)) if (group.options[index]) ids.push(group.options[index].key);
      } else {
        for (const [rawIndex, count] of Object.entries(asCounts(value))) {
          const option = group.options[Number(rawIndex)];
          if (option) for (let copy = 0; copy < count; copy += 1) ids.push(option.key);
        }
      }
    }
    return ids;
  }

  /** How many required groups are still unanswered. */
  private missing(item: ItemConfig | null, sel: ModifierSelection) {
    let n = 0;
    for (const g of this.groupsFor(item)) {
      const v = sel[g.key];
      const count = g.type === 'one' ? Number(asIndex(v) != null)
        : g.type === 'remove' ? asList(v).length : this.quotaCount(v);
      if (count < this.groupMinimum(g) || (g.max != null && count > g.max)) n++;
    }
    return n;
  }

  /* ----------------------------------------------------------------- navigation */

  componentDidMount() {
    this.setState({ notif: notificationsOn(this.scope) });
    this.onPop();
    window.addEventListener('popstate', this.onPop);
    if (this.props.editorPreview) return;
    window.addEventListener('storage', this.onStorage);
    window.addEventListener('focus', this.refreshOrderingStatus);
    window.addEventListener('online', this.refreshOrderingStatus);
    document.addEventListener('visibilitychange', this.refreshOrderingStatus);
    this.orderingStatusTimer = window.setInterval(this.refreshOrderingStatus, ORDERING_STATUS_INTERVAL_MS);
    void this.refreshOrderingStatus();
    window.addEventListener('online', this.refreshTracking);
    window.addEventListener('offline', this.refreshTracking);
    window.addEventListener('online', this.updateOnline);
    window.addEventListener('offline', this.updateOnline);
    document.addEventListener('visibilitychange', this.onTrackingVisibility);
    void this.restorePending();
    if (readCustomerSession()) {
      if (this.accountDestination()) void this.retryAccountSetup();
      else void this.loadAccount();
    }
  }
  componentWillUnmount() {
    this.availabilityRequest += 1;
    window.removeEventListener('popstate', this.onPop);
    window.removeEventListener('storage', this.onStorage);
    window.removeEventListener('focus', this.refreshOrderingStatus);
    window.removeEventListener('online', this.refreshOrderingStatus);
    document.removeEventListener('visibilitychange', this.refreshOrderingStatus);
    window.clearInterval(this.orderingStatusTimer);
    this.orderingStatusRequest?.abort();
    window.removeEventListener('online', this.refreshTracking);
    window.removeEventListener('offline', this.refreshTracking);
    window.removeEventListener('online', this.updateOnline);
    window.removeEventListener('offline', this.updateOnline);
    document.removeEventListener('visibilitychange', this.onTrackingVisibility);
    window.clearTimeout(this.trackingTimer);
    window.clearTimeout(this.trackingClock);
    window.clearTimeout(this.phoneResendTimer);
    this.trackingRequest = null;
    this.historyPageRequest = null;
    this.reorderRequest = null;
  }
  componentDidUpdate(_props: Props, previous: State) {
    if (this.props.editorPreview) return;
    if (_props.config.quickDesign?.hours !== this.props.config.quickDesign?.hours) void this.refreshOrderingStatus();
    if (this.currentAddress(previous) !== this.currentAddress()) void this.checkDeliveryAvailability();
    if (previous.cart !== this.state.cart || previous.orderNote !== this.state.orderNote ||
        previous.promo !== this.state.promo || previous.reorderReview !== this.state.reorderReview) {
      try { saveDraft(this.scope, this.state); }
      catch { this.setState({ error: this.props.locale === 'ar' ? 'تعذر حفظ السلة على هذا الجهاز. لا تغلق الصفحة.' : 'Your cart could not be saved on this device. Keep this page open.' }); }
    }
    if (previous.screen !== this.state.screen || previous.viewedOrderNo !== this.state.viewedOrderNo ||
        previous.signedIn !== this.state.signedIn ||
        previous.accountLoading !== this.state.accountLoading) {
      if (this.state.trackingInterrupted) this.setState({ trackingInterrupted: false });
      if (!this.submitting && this.state.screen === 'confirm' && this.state.lastOrder &&
          this.state.lastOrder.no !== this.confirmationReference()?.no) this.setState({ lastOrder: null });
      void this.refreshTracking();
    }
    this.scheduleTrackingClock();
  }
  private updateOnline = () => this.setState({ offline: !navigator.onLine });
  private onStorage = (event: StorageEvent) => {
    if ((event.key === 'cc.customer.session.v1' || this.state.screen === 'checkout' || this.state.screen === 'confirm' || this.state.screen === 'orders' ||
        this.state.addressRemoval || this.itemEdit || this.state.reorderReview.length > 0) &&
        (readCustomerSession()?.user?.id ?? 'guest') !== this.scope) {
      window.location.reload();
      return;
    }
    if (event.key === addressChoiceKey(this.scope) && event.newValue === '' && !this.submitting) {
      const wasCheckingOut = this.state.screen === 'checkout';
      if (wasCheckingOut) this.go('cart');
      this.setState(state => ({
        selectedAddressId: null, quote: null, deliveryRecovery: null, priceReview: null, promoIssue: null,
        addressPickerOpen: wasCheckingOut || state.addressPickerOpen,
      }));
      if (readCustomerSession()?.user?.id === this.scope) void this.loadAccount();
    }
    if (event.key === draftKey(this.scope) && !this.submitting) {
      this.setState({ ...readDraft(this.scope), quote: null, priceReview: null, promoIssue: null });
      void this.restorePending();
    }
  };
  private refreshOrderingStatus = async () => {
    if (document.hidden || this.orderingStatusRequest) return;
    const request = new AbortController();
    this.orderingStatusRequest = request;
    const timeout = window.setTimeout(() => request.abort(), 6_000);
    try {
      const orderingPaused = !await getOrderingAvailability(request.signal);
      if (request.signal.aborted) return;
      this.setState(state => state.orderingPaused === orderingPaused ? null : {
        orderingPaused,
        quote: null,
        error: state.error === this.t['checkout.unavailable'] ? '' : state.error,
      }, () => {
        if (orderingPaused && this.state.screen === 'checkout' && !this.submitting && !this.state.pendingOrder) this.go('cart');
      });
    } catch {
      // Keep the last known state on network failure. The server still validates checkout.
    } finally {
      window.clearTimeout(timeout);
      this.orderingStatusRequest = undefined;
    }
  };
  private restorePending = async () => {
    if (this.props.editorPreview || this.scope === 'guest') return;
    try {
      const scope = this.scope;
      const pending = await window.CustomerSubmission.peek(scope);
      if (scope !== this.scope) return;
      this.setState(s => ({
        pendingOrder: pending || null, cart: pending?.draft?.cart || s.cart,
        orderNote: pending?.draft?.orderNote ?? s.orderNote, promo: pending?.draft?.promo ?? s.promo,
        reorderReview: pending?.draft?.reorderReview ?? s.reorderReview,
      }));
    } catch (cause) { this.fail(cause); }
  };
  private canEditCart() {
    if (!this.state.pendingOrder && !this.submitting) return true;
    this.setState({ error: this.props.locale === 'ar' ? 'تحقق من إرسال الطلب السابق أولاً باستخدام زر إعادة المحاولة.' : 'Resolve the previous order using Retry before changing this cart.' });
    return false;
  }

  private onPop = () => {
    const { screen, itemKey, orderNo } = parsePath(window.location.pathname);
    if (this.state.addressRemoval) this.setState({ addressRemoval: null });
    this.itemEdit = null;
    const userId = this.props.editorPreview ? undefined : readCustomerSession()?.user?.id;
    const routeState = window.history.state;
    const returnTo = returnOrderNumber(window.location.search);
    if (screen === 'phone-code' && !this.state.sentPhone) {
      this.showSignInFor(routeState?.afterAuth || (returnTo ? 'orders' : 'menu'), returnTo ?? undefined);
      return;
    }
    if (['checkout', 'confirm', 'complaint'].includes(screen) && !userId) {
      this.showSignInFor(screen === 'confirm' ? 'orders' : screen, orderNo);
      return;
    }
    const edit: ItemEdit | undefined = routeState?.itemEdit;
    if (screen === 'item' && edit) {
      const item = this.itemByKey(itemKey ?? null);
      const values = item && routeState.scope === this.scope && (userId || 'guest') === this.scope
        ? this.itemEditValues(edit, item) : null;
      if (!item || !values) {
        window.history.replaceState({ screen: 'cart' }, '', pathFor('cart'));
        this.setState({ screen: 'cart', addressPickerOpen: false });
        return;
      }
      this.itemEdit = edit;
      this.itemReturn = 'cart';
      this.setState({ screen: 'item', itemKey: item.key, addressPickerOpen: false, ...values });
      return;
    }
    if (screen === 'confirm' && userId === this.scope && routeState?.scope === userId) {
      const tracking = this.confirmationReference(orderNo ?? null);
      if (tracking) this.rememberConfirmationTracking(tracking);
    }
    this.setState(state => ({
      screen, itemKey: itemKey ?? state.itemKey, addressPickerOpen: false,
      desiredAfterAuth: screen === 'signin' ? routeState?.afterAuth || state.desiredAfterAuth : state.desiredAfterAuth,
      priceReview: screen === 'checkout' ? state.priceReview : null,
      viewedOrderNo: orderNo ?? null, orderUnavailable: false, trackingInterrupted: false,
      lastOrder: screen === 'confirm'
        ? (routeState?.scope === userId && (!orderNo || routeState?.order?.no === orderNo) ? routeState?.order ?? null : null)
        : state.lastOrder,
    }));
  };

  private showSignInFor(screen: Screen, orderNo?: string) {
    window.history.replaceState({ screen: 'signin', afterAuth: screen }, '', pathFor('signin', orderNo));
    this.setState({ screen: 'signin', desiredAfterAuth: screen, addressPickerOpen: false,
      viewedOrderNo: null, orderUnavailable: false, trackingInterrupted: false, lastOrder: null });
  }

  private push(screen: Screen, key?: string | null, state = {}) {
    const path = pathFor(screen, key ?? undefined);
    const authScreen = screen === 'signin' || screen === 'phone-code';
    const current = window.location.pathname + (authScreen ? window.location.search ?? '' : '');
    if (current !== path) window.history.pushState(authScreen ? { screen, afterAuth: this.state.desiredAfterAuth } : { screen, ...state }, '', path);
  }

  private go(screen: Screen) {
    this.setState(state => ({ screen, viewedOrderNo: null, orderUnavailable: false,
      priceReview: screen === 'checkout' ? state.priceReview : null }));
    this.push(screen);
    window.scrollTo(0, 0);
  }

  private openOrder = (orderNo: string) => {
    if (!validOrderNumber(orderNo)) return;
    this.push('confirm', orderNo);
    this.onPop();
    window.scrollTo(0, 0);
  };

  private openComplaint(orderNo?: string) {
    if (!this.state.signedIn) {
      this.setState({ desiredAfterAuth: 'complaint' });
      this.go('signin');
      return;
    }
    this.push('complaint');
    window.history.replaceState({
      screen: 'complaint',
      complaintOrder: orderNo ? { scope: this.scope, no: orderNo } : null,
    }, '');
    this.setState({ screen: 'complaint' });
    window.scrollTo(0, 0);
  }

  private cartValidationError(cause: unknown) {
    if (!(cause instanceof CustomerRequestError)) return '';
    const modifier = /^A selected modifier is unavailable at branch:\s*(.+)$/i.exec(cause.message);
    if (modifier) return fill(this.t['checkout.stockUnavailable'], { item: modifier[1] });
    if (/^(invalid choices for|Too many portions of modifier|A selected modifier is no longer available)/i.test(cause.message)) {
      return this.t['checkout.reviewOptions'];
    }
    const item = /^item (.+?) (?:is sold out(?: for customer web)? at selected branch|is unavailable)$/i.exec(cause.message);
    if (!item) return '';
    const product = this.cfg.items.find(entry => (entry.sku || entry.key) === item[1]);
    return fill(this.t['checkout.stockUnavailable'], { item: product ? this.nm(product.name) : item[1] });
  }

  private fail = (cause: unknown) => {
    let error = cause instanceof Error ? cause.message : String(cause);
    if (cause instanceof CustomerRequestError && error === 'Delivery map pin needs to be confirmed again') {
      error = this.t['address.mapNeedsConfirmation'];
    }
    if (cause instanceof CustomerRequestError && DISABLED_CHANNEL_ERROR.test(error)) {
      void this.refreshOrderingStatus();
      error = this.t['checkout.unavailable'];
    } else {
      const delivery = deliveryRejection(cause);
      if (delivery) error = this.deliveryRecoveryMessage(delivery);
    }
    if (cause instanceof CustomerRequestError && /^Checkout total changed\./.test(error)) {
      error = this.t['checkout.priceChanged'];
    }
    this.setState({ error: this.cartValidationError(cause) || error, busy: false });
  };

  private deliveryRecoveryMessage(issue: DeliveryRejection) {
    return this.t[issue === 'addressMissing' ? 'checkout.deliveryAddressMissing' : 'checkout.unavailable'];
  }

  private recoverDelivery(cause: unknown, target: Screen, rejectedAddressId: unknown) {
    const issue = deliveryRejection(cause);
    if (!issue || (this.state.screen !== 'cart' && this.state.screen !== 'checkout')) return false;
    const removedSelection = issue === 'addressMissing' && typeof rejectedAddressId === 'string' &&
      this.state.selectedAddressId === rejectedAddressId;
    if (removedSelection) rememberAddressChoice(this.scope, null);
    this.setState(state => ({
      quote: null, priceReview: null, error: '', deliveryRecovery: { issue, target },
      selectedAddressId: removedSelection ? null : state.selectedAddressId,
      addresses: issue === 'addressMissing' ? state.addresses.filter(address => address.id !== rejectedAddressId) : state.addresses,
      accountLoading: removedSelection || state.accountLoading,
    }));
    if (removedSelection) void this.loadAccount();
    return true;
  }

  private retryDeliveryQuote = async () => {
    if (this.state.busy || this.state.accountLoading || this.state.pendingOrder || this.submitting) return;
    const target = this.state.deliveryRecovery?.target;
    if (target === 'checkout') await this.reviewCheckout();
    else if (target) await this.requestCheckoutQuote(target);
  };

  private loadAccount = async () => {
    const scope = this.scope;
    try {
      const body = await customerRequest<{ customer: CustomerProfile; addresses: CustomerAddress[] }>('profile');
      if (scope !== this.scope) return null;
      const addresses = Array.isArray(body.addresses) ? body.addresses : [];
      const savedChoice = localStorage.getItem(addressChoiceKey(scope));
      const preferred = savedChoice ?? localStorage.getItem('cc.customer.address.v1');
      // An empty or removed saved choice requires an explicit selection next time.
      const chosen = addresses.find(address => address.id === preferred) ?? (savedChoice === null ? addresses[0] : undefined);
      const selectedAddressId = chosen?.id ?? null;
      const areaIdx = chosen ? this.areaIndexForAddress(chosen) : this.state.areaIdx;
      this.setState(state => ({
        signedIn: true,
        accountLoading: false,
        profile: body.customer,
        addresses,
        selectedAddressId,
        areaIdx: Math.max(0, areaIdx),
        quote: state.selectedAddressId === selectedAddressId ? state.quote : null,
      }));
      if (chosen || savedChoice !== null) rememberAddressChoice(scope, selectedAddressId);
      if (this.state.screen !== 'orders' && this.state.screen !== 'confirm') {
        void this.fetchOrderHistory().then(page => {
          if (scope === this.scope && scope === readCustomerSession()?.user?.id &&
              this.state.screen !== 'orders') this.applyHistoryHead(page);
        }).catch(() => undefined);
      }
      return body.customer;
    } catch (cause) {
      if (scope === this.scope) {
        this.setState({ accountLoading: false });
        this.fail(cause);
      }
      return null;
    }
  };

  private async fetchOrderHistory(cursor: CustomerHistoryCursor | null = null, refreshOrderNos: string[] = []): Promise<HistoryPage> {
    const page = await customerRequest<{
      orders: CustomerOrder[]; nextCursor?: CustomerHistoryCursor | null; updates?: CustomerOrder[];
    }>('orders', { cursor, refreshOrderNos });
    const project = (order: CustomerOrder): HistoryOrder => ({
      ...trackingDetails(order),
      historyPosition: order.historyPosition,
      when: order.createdAt ? new Date(order.createdAt).toLocaleString(this.props.locale === 'ar' ? 'ar-IQ' : 'en-IQ', { numberingSystem: 'latn' }) : '',
      total: Number(order.finalTotal ?? order.total ?? 0),
      lines: [String(order.branch || '')].filter(Boolean),
    });
    return { orders: (page.orders ?? []).map(project), nextCursor: page.nextCursor ?? null, updates: (page.updates ?? []).map(project) };
  }

  private applyHistoryHead(page: HistoryPage) {
    this.setState(state => {
      if (!state.historyPaged && !state.historyLoadingMore) {
        return { history: mergeOrderHistory([], page.orders, page.updates, false), historyNextCursor: page.nextCursor };
      }
      const shown = new Set(state.history.map(order => order.no));
      // If an entire page of new orders arrived, start the next load at the new page boundary.
      const gap = page.orders.length > 0 &&
        !page.orders.some(order => shown.has(order.no));
      return {
        history: mergeOrderHistory(state.history, page.orders, page.updates, false),
        historyNextCursor: gap ? page.nextCursor : state.historyNextCursor,
      };
    });
  }

  private loadOlderOrders = async () => {
    const cursor = this.state.historyNextCursor;
    if (!cursor || this.historyPageRequest || this.state.screen !== 'orders' || !this.trackingTarget()) return;
    const request = { scope: this.scope, cursor };
    const isCurrent = () => this.historyPageRequest === request && this.scope === request.scope &&
      readCustomerSession()?.user?.id === request.scope;
    this.historyPageRequest = request;
    this.setState({ historyLoadingMore: true, historyPageError: false });
    try {
      const page = await this.fetchOrderHistory(cursor);
      if (isCurrent()) this.setState(state => ({
        history: mergeOrderHistory(state.history, page.orders, page.updates, true),
        historyNextCursor: state.historyNextCursor === request.cursor ? page.nextCursor : state.historyNextCursor,
        historyPaged: true, historyLoadingMore: false,
      }), () => {
        if (this.state.screen === 'orders' && page.orders.some(order => activeOrder(orderStatus(order.status)))) {
          void this.refreshTracking();
        }
      });
    } catch {
      if (isCurrent()) this.setState({ historyLoadingMore: false, historyPageError: true });
    } finally {
      if (this.historyPageRequest === request) this.historyPageRequest = null;
    }
  };

  private confirmationReference(requested = this.state.viewedOrderNo): OrderTracking | null {
    if (readCustomerSession()?.user?.id !== this.scope) return null;
    const entry = window.history.state;
    const scoped = entry?.scope === this.scope ? entry : null;
    const cached: OrderTracking | null = scoped?.orderTracking?.scope === this.scope && scoped.orderTracking.no
      ? scoped.orderTracking : scoped?.order?.no ? scoped.order : null;
    const no = requested ?? cached?.no;
    if (!no) return null;
    const saved = cached?.no === no ? cached : null;
    const historyOrder = this.state.history.find(order => order.no === no);
    if (historyOrder && (!saved || Date.parse(historyOrder.stateUpdatedAt ?? '') > (Date.parse(saved.stateUpdatedAt ?? '') || 0))) {
      return historyOrder;
    }
    return saved ?? { no };
  }

  private rememberConfirmationTracking({ no, status, eta, expectedAt, deliveryDelayed, stateUpdatedAt }: OrderTracking, order?: HistoryOrder) {
    window.history.replaceState({
      ...(window.history.state?.scope === this.scope ? window.history.state : {}),
      ...(order ? { screen: 'confirm', order, scope: this.scope } : {}),
      orderTracking: { scope: this.scope, no, status, eta, expectedAt, deliveryDelayed, stateUpdatedAt },
    }, '');
  }

  private trackingTarget(): string | null {
    const { screen, signedIn, accountLoading } = this.state;
    if (!signedIn || accountLoading || this.scope !== readCustomerSession()?.user?.id) return null;
    if (screen === 'orders' || screen === 'menu') return 'orders';
    return screen === 'confirm' && !this.state.orderUnavailable ? this.confirmationReference()?.no ?? null : null;
  }

  private onTrackingVisibility = () => {
    if (document.hidden) window.clearTimeout(this.trackingClock);
    else if (this.trackingTarget()) this.forceUpdate();
    void this.refreshTracking();
  };

  private scheduleTrackingClock() {
    window.clearTimeout(this.trackingClock);
    if (!this.trackingTarget() || document.hidden) return;
    const orders = this.trackingTarget() === 'orders' ? this.state.history : [this.confirmationReference()];
    const now = Date.now();
    let nextTick = Infinity;
    for (const order of orders) {
      if (!order || order.deliveryDelayed || !activeOrder(orderStatus(order.status))) continue;
      const remaining = Date.parse(order.expectedAt ?? '') - now;
      if (remaining > 0) nextTick = Math.min(nextTick, remaining % 60_000 || 60_000);
    }
    if (Number.isFinite(nextTick)) this.trackingClock = window.setTimeout(() => this.forceUpdate(), nextTick);
  }

  private refreshTracking = async () => {
    window.clearTimeout(this.trackingTimer);
    const target = this.trackingTarget();
    if (!target || document.hidden) return;
    const screen = this.state.screen;
    if (!navigator.onLine) {
      const active = target === 'orders'
        ? this.state.history.length === 0 || this.state.history.some(order => activeOrder(orderStatus(order.status)))
        : !this.confirmationReference()?.status || activeOrder(orderStatus(this.confirmationReference()?.status));
      if (active) this.setState({ trackingInterrupted: true });
      return;
    }
    const scope = this.scope;
    const pathname = window.location.pathname;
    if (this.trackingRequest?.target === target && this.trackingRequest.scope === scope && this.trackingRequest.screen === screen) return;
    const request = { scope, screen, target };
    this.trackingRequest = request;
    const isCurrent = () => this.trackingRequest === request && scope === this.scope && pathname === window.location.pathname &&
      screen === this.state.screen && target === this.trackingTarget();
    let poll = true;
    let delay = 15_000;
    try {
      if (target === 'orders') {
        const olderActive = this.state.history.slice(ORDER_HISTORY_PAGE_SIZE)
          .filter(order => activeOrder(orderStatus(order.status)));
        const offset = this.historyRefreshOffset < olderActive.length ? this.historyRefreshOffset : 0;
        const refreshNos = olderActive.slice(offset, offset + ORDER_HISTORY_PAGE_SIZE).map(order => order.no);
        const page = await this.fetchOrderHistory(null, refreshNos);
        if (isCurrent()) {
          this.historyRefreshOffset = offset + refreshNos.length;
          this.applyHistoryHead(page);
          this.setState({ trackingInterrupted: false });
        }
        if (olderActive.length <= refreshNos.length &&
            !page.orders.some(order => activeOrder(orderStatus(order.status))) &&
            !page.updates.some(order => activeOrder(orderStatus(order.status)))) delay = 60_000;
      } else {
        const { order } = await customerRequest<{ order: CustomerOrder }>('track', { orderNo: target });
        if (String(order?.orderNo) !== target) throw new Error('Tracking response did not match the order');
        poll = activeOrder(orderStatus(order.status));
        if (isCurrent()) {
          const tracking = trackingDetails(order, this.confirmationReference()?.eta);
          const previous = this.state.lastOrder?.no === target ? this.state.lastOrder : null;
          const confirmedItems = order.confirmedItems ?? order.items;
          const latest: HistoryOrder = {
            ...tracking,
            detail: {
              branch: order.branch, createdAt: order.createdAt, acceptedAt: order.acceptedAt,
              dispatchedAt: order.dispatchedAt, deliveredAt: order.deliveredAt,
              subtotal: order.subtotal, deliveryFee: order.deliveryFee, discount: order.discount,
            },
            when: previous?.when ?? this.t['orders.today'],
            total: Number(order.finalTotal ?? order.total ?? previous?.total ?? 0),
            address: order.address ?? previous?.address,
            lines: Array.isArray(confirmedItems) ? this.presentOrderLines(confirmedItems) : previous?.lines ?? [],
          };
          this.rememberConfirmationTracking(tracking, latest);
          this.setState({ trackingInterrupted: false, lastOrder: latest });
        }
      }
    } catch (cause) {
      const status = cause instanceof CustomerRequestError ? cause.status : null;
      if (screen === 'confirm' && status === 401) {
        if (isCurrent()) this.showSignInFor('orders', validOrderNumber(target) ?? undefined);
        poll = false;
      } else if (screen === 'confirm' && (status === 403 || status === 404)) {
        if (isCurrent()) {
          window.history.replaceState({ screen: 'confirm' }, '');
          this.setState({ orderUnavailable: true, trackingInterrupted: false, lastOrder: null });
        }
        poll = false;
      } else {
        if (isCurrent()) this.setState({ trackingInterrupted: true });
        poll = status !== 401 && status !== 403;
        delay = 30_000;
      }
    } finally {
      const current = isCurrent();
      if (this.trackingRequest === request) this.trackingRequest = null;
      if (current && poll && !document.hidden && navigator.onLine) {
        this.trackingTimer = window.setTimeout(this.refreshTracking, delay);
      }
    }
  };

  private presentOrderLines(items: unknown[]) {
    return snapshotOrderLines(items, sku => {
      const item = this.cfg.items.find(entry => entry.sku === sku || entry.key === sku);
      if (!item) return undefined;
      const choices = this.groupsFor(item).flatMap(group => group.options);
      return {
        name: this.nm(item.name),
        modifierName: id => this.nm(choices.find(choice => choice.key === id)?.name),
      };
    });
  }

  private restoreSavedSelection(item: ItemConfig, options: ReorderReviewLine['options']) {
    const counts = new Map(options);
    const selection: ModifierSelection = {};
    let changed = false;
    for (const group of this.groupsFor(item)) {
      const selected: ModifierCounts = {};
      for (const [index, choice] of group.options.entries()) {
        const count = counts.get(choice.key);
        if (!count) continue;
        counts.delete(choice.key);
        if (choice.enabled === false || count > this.modifierLimit(group, choice)) {
          changed = true;
          continue;
        }
        selected[index] = count;
      }
      const indexes = Object.keys(selected).map(Number);
      const total = Object.values(selected).reduce((sum, count) => sum + count, 0);
      // When the group limit changed, let the customer choose which options to keep.
      if ((group.type === 'one' && indexes.length > 1) || (group.max != null && total > group.max)) {
        changed = true;
        continue;
      }
      if (group.type === 'one') selection[group.key] = indexes[0];
      else if (group.type === 'remove') selection[group.key] = indexes;
      else selection[group.key] = selected;
    }
    return { selection, changed: changed || counts.size > 0 || this.missing(item, selection) > 0 };
  }

  private planReorderLine(id: string, raw: NonNullable<CustomerOrder['items']>[number]):
    { line: CartLine } | { review: ReorderReviewLine } {
    const sku = raw?.sku ?? raw?.itemSku;
    const item = this.cfg.items.find(entry => entry.enabled && (entry.sku ?? entry.key) === sku);
    const quantity = Number(raw?.qty ?? raw?.quantity);
    const qty = Number.isInteger(quantity) && quantity > 0 && quantity <= MAX_CART_LINE_QUANTITY ? quantity : null;
    const savedName = raw?.name ?? raw?.name_snapshot;
    const name = typeof savedName === 'string' && savedName.trim() ? savedName
      : item ? this.nm(item.name) : typeof sku === 'string' && sku ? sku : this.t['orders.savedItem'];
    if (!item || qty === null) return { review: { id, name, qty, itemKey: null, options: [], note: '' } };

    const savedNote = raw.note ?? raw.itemNote ?? raw.item_note;
    const note = typeof savedNote === 'string' ? savedNote : '';
    const modifiers = raw.modifiers ?? raw.modifiers_snapshot ??
      (Array.isArray(raw.optionIds) ? raw.optionIds.map(optionId => ({ optionId })) : []);
    const counts = new Map<string, number>();
    let changed = !Array.isArray(modifiers);
    if (Array.isArray(modifiers)) {
      for (const option of modifiers) {
        const optionId = option?.optionId ?? option?.option_id;
        const count = Number(option?.quantity ?? option?.qty ?? 1);
        if (typeof optionId !== 'string' || !optionId || !Number.isSafeInteger(count) || count < 1) {
          changed = true;
          continue;
        }
        const total = (counts.get(optionId) ?? 0) + count;
        if (!Number.isSafeInteger(total)) changed = true;
        else counts.set(optionId, total);
      }
    }
    const options = [...counts];
    const restored = this.restoreSavedSelection(item, options);
    if (changed || restored.changed || note.length > this.cfg.ordering.itemNoteMaxLength) {
      return { review: { id, name, qty, itemKey: item.key, options, note } };
    }
    return { line: this.createCartLine(item, qty, restored.selection, note) };
  }

  private reorder = async (orderNo: string) => {
    if (this.reorderRequest || this.state.busy || !this.canEditCart()) return;
    const request = { scope: this.scope };
    this.reorderRequest = request;
    const isCurrent = () => this.reorderRequest === request && this.scope === request.scope &&
      readCustomerSession()?.user?.id === request.scope;
    this.setState({ busy: true, error: '' });
    try {
      const { order } = await customerRequest<{ order: CustomerOrder }>('track', { orderNo });
      if (!isCurrent()) return;
      if (String(order?.orderNo) !== orderNo) throw new Error(this.t['orders.reorderUnavailable']);
      const items = order.confirmedItems ?? order.items ?? [];
      if (!Array.isArray(items) || !items.length) throw new Error(this.t['orders.reorderUnavailable']);
      const lines: CartLine[] = [], review: ReorderReviewLine[] = [];
      const prefix = orderNo + ':';
      items.forEach((raw, index) => {
        const restored = this.planReorderLine(prefix + index, raw);
        if ('line' in restored) lines.push(restored.line);
        else review.push(restored.review);
      });
      this.setState((state) => ({
        cart: lines.reduce(mergeCartLine, state.cart),
        reorderReview: [...state.reorderReview.filter(item => !item.id.startsWith(prefix)), ...review],
        quote: null, promoIssue: null, busy: false,
      }));
      this.go('cart');
    } catch (cause) {
      if (isCurrent()) this.fail(cause);
    } finally {
      if (this.reorderRequest === request) this.reorderRequest = null;
    }
  };

  private openProfile = () => {
    if (!this.state.signedIn) return;
    this.setState({ profileDetails: {}, error: '' });
    this.go('profile');
  };

  private saveProfile = async () => {
    if (this.state.busy || !this.state.signedIn) return;
    const { profile, profileDetails } = this.state;
    const firstName = (profileDetails.firstName ?? profile?.firstName ?? '').trim();
    const lastName = (profileDetails.lastName ?? profile?.lastName ?? '').trim();
    if (!firstName || !lastName || firstName.length > 80 || lastName.length > 80) return;
    const birthDraft = this.cfg.quickDesign?.account.askDob === false ? undefined : profileDetails.birthDate;
    const birthDate = birthDraft ? profileBirthDate(birthDraft) : birthDraft;
    if (birthDraft && !birthDate) return;
    const scope = this.scope;
    this.setState({ busy: true, error: '' });
    try {
      const response = await customerRequest<{ customer: CustomerProfile }>('profile-update', {
        firstName, lastName,
        ...(profileDetails.contactEmail !== undefined ? { contactEmail: profileDetails.contactEmail?.trim() || null } : {}),
        birthDate,
        ...(this.cfg.quickDesign?.account.askSex !== false ? { gender: profileDetails.gender } : {}),
      });
      if (scope !== this.scope) return;
      this.setState({ profile: response.customer, profileDetails: {}, busy: false }, () => {
        const destination = this.accountDestination();
        if (destination && profileComplete(response.customer)) this.resumeAccount(destination);
        else if (this.state.screen === 'profile') this.go('account');
      });
    } catch (cause) {
      if (scope === this.scope) this.fail(cause);
    }
  };

  private areaIndexForAddress(address: Pick<CustomerAddress, 'area'>) {
    return this.AREAS.findIndex((area) =>
      area.routingKey === address.area || area.name.ar === address.area || area.name.en === address.area);
  }

  private itemEditValues(edit: ItemEdit, item: ItemConfig): ItemEditorValues | null {
    if (edit.kind === 'cart') {
      const line = this.state.cart.find(entry => entry.editId === edit.id);
      return line ? this.cartEditorValues(item, line) : null;
    }
    const review = this.state.reorderReview.find(line => line.id === edit.id);
    return review ? this.savedItemValues(item, review.qty ?? 1, review.note, review.options) : null;
  }

  private cartEditorValues(item: ItemConfig, line: CartLine): ItemEditorValues {
    const counts = new Map<string, number>();
    for (const id of line.optionIds) counts.set(id, (counts.get(id) ?? 0) + 1);
    return this.savedItemValues(item, line.qty, line.note, [...counts]);
  }

  private savedItemValues(item: ItemConfig, qty: number, note: string, options: ReorderReviewLine['options']): ItemEditorValues {
    const { selection, changed } = this.restoreSavedSelection(item, options);
    const notes = note.slice(0, this.cfg.ordering.itemNoteMaxLength);
    return {
      qty, sel: selection, notes, reviewItemOptions: changed || notes !== note,
    };
  }

  private reviewReorderItem = (id: string) => {
    if (!this.canEditCart()) return;
    const review = this.state.reorderReview.find(line => line.id === id);
    const item = this.itemByKey(review?.itemKey ?? null);
    if (review && item) {
      this.openItem(item.key, { kind: 'reorder', id }, this.savedItemValues(item, review.qty ?? 1, review.note, review.options));
    }
  };

  private skipReorderItem = (id: string) => {
    if (!this.canEditCart()) return;
    this.setState(state => ({ reorderReview: state.reorderReview.filter(line => line.id !== id) }));
  };

  private editCartLine(line: CartLine) {
    const item = this.itemByKey(line.itemKey);
    if (!item || this.state.busy || !this.canEditCart()) return;
    const id = typeof line.editId === 'string' && line.editId ? line.editId : crypto.randomUUID();
    if (id !== line.editId) {
      this.setState(state => ({ cart: state.cart.map(entry => entry === line ? { ...entry, editId: id } : entry) }));
    }
    this.openItem(item.key, { kind: 'cart', id }, this.cartEditorValues(item, line));
  }

  private openItem(
    key: string,
    edit: ItemEdit | null = null,
    values: ItemEditorValues = { sel: {}, qty: 1, notes: '', reviewItemOptions: false },
  ) {
    const item = this.itemByKey(key);
    if (!item) return;
    if (this.state.screen !== 'item') {
      this.itemReturn = this.state.screen;
      this.itemReturnScroll = window.scrollY;
    }
    this.itemEdit = edit;
    this.setState({ screen: 'item', itemKey: key, ...values });
    this.push('item', key);
    if (edit) this.replaceItemRoute(key);
    window.scrollTo(0, 0);
  }

  private backFromItem = () => {
    if (this.itemEdit?.kind === 'cart') window.history.replaceState({ screen: 'cart' }, '', pathFor('cart'));
    else this.push(this.itemReturn);
    this.itemEdit = null;
    this.setState({ screen: this.itemReturn }, () => window.scrollTo(0, this.itemReturnScroll));
  };

  private selectItemSize(item: ItemConfig) {
    if (this.state.itemKey === item.key) return;
    this.setState({ itemKey: item.key, sel: {} });
    this.replaceItemRoute(item.key);
  }

  private replaceItemRoute(key: string) {
    const edit = this.itemEdit ? { itemEdit: this.itemEdit, scope: this.scope } : {};
    window.history.replaceState({ screen: 'item', ...edit }, '', pathFor('item', key));
  }

  /* -------------------------------------------------------------- selection ops */

  private pickOne(group: Group, i: number) {
    this.setState((s) => ({
      sel: { ...s.sel, [group.key]: this.groupMinimum(group) === 0 && asIndex(s.sel[group.key]) === i ? undefined : i },
    }));
  }
  private toggleMany(group: Group, i: number) {
    this.setState((s) => {
      const cur = asList(s.sel[group.key]).slice();
      const at = cur.indexOf(i);
      if (at > -1) cur.splice(at, 1);
      else if (group.max != null && cur.length >= group.max) return null;
      else cur.push(i);
      return { sel: { ...s.sel, [group.key]: cur } };
    });
  }
  private bumpOption(group: Group, i: number, d: number) {
    this.setState((s): Pick<State, 'sel'> | null => {
      const current = asCounts(s.sel[group.key]);
      const next = (current[i] || 0) + d;
      if (next < 0 || (d > 0 && (next > this.modifierLimit(group, group.options[i])
        || (group.max != null && this.quotaCount(current) + d > group.max)))) return null;
      const counts = { ...current };
      if (next === 0) delete counts[i]; else counts[i] = next;
      return { sel: { ...s.sel, [group.key]: counts } };
    });
  }

  /* -------------------------------------------------------------------- the cart */

  private createCartLine(item: ItemConfig, qty: number, selection: ModifierSelection, note: string): CartLine {
    return {
      itemKey: item.key, name: this.nm(item.name), unit: this.unitPrice(item, selection), qty,
      notes: this.summarize(item, selection, note), optionIds: this.optionIds(item, selection), note,
    };
  }

  private addToCart(source?: HTMLElement) {
    if (this.state.screen !== 'item' || !this.canEditCart()) return;
    const item = this.itemByKey(this.state.itemKey);
    if (!item || this.missing(item, this.state.sel) > 0) return;
    const edit = this.itemEdit;
    const line = this.createCartLine(item, this.state.qty, this.state.sel, this.state.notes.trim());
    if (edit?.kind === 'cart') {
      this.setState(state => ({
        cart: state.cart.map(entry => entry.editId === edit.id ? { ...line, editId: edit.id } : entry),
        quote: null,
        promoIssue: null,
      }));
      this.backFromItem();
      return;
    }
    const reviewId = edit?.id;
    if (reviewId && !this.state.reorderReview.some(review => review.id === reviewId)) {
      this.backFromItem();
      return;
    }
    this.setState((s) => ({
      cart: mergeCartLine(s.cart, line), quote: null, promoIssue: null,
      reorderReview: reviewId ? s.reorderReview.filter(review => review.id !== reviewId) : s.reorderReview,
    }));
    if (source) animateCartAddition(source, 120);
    this.backFromItem();
  }

  private quickAdd(key: string, source?: HTMLElement) {
    if (!this.canEditCart()) return;
    const item = this.itemByKey(key);
    if (!item) return;
    if (this.groupsFor(item).length > 0) { this.openItem(key); return; }
    if (source) animateCartAddition(source);
    this.setState((s) => ({
      cart: mergeCartLine(s.cart, {
        itemKey: key, name: this.nm(item.name), unit: item.price, qty: 1, notes: [], optionIds: [], note: '',
      }),
      quote: null,
      promoIssue: null,
    }));
  }

  private lineQty(i: number, d: number) {
    if (!this.canEditCart()) return;
    this.setState((s) => {
      const c = s.cart.slice();
      c[i] = { ...c[i], qty: Math.min(MAX_CART_LINE_QUANTITY, c[i].qty + d) };
      if (c[i].qty <= 0) c.splice(i, 1);
      return { cart: c, quote: null, promoIssue: null };
    });
  }
  private removeLine(i: number) {
    if (!this.canEditCart()) return;
    this.setState((s) => { const c = s.cart.slice(); c.splice(i, 1); return { cart: c, quote: null, promoIssue: null }; });
  }

  get subtotal() {
    return this.state.quote
      ? Number(this.state.quote.subtotal || 0)
      : this.state.cart.reduce((t, l) => t + l.unit * l.qty, 0);
  }
  get area() {
    return this.AREAS[this.state.areaIdx] ?? this.AREAS[0] ?? {
      key: '', routingKey: '', name: { ar: '', en: '' }, deliveryFee: 0, deliveryMinutes: 0, enabled: true, order: 0,
    };
  }
  get freeOver() { return Number(this.cfg.ordering.freeDeliveryOver || 0); }
  get fee() {
    if (this.state.quote) return Number(this.state.quote.deliveryFee || 0);
    return this.freeOver > 0 && this.subtotal >= this.freeOver ? 0 : this.area.deliveryFee;
  }
  get minOrder() { return Number(this.cfg.ordering.minOrder || 0); }
  get belowMin() { return this.minOrder > 0 && this.subtotal < this.minOrder; }
  get discount() { return Number(this.state.quote?.discount || 0); }
  get total() { return this.state.quote?.finalTotal ?? this.subtotal + this.fee; }

  private orderItemsPayload() {
    return this.state.cart.map((line) => ({
      sku: this.itemByKey(line.itemKey)?.sku || line.itemKey,
      qty: line.qty,
      optionIds: line.optionIds,
      note: line.note,
    }));
  }

  private currentAddress(state = this.state) {
    return state.addresses.find((address) => address.id === state.selectedAddressId) || null;
  }

  private checkDeliveryAvailability = async () => {
    const address = this.currentAddress();
    const request = ++this.availabilityRequest;
    if (!address) {
      this.setState({ addressAvailability: null });
      return;
    }
    const scope = this.scope;
    this.setState(state => ({
      addressAvailability: { address, status: 'checking' },
      error: state.error === this.t['checkout.unavailable'] ? '' : state.error,
    }));
    let result: AddressAvailability;
    try {
      const { availability } = await customerRequest<{ availability: DeliveryAvailability }>('delivery-availability', {
        addressId: address.id,
      });
      if (availability?.available === false) {
        result = { address, status: 'unavailable' };
      } else if (availability?.available === true && Number.isInteger(availability.eta) && availability.eta > 0) {
        result = { address, status: 'available', eta: availability.eta };
      } else {
        result = { address, status: 'error' };
      }
    } catch {
      result = { address, status: 'error' };
    }
    if (request === this.availabilityRequest && scope === this.scope && address === this.currentAddress()) {
      this.setState({ addressAvailability: result });
    }
  };

  private openAddressPicker = () => {
    if (!this.state.busy && this.canEditCart()) this.setState({ addressPickerOpen: true });
  };

  private selectAddress(address: CustomerAddress) {
    if (!this.canEditCart()) return;
    const areaIdx = this.areaIndexForAddress(address);
    if (areaIdx < 0) return;
    const reselected = address === this.currentAddress();
    const recovery = this.state.deliveryRecovery;
    rememberAddressChoice(this.scope, address.id);
    this.setState({
      selectedAddressId: address.id, areaIdx, quote: null, deliveryRecovery: null, priceReview: null, promoIssue: null, addressPickerOpen: false,
    }, () => {
      if (reselected) void this.checkDeliveryAvailability();
      if (this.state.screen === 'checkout' || recovery?.target === 'checkout') void this.reviewCheckout();
      else if (this.state.screen === 'cart' && this.resumePromo) void this.applyPromo();
      else if (recovery && this.state.screen === 'cart') void this.requestCheckoutQuote('cart');
    });
  }

  private openAddressForm = (address?: CustomerAddress) => {
    if (!this.canEditCart()) return;
    this.addressReturn = this.state.screen === 'address' ? 'menu' : this.state.screen;
    const route = this.state.signedIn ? 'address' : 'signin';
    this.push(route);
    this.setState((state) => ({
      screen: route,
      addressPickerOpen: false,
      editingAddressId: address?.id ?? null,
      addressMapOpen: false,
      addressPin: address?.hasMapPin && typeof address.latitude === 'number' && typeof address.longitude === 'number'
        ? { latitude: address.latitude, longitude: address.longitude, routingKey: address.area } : null,
      addressRemoval: null,
      desiredAfterAuth: route === 'signin' ? 'address' : null,
      addressAreaIdx: address ? Math.max(0, this.areaIndexForAddress(address)) : state.areaIdx,
      addr: {
        street: address?.street ?? '', landmark: address?.details ?? '',
        label: address?.label || { ar: 'البيت', en: 'Home' },
      },
    }), () => window.scrollTo(0, 0));
  };

  private backFromAddress = () => {
    this.push(this.addressReturn);
    this.setState({ screen: this.addressReturn, addressPickerOpen: this.addressReturn !== 'addresses', editingAddressId: null, addressRemoval: null, addressAreaIdx: null,
      addressMapOpen: false, addressPin: null });
  };

  private confirmAddressPin = (pin: ConfirmedDeliveryPin) => {
    const index = this.areaIndexForAddress({ area: pin.routingKey });
    this.setState({ addressPin: pin, addressMapOpen: false, addressAreaIdx: index < 0 ? null : index, error: '' });
  };

  private askToRemoveAddress = () => {
    if (this.state.busy || !this.canEditCart() ||
        !this.state.addresses.some(address => address.id === this.state.editingAddressId)) return;
    this.setState({ addressRemoval: 'confirm', error: '' });
  };

  private cancelAddressRemoval = () => {
    if (this.state.addressRemoval !== 'removing') this.setState({ addressRemoval: null });
  };

  private removeAddress = async () => {
    const scope = this.scope;
    const { editingAddressId: id, addressRemoval, busy } = this.state;
    if (!id || !addressRemoval || busy || !this.canEditCart() || readCustomerSession()?.user?.id !== scope) return;
    const sameAccount = () => this.scope === scope && readCustomerSession()?.user?.id === scope;
    const stillEditing = () => this.state.screen === 'address' && this.state.editingAddressId === id && this.state.addressRemoval !== null;
    this.setState({ busy: true, addressRemoval: 'removing' });
    try {
      const { addresses } = await customerRequest<{ addresses: CustomerAddress[] }>('address-delete', { id });
      if (!sameAccount()) return;
      if (!Array.isArray(addresses) || addresses.some(address => address.id === id)) throw new Error('Address removal was not confirmed');
      const selected = this.state.selectedAddressId;
      const selectionRemoved = selected !== null && !addresses.some(address => address.id === selected);
      if (selectionRemoved) rememberAddressChoice(scope, null);
      const editing = stillEditing();
      const returnTo = editing ? this.addressReturn : this.state.screen;
      const target = selectionRemoved && returnTo === 'checkout' ? 'cart' : returnTo;
      const showPicker = editing || target !== this.state.screen;
      this.setState(state => ({
        addresses, busy: false,
        selectedAddressId: selectionRemoved ? null : state.selectedAddressId,
        quote: selectionRemoved ? null : state.quote,
        deliveryRecovery: selectionRemoved ? null : state.deliveryRecovery,
        priceReview: selectionRemoved ? null : state.priceReview,
        promoIssue: selectionRemoved ? null : state.promoIssue,
        screen: target, addressPickerOpen: target !== 'addresses' && (showPicker || state.addressPickerOpen),
        editingAddressId: editing ? null : state.editingAddressId,
        addressAreaIdx: editing ? null : state.addressAreaIdx,
        addressRemoval: null,
        addressMapOpen: editing ? false : state.addressMapOpen,
        addressPin: editing ? null : state.addressPin,
      }));
      if (showPicker) this.push(target);
    } catch {
      if (sameAccount()) this.setState({ busy: false, addressRemoval: stillEditing() ? 'error' : null });
    }
  };

  private updatePromo(promo: string) {
    if (!this.canEditCart()) return;
    this.resumePromo = false;
    this.setState({ promo, promoIssue: null, quote: null, priceReview: null });
  }

  private removePromo = () => {
    const issue = this.state.promoIssue;
    if (issue?.key !== 'cart.promoFirstOrder' || !issue.previous) {
      this.updatePromo('');
      return;
    }
    if (this.state.busy || !this.canEditCart()) return;
    this.setState({ promo: '', promoIssue: null, quote: null, priceReview: issue.previous },
      () => { void this.reviewCheckout(); });
  };

  private applyPromo = async () => {
    if (this.state.screen !== 'cart' || !this.state.promo.trim() || !this.state.cart.length ||
        this.state.busy || this.state.accountLoading || !this.canEditCart()) return;
    if (!this.state.signedIn) {
      this.resumePromo = true;
      this.setState({ desiredAfterAuth: 'cart', screen: 'signin', authError: '' });
      this.push('signin');
      return;
    }
    if (!this.currentAddress()) {
      this.resumePromo = true;
      this.setState({ promoIssue: { key: 'cart.promoNeedsAddress' } });
      this.openAddressPicker();
      return;
    }
    this.resumePromo = false;
    await this.requestCheckoutQuote('cart', 'promo');
  };

  private reviewCheckout = async () => {
    if (this.state.pendingOrder) { await this.placeOrder(); return; }
    if (this.state.orderingPaused || !this.state.cart.length || this.state.busy || this.state.accountLoading ||
        (this.belowMin && this.state.screen !== 'checkout')) return;
    if (!this.state.signedIn) {
      this.setState({ desiredAfterAuth: 'checkout', screen: 'signin', authError: '' });
      this.push('signin');
      return;
    }
    if (!profileComplete(this.state.profile)) {
      this.showAccountSetup({ screen: 'checkout' });
      if (!this.state.profile) void this.retryAccountSetup();
      return;
    }
    if (!this.currentAddress()) { this.openAddressPicker(); return; }
    await this.requestCheckoutQuote();
  };

  private async requestCheckoutQuote(target: Screen = 'checkout', reason: 'checkout' | 'promo' | 'address' = 'checkout') {
    const scope = this.scope;
    const { cart, selectedAddressId, screen, promo } = this.state;
    const address = this.currentAddress();
    if (!cart.length || !selectedAddressId || !address) return;
    const currentContext = () => readCustomerSession()?.user?.id === scope && this.scope === scope &&
      this.state.screen === screen && this.state.cart === cart && this.state.promo === promo &&
      this.state.selectedAddressId === selectedAddressId && this.currentAddress() === address;
    this.setState({ busy: true, error: '', quote: null, promoIssue: null });
    try {
      const body = await customerRequest<{ quote: TrustedQuote }>('quote', {
        serviceType: 'delivery',
        addressId: selectedAddressId,
        items: this.orderItemsPayload(),
        promoCode: promo.trim(),
        deliveryWhen: 'now',
      });
      if (!currentContext()) return;
      if (!checkoutAmounts(body.quote?.subtotal, body.quote?.finalTotal)) throw new Error(this.t['checkout.priceRefreshFailed']);
      if (promo.trim() && !body.quote.promoCode) {
        this.setState({ quote: null, deliveryRecovery: null, promoIssue: { key: 'cart.promoInvalid' } });
        if (screen === 'checkout') this.go('cart');
        return;
      }
      this.availabilityRequest += 1;
      this.setState({ quote: body.quote, screen: target, deliveryRecovery: null,
        addressAvailability: { address, status: 'available', eta: Number(body.quote.eta) } });
      this.push(target);
      if (screen !== target) window.scrollTo(0, 0);
    } catch (cause) {
      if (currentContext()) {
        if (this.recoverDelivery(cause, target, selectedAddressId)) return;
        const promoIssue = promo.trim() ? promoRejection(cause) : null;
        if (promoIssue) {
          this.setState({ quote: null, deliveryRecovery: null, promoIssue });
          if (screen === 'checkout') this.go('cart');
          return;
        }
        const unavailable = !(cause instanceof CustomerRequestError) || cause.status >= 500;
        if (reason === 'promo' && unavailable) {
          this.setState({ quote: null, promoIssue: { key: 'cart.promoCheckFailed' } });
          return;
        }
        if (this.cartValidationError(cause)) {
          this.setState({ deliveryRecovery: null });
          if (screen === 'checkout') this.go('cart');
        }
        if (reason === 'address' && unavailable) this.fail(new Error(this.t['checkout.deliveryRefreshFailed']));
        else this.fail(this.state.priceReview && unavailable ? new Error(this.t['checkout.priceRefreshFailed']) : cause);
      }
    } finally {
      if (this.scope === scope) this.setState({ busy: false });
    }
  }

  private placeOrder = async () => {
    if (this.props.editorPreview || this.state.busy || this.submitting) return;
    if (!readCustomerSession()?.user?.id || this.scope !== readCustomerSession()?.user?.id) {
      this.go('signin'); return;
    }
    this.submitting = true;
    this.setState({ busy: true, error: '', orderFailureOpen: false });
    const scope = this.scope;
    const submitScreen = this.state.screen;
    let pending: PendingOrder | undefined;
    try {
      // Check the immutable envelope before quoting: the server may have already
      // created the order even though its response never reached this browser.
      pending = await window.CustomerSubmission.peek(scope) || this.state.pendingOrder || undefined;
      if (!pending) {
        if (this.state.orderingPaused) return;
        const address = this.currentAddress();
        if (!this.state.quote || !address) {
          this.submitting = false;
          this.setState({ busy: false }, () => { void this.reviewCheckout(); });
          return;
        }
        pending = await window.CustomerSubmission.begin(scope, {
          platform: 'web', clientRequestId: crypto.randomUUID(), serviceType: 'delivery',
          addressId: address.id, items: this.orderItemsPayload(),
          promoCode: this.state.quote.promoCode || '', deliveryWhen: 'now', generalNotes: this.state.orderNote.trim(),
          expectedSubtotal: this.state.quote.subtotal, expectedTotal: this.state.quote.finalTotal,
        }, { cart: this.state.cart, orderNote: this.state.orderNote, promo: this.state.promo, reorderReview: this.state.reorderReview });
      }
      this.setState({ pendingOrder: pending });
      const body = pending.response || await customerRequest<{ order: CustomerOrder }>('create-order', pending.payload);
      if (!body.order?.orderNo) throw new Error('Order confirmation was incomplete. Please retry.');
      if (!pending.response) await window.CustomerSubmission.confirm(scope, pending.payload.clientRequestId, body);
      const created = body.order;
      const items = Array.isArray(created.items) ? created.items : (pending.draft?.cart || this.state.cart).map(line => ({
        sku: line.itemKey,
        name: line.name,
        qty: line.qty,
        note: line.note,
        modifiers: line.optionIds.map(optionId => ({ optionId })),
      }));
      const order: HistoryOrder = {
        ...trackingDetails(created), when: this.t['orders.today'],
        total: Number(created.finalTotal || 0), status: String(created.status || 'waiting'),
        address: created.address,
        lines: this.presentOrderLines(items),
      };
      // Persist the empty cart before removing the confirmed recovery record.
      saveDraft(scope, emptyDraft());
      await window.CustomerSubmission.finish(scope, pending.payload.clientRequestId);
      if (scope !== this.scope) return;
      this.setState(s => ({
        lastOrder: order, history: [order].concat(s.history.filter(o => o.no !== order.no)),
        viewedOrderNo: null, orderUnavailable: false,
        ...emptyDraft(), quote: null, deliveryRecovery: null, priceReview: null, promoIssue: null, screen: 'confirm', busy: false, pendingOrder: null,
      }));
      sessionStorage.removeItem('cc.customer.pending-order.v1');
      this.push('confirm');
      window.history.replaceState({ screen: 'confirm', scope, order }, '', pathFor('confirm'));
      window.scrollTo(0, 0);
      this.rememberConfirmationTracking(order);
      if (this.flag('notificationsAvailable', false) && navigator.userActivation?.isActive &&
          'Notification' in window && Notification.permission === 'default' &&
          !localStorage.getItem('cc.order-notification-asked.' + scope)) {
        localStorage.setItem('cc.order-notification-asked.' + scope, '1');
        void this.toggleOrderNotifications();
      }
      void this.refreshTracking();
    } catch (cause) {
      // Only definite validation rejection permits a new request. Network
      // failures, 5xx and idempotency conflicts retain the original envelope.
      if (pending && cause instanceof CustomerRequestError && cause.status === 422) {
        await window.CustomerSubmission.reject(scope, pending.payload.clientRequestId);
        if (scope !== this.scope || readCustomerSession()?.user?.id !== scope) return;
        this.setState({ pendingOrder: null, quote: null });
        if (this.recoverDelivery(cause, 'checkout', pending.payload.addressId)) return;
        let promoIssue = promoRejection(cause);
        if (promoIssue?.key === 'cart.promoFirstOrder') {
          const previous = checkoutAmounts(pending.payload.expectedSubtotal, pending.payload.expectedTotal);
          if (previous) promoIssue = { ...promoIssue, previous };
        }
        const priceReview = this.state.screen === submitScreen && /^Checkout total changed\./.test(cause.message)
          ? checkoutAmounts(pending.payload.expectedSubtotal, pending.payload.expectedTotal) : null;
        this.setState({ deliveryRecovery: null, promoIssue, priceReview });
        if (promoIssue) { this.go('cart'); return; }
        if (priceReview && this.state.selectedAddressId && this.state.cart.length) {
          await this.requestCheckoutQuote();
          return;
        }
        if (this.cartValidationError(cause)) this.go('cart');
      }
      if (pending && this.scope === scope && this.state.screen === submitScreen &&
          (!(cause instanceof CustomerRequestError) || cause.status >= 500)) this.setState({ orderFailureOpen: true });
      else this.fail(cause);
    } finally {
      this.submitting = false;
      this.setState({ busy: false });
    }
  };

  private saveAddress = async () => {
    if (this.state.busy || !this.canEditCart()) return;
    if (!this.state.signedIn) {
      this.setState({ desiredAfterAuth: 'address', screen: 'signin' }); this.push('signin'); return;
    }
    const street = this.nm(this.state.addr.street).trim();
    if (!street) {
      this.setState({ error: this.props.locale === 'ar' ? 'أدخل اسم الشارع.' : 'Enter the street.' }); return;
    }
    const areaIdx = this.state.addressAreaIdx ?? this.state.areaIdx;
    const area = this.AREAS[areaIdx];
    const mapPin = this.state.addressPin;
    if (!mapPin && !area) return;
    const scope = this.scope;
    const { editingAddressId } = this.state;
    const previous = this.state.addresses.find((address) => address.id === editingAddressId);
    const requestedDefault = this.state.addr.useAsDefault;
    if (editingAddressId && !previous) {
      this.setState({ error: this.t['address.saveFailed'] });
      return;
    }
    const sameAccount = () => this.scope === scope && readCustomerSession()?.user?.id === scope;
    this.setState({ busy: true, error: '' });
    const preserveCoordinates = previous && this.areaIndexForAddress(previous) === areaIdx;
    try {
      const body = await customerRequest<{ address: CustomerAddress; addresses: CustomerAddress[] }>('address-save', {
        id: previous?.id,
        label: this.nm(this.state.addr.label),
        area: mapPin?.routingKey || area?.routingKey || this.nm(area?.name),
        street,
        details: this.nm(this.state.addr.landmark),
        ...(mapPin ? { useMapPin: true, latitude: mapPin.latitude, longitude: mapPin.longitude } : {
          latitude: preserveCoordinates ? previous.latitude : undefined,
          longitude: preserveCoordinates ? previous.longitude : undefined,
        }),
      });
      if (!sameAccount()) return;
      if (!Array.isArray(body.addresses) || !body.address?.id ||
          (editingAddressId && body.address.id !== editingAddressId) ||
          !body.addresses.some(address => address.id === body.address.id)) throw new Error(this.t['address.saveFailed']);
      const editing = this.state.screen === 'address' && this.state.editingAddressId === editingAddressId;
      const currentId = this.state.selectedAddressId;
      let preferred = currentId ?? (!editingAddressId && editing ? body.address.id : null);
      if (editing && previous && requestedDefault !== undefined) {
        if (requestedDefault) preferred = previous.id;
        else if (currentId === previous.id) preferred = body.addresses.find(address => address.id !== previous.id)?.id ?? previous.id;
      }
      const chosen = body.addresses.find(address => address.id === preferred);
      const selectedAddressId = chosen?.id ?? null;
      const selectedChanged = selectedAddressId !== currentId || selectedAddressId === body.address.id;
      if (selectedChanged) rememberAddressChoice(scope, selectedAddressId);
      const returnTo = editing ? this.addressReturn : this.state.screen;
      const target = selectedChanged && !chosen && returnTo === 'checkout' ? 'cart' : returnTo;
      if (editing || target !== this.state.screen) this.push(target);
      this.setState(state => ({
        addresses: body.addresses, selectedAddressId, busy: false, screen: target,
        areaIdx: chosen ? Math.max(0, this.areaIndexForAddress(chosen)) : state.areaIdx,
        quote: selectedChanged ? null : state.quote,
        deliveryRecovery: selectedChanged ? null : state.deliveryRecovery,
        priceReview: selectedChanged ? null : state.priceReview,
        promoIssue: selectedChanged ? null : state.promoIssue,
        addressPickerOpen: (!chosen && returnTo === 'checkout') || state.addressPickerOpen,
        editingAddressId: editing ? null : state.editingAddressId,
        addressRemoval: editing ? null : state.addressRemoval,
        addressAreaIdx: editing ? null : state.addressAreaIdx,
        addressMapOpen: editing ? false : state.addressMapOpen,
        addressPin: editing ? null : state.addressPin,
      }), () => {
        if (!selectedChanged || !chosen) return;
        if (target === 'cart' && this.resumePromo) void this.applyPromo();
        else if (this.state.cart.length) void this.requestCheckoutQuote(target, 'address');
      });
    } catch (cause) { if (sameAccount()) this.fail(cause); }
  };

  private resendIn() {
    return Math.max(0, Math.ceil((this.state.resendAvailableAt - Date.now()) / 1000));
  }

  private codeExpiresAt = 0;
  private codeAttempts = new Map<string, { rejects: number; lockedUntil: number }>();

  private lockSeconds(phone = this.state.sentPhone) {
    return Math.max(0, Math.ceil(((this.codeAttempts.get(phone)?.lockedUntil ?? 0) - Date.now()) / 1000));
  }

  private refreshResendCountdown = () => {
    window.clearTimeout(this.phoneResendTimer);
    if (!this.resendIn() && !this.lockSeconds() && this.codeExpiresAt <= Date.now()) return;
    this.phoneResendTimer = window.setTimeout(() => {
      this.forceUpdate();
      this.refreshResendCountdown();
    }, 1000);
  };

  private changeSignInPhone = () => {
    if (this.state.busy) return;
    this.setState({ screen: 'signin', code: '', authError: '' });
    this.push('signin', returnOrderNumber(window.location.search));
  };

  private sendPhoneCode = async () => {
    if (this.props.editorPreview) return;
    const { screen, phoneInput, sentPhone, busy } = this.state;
    const phone = screen === 'phone-code' ? sentPhone : normalizeIraqiMobile(phoneInput);
    if (busy || !phone) return;
    if (this.lockSeconds(phone)) {
      this.setState({ authError: 'محاولات كثيرة. حاول مرة أخرى بعد انتهاء الانتظار.' });
      return;
    }
    const orderNo = returnOrderNumber(window.location.search);
    if (phone === sentPhone && this.resendIn()) {
      if (screen === 'signin') {
        this.setState({ screen: 'phone-code', authError: '' });
        this.push('phone-code', orderNo);
      }
      return;
    }
    this.setState({ busy: true, authError: '' });
    try {
      await sendCustomerWhatsAppCode(phone);
      this.codeExpiresAt = Date.now() + PHONE_CODE_VALID_MS;
      this.codeAttempts.delete(phone);
      const stillSigningIn = this.state.screen === screen;
      if (stillSigningIn) this.push('phone-code', orderNo);
      this.setState({
        sentPhone: phone, code: '', busy: false, resendAvailableAt: Date.now() + PHONE_RESEND_SECONDS * 1000,
        screen: stillSigningIn ? 'phone-code' : this.state.screen,
      }, this.refreshResendCountdown);
    } catch (cause) {
      const rateLimited = cause instanceof CustomerRequestError && cause.status === 429;
      this.setState({ busy: false, authError: this.t[rateLimited ? 'otp.rateLimited' : 'otp.sendFailed'] });
    }
  };

  private accountDestination(): AccountDestination | null {
    const state = window.history.state;
    return state?.screen === 'profile' ? state.accountDestination ?? null : null;
  }

  private showAccountSetup(destination: AccountDestination) {
    window.history.replaceState({ screen: 'profile', accountDestination: destination }, '', pathFor('profile'));
    this.setState({ screen: 'profile', signedIn: true, busy: false, profileDetails: {}, error: '' });
  }

  private retryAccountSetup = async () => {
    const destination = this.accountDestination();
    if (!destination) return;
    const scope = this.scope;
    this.setState({ accountLoading: true, error: '' });
    const profile = await this.loadAccount();
    const current = this.accountDestination();
    if (scope !== this.scope || current?.screen !== destination.screen || current?.orderNo !== destination.orderNo ||
        !profileComplete(profile)) return;
    this.resumeAccount(destination);
  };

  private resumeAccount({ screen: target, orderNo }: AccountDestination) {
    const resume = target === 'checkout' ? 'cart' : target;
    if (!orderNo) this.push(resume);
    this.setState({ desiredAfterAuth: null, screen: resume }, () => {
      if (orderNo) this.openOrder(orderNo);
      else if (target === 'checkout') void this.reviewCheckout();
      else if (resume === 'cart' && this.resumePromo) void this.applyPromo();
    });
  }

  private submitPhoneCode = async () => {
    if (this.props.editorPreview) return;
    const { sentPhone, code, busy } = this.state;
    if (busy || !sentPhone || code.length !== PHONE_CODE_LENGTH || this.lockSeconds()) return;
    if (this.codeExpiresAt && this.codeExpiresAt <= Date.now()) {
      this.setState({ authError: 'انتهت صلاحية الرمز. اطلب رمزاً جديداً.' });
      return;
    }
    const destination: AccountDestination = {
      screen: this.state.desiredAfterAuth || 'menu',
      orderNo: returnOrderNumber(window.location.search) ?? undefined,
    };
    this.setState({ busy: true, authError: '' });
    try {
      const scope = await verifyCustomerWhatsAppCode(sentPhone, code);
      this.codeAttempts.delete(sentPhone);
      this.codeExpiresAt = 0;
      const guest = this.scope === 'guest' ? { cart: this.state.cart, orderNote: this.state.orderNote, promo: this.state.promo } : null;
      const draft = readDraft(scope);
      const adopted = guest?.cart.length ? {
        cart: guest.cart.reduce(mergeCartLine, draft.cart),
        orderNote: guest.orderNote || draft.orderNote,
        promo: guest.promo || draft.promo,
        reorderReview: draft.reorderReview,
      } : draft;
      saveDraft(scope, adopted);
      this.scope = scope;
      this.setState({ notif: notificationsOn(scope) });
      this.historyPageRequest = null;
      this.reorderRequest = null;
      this.historyRefreshOffset = 0;
      this.setState({ ...adopted, ...emptyHistory, quote: null, deliveryRecovery: null, priceReview: null, promoIssue: null,
        pendingOrder: null, lastOrder: null, code: '', sentPhone: '', resendAvailableAt: 0, accountLoading: true });
      localStorage.removeItem(draftKey('guest'));
      this.showAccountSetup(destination);
      await this.restorePending();
      await this.retryAccountSetup();
    } catch (cause) {
      const rateLimited = cause instanceof CustomerRequestError && cause.status === 429;
      const invalidCode = cause instanceof CustomerRequestError && (cause.code === 'otp_expired' || [400, 403].includes(cause.status));
      const rejects = (this.codeAttempts.get(sentPhone)?.rejects ?? 0) + (invalidCode ? 1 : 0);
      const locked = rateLimited || rejects >= PHONE_CODE_MAX_ATTEMPTS;
      if (invalidCode || rateLimited) this.codeAttempts.set(sentPhone, { rejects, lockedUntil: locked ? Date.now() + PHONE_CODE_VALID_MS : 0 });
      const remaining = PHONE_CODE_MAX_ATTEMPTS - rejects;
      const authError = locked ? '' : invalidCode ? `الرمز غير صحيح. المحاولات المتبقية: ${remaining}` : this.t['otp.verifyFailed'];
      this.setState({ authError, busy: false, code: invalidCode ? '' : code }, this.refreshResendCountdown);
    }
  };

  private deleteMyAccount = async () => {
    const scope = this.scope;
    if (this.props.editorPreview || this.submitting || this.changingNotifications || scope !== readCustomerSession()?.user?.id) {
      throw new Error('تعذّر حذف الحساب الآن.');
    }
    const result = await customerRequest<{ deleted: boolean }>('account-delete', { confirm: true, expectedAccount: scope });
    if (result.deleted !== true) throw new Error('تعذّر حذف الحساب.');
    localStorage.removeItem(draftKey(scope));
    localStorage.removeItem(addressChoiceKey(scope));
    localStorage.removeItem('cc.order-notifications.' + scope);
    localStorage.removeItem('cc.order-notification-asked.' + scope);
    const pending = await window.CustomerSubmission.peek(scope).catch(() => undefined);
    if (pending) await window.CustomerSubmission.finish(scope, pending.payload.clientRequestId).catch(() => undefined);
    if (readCustomerSession()?.user?.id !== scope) return;
    saveCustomerSession(null);
    localStorage.removeItem('cc.welcome.completed');
    window.location.replace('/');
  };

  private accountAction = async () => {
    if (this.submitting || this.changingNotifications) return;
    if (!this.state.signedIn) {
      this.setState({ screen: 'signin', authError: '', desiredAfterAuth: 'account' }); this.push('signin'); return;
    }
    if (this.state.notif) await disableOrderNotifications(this.scope).catch(() => undefined);
    await signOutCustomer();
    this.resumePromo = false;
    this.scope = 'guest';
    this.historyPageRequest = null;
    this.reorderRequest = null;
    this.historyRefreshOffset = 0;
    this.setState({ ...emptyDraft(), ...emptyHistory, quote: null, deliveryRecovery: null, priceReview: null, promoIssue: null, pendingOrder: null, signedIn: false, accountLoading: false, profile: null, addresses: [], selectedAddressId: null, editingAddressId: null, addressRemoval: null, lastOrder: null, viewedOrderNo: null, orderUnavailable: false, screen: 'signin', authError: '', code: '', sentPhone: '', resendAvailableAt: 0, notif: false });
    this.push('signin');
  };

  /* ---------------------------------------------------------------- view model */

  private motionScreen?: MotionScreen;
  private navigation: ViewModel['navigation'];
  private changingNotifications = false;

  private toggleOrderNotifications = async () => {
    if (!this.state.signedIn) { await this.accountAction(); return; }
    if (this.changingNotifications) return;
    if (!this.flag('notificationsAvailable', false)) {
      this.setState({ error: 'إشعارات الطلب غير متوفرة حالياً.' });
      return;
    }
    this.changingNotifications = true;
    const scope = this.scope;
    try {
      if (this.state.notif) {
        await disableOrderNotifications(scope);
        if (this.scope === scope) this.setState({ notif: false });
      } else {
        const enabled = await enableOrderNotifications(scope);
        if (this.scope === scope) this.setState({ notif: enabled,
          error: enabled ? '' : 'اسمح بإشعارات الموقع من إعدادات المتصفح.' });
      }
    } catch {
      if (this.scope === scope) this.setState({ error: 'تعذّر تحديث إعداد الإشعارات. حاول مرة أخرى.' });
    } finally {
      this.changingNotifications = false;
    }
  };

  buildViewModel(): ViewModel {
    const s = this.state;
    const firstName = s.profileDetails.firstName ?? s.profile?.firstName ?? '';
    const lastName = s.profileDetails.lastName ?? s.profile?.lastName ?? '';
    const address = this.currentAddress();
    const availability = address && s.addressAvailability?.address === address ? s.addressAvailability : null;
    const deliveryStatus = availability?.status ?? (address ? 'checking' : null);
    const t = this.t;
    const confirmationReference = s.screen === 'confirm' ? this.confirmationReference() : null;
    const confirmationNo = confirmationReference?.no ?? null;
    const confirmation = s.lastOrder?.no === confirmationNo ? s.lastOrder : null;
    const confirmationStatus = orderStatus(confirmationReference?.status ?? confirmation?.status);
    const complaintOrder = s.screen === 'complaint' ? window.history.state?.complaintOrder : null;
    const A = this.area;
    const addressAreaIdx = s.addressAreaIdx ?? s.areaIdx;
    const cashOnly = !this.flag('cardPayment', false);
    const items = this.ITEMS;
    const categories = this.CATS;
    const confirmationDelayed = confirmationStatus === 'waiting' && confirmationReference?.deliveryDelayed === true;
    const trackedEta = confirmationReference?.eta;
    const confirmationEta = trackedEta === undefined ? confirmation?.eta ?? null : trackedEta;
    const now = Date.now();
    const confirmationEstimate = !confirmationDelayed && activeOrder(confirmationStatus)
      ? deliveryEstimate(confirmationEta, confirmationReference?.expectedAt, now) : { minutes: null, overdue: false };
    const isLanding = s.screen === 'menu';
    let motionScreen: MotionScreen = s.screen;
    if (s.screen === 'confirm' && s.viewedOrderNo) motionScreen = 'order-detail';
    if (s.screen === 'address' && s.addressMapOpen) motionScreen = 'map';
    if (s.screen === 'profile' && this.accountDestination()) motionScreen = 'account-setup';
    if (this.motionScreen && this.motionScreen !== motionScreen) {
      const previousDepth = screenDepth[this.motionScreen];
      const nextDepth = screenDepth[motionScreen];
      this.navigation = s.screen === 'item' ? 'item'
        : previousDepth === 0 && nextDepth === 0 ? 'tab'
          : nextDepth > previousDepth ? 'forward' : nextDepth < previousDepth ? 'back' : 'fade';
    }
    this.motionScreen = motionScreen;
    const activeCategory = categories[s.cat];
    const categoryByKey = new Map(categories.map((category) => [category.key, category]));
    const featuredKey = this.cfg.sections['home.featured']?.itemKey;
    const quickHome = this.cfg.quickDesign?.home;
    const configuredFeature = items.find((it) => it.key === featuredKey || it.name.ar === quickHome?.offerWeek.item);
    const family = isLanding ? items.filter((it) => /^(وجبة|طبق|كيلو)|10 قطع/.test(it.name.ar)) : [];
    const featured = configuredFeature || family.find((it) => /^طبق.*ستي\s*سنتر/.test(it.name.ar)) || family[0] || items[0];
    const iconFor = (category?: typeof activeCategory) => categoryIllustration(
      category ? `${category.name.en} ${category.name.ar}` : '',
    );
    const products = groupCatalogProducts(items);
    const productByItem = new Map<string, CatalogProduct>();
    for (const product of products) {
      productByItem.set(product.item.key, product);
      for (const size of product.variants) productByItem.set(size.item.key, product);
    }
    const quantities = new Map<string, number>();
    for (const line of s.cart) quantities.set(line.itemKey, (quantities.get(line.itemKey) ?? 0) + line.qty);
    const toMenuItem = ({ item: it, title, variants }: CatalogProduct): MenuItemVM => ({
      key: it.key, n: this.nm(title), d: this.nm(it.description), price: money(it.price),
      prices: variants.map(({ item: variant, label }) => ({ label: this.nm(label), price: money(variant.price) })),
      image: it.image || `item.${it.key}`,
      icon: iconFor(categoryByKey.get(it.category)),
      tag: it.tag ? this.nm(it.tag) : '',
      cartQuantity: variants.length
        ? variants.reduce((total, size) => total + (quantities.get(size.item.key) ?? 0), 0)
        : quantities.get(it.key) ?? 0,
      open: () => this.openItem(it.key),
      add: (source) => variants.length ? this.openItem(it.key) : this.quickAdd(it.key, source),
    });

    const itemsByCategory = new Map<string, MenuItemVM[]>();
    if (s.screen === 'catalog') {
      const query = s.menuQuery.trim().toLocaleLowerCase('ar');
      for (const product of products) {
        if (query && ![product.title.ar, product.item.name.ar, product.item.description.ar,
          categoryByKey.get(product.item.category)?.name.ar || ''].some((part) => part.toLocaleLowerCase('ar').includes(query))) continue;
        const list = itemsByCategory.get(product.item.category) || [];
        list.push(toMenuItem(product));
        itemsByCategory.set(product.item.category, list);
      }
    }
    const homePicks = isLanding ? categories.flatMap((category) => {
      const pick = products.find(({ item: it }) => it.category === category.key);
      return pick ? [pick] : [];
    }).slice(0, 6) : [];

    const item = this.itemByKey(s.itemKey);
    const addressBeingEdited = s.screen === 'address' && s.addresses.find(address => address.id === s.editingAddressId);
    const editingCart = this.itemEdit?.kind === 'cart';
    const showPromoSection = sectionVisible(this.cfg, 'cart.promo') && this.flag('promoCodes', true);
    const promoCode = s.quote?.promoCode || '';
    const checkoutAmountsToShow = s.quote ?? checkoutAmounts(
      s.pendingOrder?.payload.expectedSubtotal, s.pendingOrder?.payload.expectedTotal,
    );
    const checkoutLineTotals = s.screen === 'checkout' && s.quote ? quotedLineTotals(s.quote, this.orderItemsPayload()) : [];
    const rounding = s.quote ? s.quote.finalTotal - Math.max(0, s.quote.subtotal + s.quote.deliveryFee - s.quote.discount) : 0;
    const itemProduct = item ? productByItem.get(item.key) : undefined;
    const miss = item ? this.missing(item, s.sel) : 0;

    const ink = '#201e1d';
    const red = 'var(--color-accent)';
    const div = 'var(--color-divider)';
    const grey = 'var(--color-neutral-600)';

    const groups: GroupVM[] = this.groupsFor(item).map((g): GroupVM => {
      const v = s.sel[g.key];
      const common = {
        name: this.nm(g.name),
        isPick: g.type === 'one' || g.type === 'remove',
        isCount: g.type === 'many' || g.type === 'quota',
        isQuota: g.type === 'quota',
      };
      if (g.type === 'one') {
        const chosen = asIndex(v);
        return {
          ...common,
          hint: t['group.hintOne'],
          badge: this.groupMinimum(g) > 0 ? t['group.required'] : t['group.optional'],
          badgeBg: red, badgeFg: '#fff', badgeBc: red,
          opts: g.options.map((o, i): OptionVM => ({
            n: this.nm(o.name),
            plus: o.price ? '+ ' + money(o.price) + ' ' + t['common.currency'] : '',
            deco: 'none', w: chosen === i ? 800 : 500, fg: ink, priceFg: grey,
            dotRadius: '50%', boxBg: 'transparent', tick: 0,
            dotBc: chosen === i ? red : 'var(--color-neutral-500)', dotBg: red, dotOp: chosen === i ? 1 : 0,
            pick: () => this.pickOne(g, i),
          })),
        };
      }
      if (g.type === 'remove') {
        const removed = asList(v);
        return {
          ...common,
          hint: t['group.hintRemove'],
          badge: t['group.optional'],
          badgeBg: 'transparent', badgeFg: grey, badgeBc: div,
          opts: g.options.map((o, i): OptionVM => {
            const on = removed.indexOf(i) > -1;
            return {
              n: this.nm(o.name), plus: '', deco: on ? 'line-through' : 'none', w: on ? 800 : 500,
              fg: on ? ink : 'var(--color-text)', priceFg: grey, dotRadius: '0',
              dotBc: on ? ink : 'var(--color-neutral-500)', boxBg: on ? ink : 'transparent',
              dotBg: 'transparent', dotOp: 0, tick: on ? 1 : 0,
              pick: () => this.toggleMany(g, i),
            };
          }),
        };
      }
      if (g.type === 'many') {
        const counts = asCounts(v);
        return {
          ...common,
          hint: t['group.hintMany'],
          badge: t['group.optional'],
          badgeBg: 'transparent', badgeFg: grey, badgeBc: div,
          opts: g.options.map((o, i): OptionVM => {
            const n = counts[i] || 0;
            const full = n >= this.modifierLimit(g, o) || (g.max != null && this.quotaCount(v) >= g.max);
            return {
              n: this.nm(o.name), count: n, w: n ? 800 : 500, fg: n ? ink : 'var(--color-text)',
              plus: o.price
                ? (n > 1
                  ? '+ ' + money(o.price) + ' × ' + n + ' = ' + money(o.price * n) + ' ' + t['common.currency']
                  : '+ ' + money(o.price) + ' ' + t['common.currency'])
                : t['group.free'],
              priceFg: n ? 'var(--color-accent-700)' : grey,
              bc: n ? ink : div, decOp: n ? 1 : 0.3, incOp: full ? 0.3 : 1,
              incBg: n ? ink : 'transparent', incFg: n ? '#f3f2f2' : ink,
              inc: () => this.bumpOption(g, i, 1), dec: () => this.bumpOption(g, i, -1),
            };
          }),
        };
      }
      const counts = asCounts(v);
      const max = Number(g.max || 0);
      const min = this.groupMinimum(g);
      const c = this.quotaCount(v);
      const left = min - c;
      const full = c >= max;
      return {
        ...common,
        hint: min === max ? t['group.hintQuota'] : this.props.locale === 'ar'
          ? `اختر من ${min} إلى ${max}` : `Choose ${min} to ${max}`,
        badge: t['group.required'],
        badgeBg: red, badgeFg: '#fff', badgeBc: red,
        quotaLabel: fill(t['group.quotaLabel'], { n: c, max }),
        quotaLeft: left > 0 ? fill(t['group.quotaLeft'], { n: left }) : t['group.quotaDone'],
        bars: Array.from({ length: max }, (_, i): QuotaBarVM => ({ bg: i < c ? red : 'var(--color-neutral-700)' })),
        opts: g.options.map((o, i): OptionVM => {
          const n = counts[i] || 0;
          return {
            n: this.nm(o.name), count: n, w: n ? 800 : 500, fg: n ? ink : 'var(--color-text)',
            plus: o.price ? '+ ' + money(o.price) + ' ' + t['common.currency'] : '', priceFg: grey, bc: n ? ink : div,
            decOp: n ? 1 : 0.3, incOp: full || n >= this.modifierLimit(g, o) ? 0.3 : 1,
            incBg: n ? ink : 'transparent', incFg: n ? '#f3f2f2' : ink,
            inc: () => this.bumpOption(g, i, 1), dec: () => this.bumpOption(g, i, -1),
          };
        }),
      };
    });

    const cartQty = s.cart.reduce((t2, l) => t2 + l.qty, 0);
    const tabOn = (k: string) =>
      (!isLanding && s.screen === k)
      || (k === 'menu' && (s.screen === 'catalog' || s.screen === 'cats' || s.screen === 'item'))
      || (k === 'orders' && s.screen === 'confirm' && Boolean(s.viewedOrderNo))
      || (k === 'cart' && (s.screen === 'checkout' || (s.screen === 'confirm' && !s.viewedOrderNo)));

    const savedOn = this.flag('savedAddresses', true) && s.addresses.length > 0;
    const upsellTabs = this.cfg.upsellTabs;
    const upsellTab = upsellTabs[s.upsellTab];
    const upsellSettings = this.cfg.quickDesign?.upsell;
    const isDrinks = upsellTab?.key === 'upsell.drinks';
    const selection = (value = '') => value.split(/[,،]/).map((part) => part.trim()).filter(Boolean);
    const chosenUpsell = selection(isDrinks ? upsellSettings?.drinks : upsellSettings?.sides);
    const priority = (upsellSettings?.rules || '').split(/[;؛]/).flatMap((rule) => {
      const [query, suggestions] = rule.split('=', 2).map((part) => part.trim());
      return query && s.cart.some((line) => line.name.includes(query)) ? selection(suggestions) : [];
    });
    const isUpsellItem = (item: ItemConfig) => {
      if (chosenUpsell.length) return chosenUpsell.includes(item.name.ar);
      const category = categoryByKey.get(item.category)?.name;
      return item.category === upsellTab?.category || (isDrinks
        ? /مشروب|عصير|drinks|beverage/i.test([category?.ar, category?.en].join(' '))
        : /إضاف|اضاف|جانبي|مقبلات|sides/i.test([category?.ar, category?.en].join(' ')));
    };
    const upsellItems = items.filter(isUpsellItem);
    const prioritized = priority.flatMap((name) => {
      const item = items.find((entry) => entry.name.ar === name);
      return item && (!isDrinks || isUpsellItem(item)) ? [item] : [];
    });
    const categoryTiles = categories.map((c, i): CategoryStripVM => ({
      key: c.key, short: this.nm(c.short) || this.nm(c.name), full: this.nm(c.name),
      image: c.image || `category.${c.key}`, icon: iconFor(c),
      pick: () => {
        this.push('catalog');
        this.setState({ cat: i, screen: 'catalog' }, () => {
          const section = document.getElementById(`cc-category-${c.key}`);
          if (section) section.scrollIntoView({ block: 'start', behavior: s.screen === 'catalog'
            && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
          else window.scrollTo(0, 0);
        });
      },
    }));

    return {
      t,
      dir: this.props.dir,
      lang: this.props.locale,

      isMenu: isLanding || s.screen === 'catalog', isItem: s.screen === 'item', isCart: s.screen === 'cart',
      isCheckout: s.screen === 'checkout', isConfirm: s.screen === 'confirm', isAddress: s.screen === 'address',
      isOrders: s.screen === 'orders', isAccount: s.screen === 'account' || (s.screen === 'profile' && !s.signedIn), isSignin: s.screen === 'signin',
      isOtp: s.screen === 'phone-code', isCats: s.screen === 'cats', isArea: s.screen === 'area',

      /* home */
      isLanding, menuCurrent: s.screen === 'catalog' || s.screen === 'cats' || s.screen === 'item',
      goHome: () => this.go('menu'),
      drawerOpen: s.drawerOpen,
      openDrawer: () => this.setState({ drawerOpen: true }),
      closeDrawer: () => this.setState({ drawerOpen: false }),
      showPoster: isLanding && sectionVisible(this.cfg, 'home.poster') && this.flag('poster', true),
      showHero: isLanding && !!featured && sectionVisible(this.cfg, 'home.featured') && this.flag('featuredBanner', true) && quickHome?.offerWeek.on !== false,
      featureImage: featured?.image || '',
      featureIcon: iconFor(categoryByKey.get(featured?.category || '')),
      featureName: featured ? this.cfg.copy[this.props.locale]?.['copy.featuredTitle']?.trim() || this.nm(featured.name) : '',
      featureDescription: featured ? this.nm(featured.description) : '',
      featurePrice: featured ? money(featured.price) : '',
      homePicks: isLanding ? homePicks.map(toMenuItem) : [],
      homeFamilies: isLanding ? [...new Set(family.map((entry) => productByItem.get(entry.key)))].filter((entry): entry is CatalogProduct => Boolean(entry)).slice(0, 6).map(toMenuItem) : [],
      homeNew: isLanding ? products.filter(({ item: it }) => it.tag && /^(new|جديد)/i.test(it.tag.en || it.tag.ar)).slice(0, 6).map(toMenuItem) : [],
      homeOffers: isLanding && quickHome ? quickHome.offers.filter((offer) => offer.on).map((offer) => {
        const index = /^cat:(\d+)$/.exec(offer.link);
        const category = index ? categories[Number(index[1])] : null;
        return { tag: offer.tag, title: offer.title, subtitle: offer.sub, button: offer.btn, style: offer.style,
          image: offer.img || this.cfg.assets[category?.image ?? '']?.src || '',
          open: () => {
            if (category) categoryTiles.find((tile) => tile.key === category.key)?.pick();
            else this.go('catalog');
          } };
      }) : [],
      homeRows: isLanding && quickHome?.rows.length ? quickHome.rows.filter((row) => row.on).map((row) => ({
        title: row.title, subtitle: row.sub, tinted: row.tint,
        items: row.items.flatMap((name) => {
          const product = products.find((entry) => entry.title.ar === name || entry.item.name.ar === name);
          return product ? [{ ...toMenuItem(product), tag: row.badge || toMenuItem(product).tag }] : [];
        }),
      })) : null,
      homeTracking: (() => {
        const order = isLanding && s.signedIn && this.scope === readCustomerSession()?.user?.id
          ? s.history.find((entry) => activeOrder(orderStatus(entry.status))) : null;
        if (!order) return null;
        const estimate = deliveryEstimate(order.eta ?? null, order.expectedAt, now);
        return {
          title: t['orders.status.' + orderStatus(order.status)],
          detail: (estimate.minutes === null ? '' : `يصل خلال ${estimate.minutes} دقيقة · `) + '#' + order.no,
          open: () => this.openOrder(order.no),
        };
      })(),
      activeMenuCategory: activeCategory?.key || '',
      menuSections: categories.flatMap((category) => {
        const list = itemsByCategory.get(category.key);
        return list ? [{ key: category.key, name: this.nm(category.name), count: fill(t['menu.itemCount'], { n: list.length }), items: list }] : [];
      }),
      onVisibleCategory: (key) => {
        const cat = categories.findIndex((category) => category.key === key);
        if (cat !== this.state.cat && cat !== -1) this.setState({ cat });
      },
      posterKicker: t['copy.posterKicker'], posterLine1: t['copy.posterLine1'], posterLine2: t['copy.posterLine2'],
      featuredKicker: configuredFeature ? t['copy.featuredKicker'] : t['home.featuredDish'],
      brandName: this.nm(this.cfg.brand.name),
      brandLogo: this.cfg.assets['brand.logo'] ? (this.cfg.assets['brand.logo'].enabled === false ? '' : this.cfg.assets['brand.logo'].src) : this.cfg.brand.logo || 'assets/logo-tight.png',

      areaName: address && this.areaIndexForAddress(address) < 0 ? address.area : this.nm(A.name),
      areaMins: Number(s.quote?.eta ?? (availability?.status === 'available' ? availability.eta : 0)),
      areaFee: money(this.fee),
      hasDeliveryAddress: Boolean(address),
      deliveryNotice: deliveryStatus === 'unavailable' ? t['delivery.unavailable']
        : deliveryStatus === 'error' ? t['delivery.checkFailed']
        : deliveryStatus === 'checking' ? t['delivery.checking'] : '',
      canRetryDelivery: deliveryStatus === 'unavailable' || deliveryStatus === 'error',
      retryDelivery: this.checkDeliveryAvailability,
      addrStreet: this.nm(s.addr.street), addrLandmark: this.nm(s.addr.landmark),
      addrPhone: formatIraqiPhone(s.profile?.phone || ''), addrLabel: this.nm(s.addr.label),
      addressAreaName: s.addressPin ? this.nm(this.AREAS.find(area => area.routingKey === s.addressPin?.routingKey)?.name)
        || s.addressPin.routingKey : this.nm((this.AREAS[addressAreaIdx] ?? A).name),


      catName: this.nm(activeCategory?.name),
      cats: categoryTiles,
      goCats: () => this.go('cats'),
      goArea: this.openAddressPicker,

      hasSaved: savedOn,
      addressPickerOpen: s.addressPickerOpen,
      closeAddressPicker: () => this.setState({ addressPickerOpen: false }),
      addAddress: () => this.openAddressForm(),
      savedList: s.addresses.map((sa): SavedAddressVM => {
        const on = s.selectedAddressId === sa.id;
        const addressArea = this.AREAS[this.areaIndexForAddress(sa)];
        return {
          id: sa.id, label: sa.label, street: sa.street, area: addressArea ? this.nm(addressArea.name) : sa.area,
          details: sa.details, selected: on,
          delivery: addressArea ? `${money(addressArea.deliveryFee)} ${t['common.currency']}${on && availability?.status === 'available' ? ` · ${availability.eta} ${t['common.minutes']}` : ''}` : '',
          bg: on ? 'var(--color-accent-100)' : 'transparent',
          dotBc: on ? red : 'var(--color-neutral-500)', dotBg: on ? red : 'transparent',
          pick: () => this.selectAddress(sa),
          edit: () => this.openAddressForm(sa),
        };
      }),

      areaPanelTitle: savedOn ? t['area.panelTitleAlt'] : t['area.panelTitle'],
      areaQuery: s.areaQuery, hasAreaQuery: s.areaQuery.trim().length > 0,
      onAreaQuery: (e: React.ChangeEvent<HTMLInputElement>) => this.setState({ areaQuery: e.target.value }),
      clearAreaQuery: () => this.setState({ areaQuery: '' }),
      areaList: ((): AreaRowVM[] => {
        const aq = s.areaQuery.trim();
        return this.AREAS.map((a, i) => ({ a, i }))
          .filter((x) => !aq || this.nm(x.a.name).indexOf(aq) > -1)
          .map((x): AreaRowVM => ({
            n: this.nm(x.a.name), w: s.areaIdx === x.i ? 800 : 600,
            bg: s.areaIdx === x.i ? 'var(--color-accent-100)' : 'transparent',
            dotBc: s.areaIdx === x.i ? red : 'var(--color-neutral-500)',
            dotBg: s.areaIdx === x.i ? red : 'transparent',
            pick: () => this.setState({ areaIdx: x.i, selectedAddressId: null, quote: null, promoIssue: null }),
          }));
      })(),
      noAreaResults: (() => {
        const aq = s.areaQuery.trim();
        return aq.length > 0 && !this.AREAS.some((a) => this.nm(a.name).indexOf(aq) > -1);
      })(),
      outsideZone: t['copy.outsideZone'],

      noResultsVisible: itemsByCategory.size === 0 && s.screen === 'catalog',
      noResultsTitle: t['copy.noResults'],
      menuQuery: s.menuQuery,
      showMenuSearch: this.flag('search', true),
      onMenuQuery: (menuQuery) => this.setState({ menuQuery }),
      openFeature: () => {
        if (featured) this.openItem(featured.key);
        else this.go('catalog');
      },

      /* item */
      itemCat: item ? this.nm(this.CATS[this.catIndexOf(item)]?.name) : '',
      itemName: this.nm(itemProduct?.title || item?.name),
      itemDesc: item ? this.nm(item.description) : '',
      itemBase: item ? money(item.price) : '0',
      itemImage: item?.image || (item ? `item.${item.key}` : 'productPlaceholder'),
      itemIcon: iconFor(categoryByKey.get(item?.category || '')),
      itemBack: this.backFromItem,
      itemSizes: (itemProduct?.variants ?? []).map(({ item: variant, label }) => ({
        key: variant.key, label: this.nm(label), price: money(variant.price), selected: variant.key === item?.key,
        pick: () => this.selectItemSize(variant),
      })),
      groups,
      qty: s.qty, notes: s.notes,
      itemNotesTitle: t['copy.itemNotesTitle'], itemNotesHint: t['copy.itemNotesHint'],
      itemNoteMax: this.cfg.ordering.itemNoteMaxLength,
      notesCount: fill(t['item.notesCounter'], { n: s.notes.length, max: this.cfg.ordering.itemNoteMaxLength }),
      onNotes: (e: React.ChangeEvent<HTMLTextAreaElement>) => this.setState({ notes: e.target.value.slice(0, this.cfg.ordering.itemNoteMaxLength) }),
      qtyUp: () => this.setState((p) => ({ qty: Math.min(MAX_CART_LINE_QUANTITY, p.qty + 1) })),
      qtyDown: () => !editingCart && s.qty === 1 ? this.backFromItem() : this.setState((p) => ({ qty: Math.max(1, p.qty - 1) })),
      qtyDownDisabled: editingCart && s.qty <= 1,
      trashOp: !editingCart && s.qty <= 1 ? 1 : 0, minusOp: editingCart || s.qty > 1 ? 1 : 0,
      itemTotal: item ? money(this.unitPrice(item, s.sel) * s.qty) : '0',
      addLabel: miss > 0 ? fill(t['item.completeRequired'], { n: miss }) : t[editingCart ? 'cart.saveItem' : 'item.addToCart'],
      addDisabled: !item || miss > 0,
      addBg: miss > 0 ? 'var(--color-neutral-300)' : red,
      addFg: miss > 0 ? 'var(--cc-neutral-700)' : '#fff',
      addToCart: (event) => this.addToCart(event.currentTarget),

      /* cart */
      cartCount: fill(cartQty === 1 ? t['cart.itemsOne'] : t['cart.itemsMany'], { n: cartQty }),
      cartSubtotal: money(this.subtotal),
      showCartBar: sectionVisible(this.cfg, 'cartBar') && cartQty > 0 && (isLanding || s.screen === 'catalog'),
      hasCart: cartQty > 0, cartQty,
      cartEmpty: s.cart.length === 0, cartFull: s.cart.length > 0,
      reviewItemOptions: this.itemEdit?.kind === 'reorder' || (editingCart && s.reviewItemOptions),
      reorderReview: s.reorderReview.map(line => {
        const canReview = Boolean(this.itemByKey(line.itemKey));
        return {
          id: line.id,
          title: line.qty && line.qty > 1 ? `${line.qty} × ${line.name}` : line.name,
          canReview,
          review: () => this.reviewReorderItem(line.id),
          skip: () => this.skipReorderItem(line.id),
        };
      }),
      emptyCartTitle: t['copy.emptyCartTitle'], emptyCartBody: t['copy.emptyCartBody'],
      lines: s.cart.map((line, index): CartLineVM => {
        const product = this.itemByKey(line.itemKey);
        return {
          n: line.name, qty: line.qty, unit: money(line.unit), total: money(line.unit * line.qty),
          image: product?.image || `item.${line.itemKey}`,
          notes: line.notes, noteLine: line.notes.join(' · '),
          trashOp: line.qty <= 1 ? 1 : 0, minusOp: line.qty <= 1 ? 0 : 1,
          edit: product ? () => this.editCartLine(line) : undefined,
          inc: () => this.lineQty(index, 1), dec: () => this.lineQty(index, -1), remove: () => this.removeLine(index),
        };
      }),

      showUpsell: sectionVisible(this.cfg, 'cart.upsell') && this.flag('upsell', true),
      upsellTitle: t['copy.upsellTitle'], upsellHint: t['copy.upsellHint'],
      upsellTabs: upsellTabs.map((tab, i): UpsellTabVM => ({
        label: this.nm(tab.name), w: s.upsellTab === i ? 800 : 600,
        bc: s.upsellTab === i ? ink : div, bg: s.upsellTab === i ? ink : 'transparent',
        fg: s.upsellTab === i ? 'var(--color-bg)' : ink,
        pick: () => this.setState({ upsellTab: i }),
      })),
      upsell: [...new Map([...prioritized, ...upsellItems].map((item) => [item.key, item])).values()].slice(0, 12).map((it): UpsellItemVM => ({
        n: this.nm(it.name), image: it.image || `item.${it.key}`, price: money(it.price), add: () => this.quickAdd(it.key),
      })),

      kitchenNoteOpen: s.kitchenNoteOpen && this.flag('kitchenNotes', true),
      kitchenNoteLabel: s.orderNote.trim() ? s.orderNote.trim() : t['cart.addNote'],
      toggleKitchenNote: () => this.setState((p) => ({ kitchenNoteOpen: !p.kitchenNoteOpen })),
      orderNote: s.orderNote,
      orderNoteMax: this.cfg.ordering.orderNoteMaxLength,
      onOrderNote: (e: React.ChangeEvent<HTMLTextAreaElement>) => { if (this.canEditCart()) this.setState({ orderNote: e.target.value.slice(0, this.cfg.ordering.orderNoteMaxLength) }); },

      showPromo: Boolean(s.promo.trim()) || (showPromoSection && this.cfg.payment.promo.enabled),
      promo: s.promo, promoOn: Boolean(promoCode), discount: money(this.discount),
      promoTitle: t['copy.promoTitle'], promoPlaceholder: t['copy.promoPlaceholder'],
      promoCode, promoReadOnly: !showPromoSection,
      promoApplyDisabled: !showPromoSection || !s.promo.trim() || s.busy || s.accountLoading,
      promoMessage: s.promoIssue
        ? s.promoIssue.key === 'cart.promoMinimum'
          ? fill(t['cart.promoMinimum'], { amount: money(s.promoIssue.amount), currency: t['common.currency'] })
          : t[s.promoIssue.key]
        : promoCode ? fill(t['cart.promoVerified'], { code: promoCode, amount: money(this.discount), currency: t['common.currency'] }) : '',
      promoMessageIsError: s.promoIssue != null,
      promoRemoveLabel: t[s.promoIssue?.key === 'cart.promoFirstOrder' && s.promoIssue.previous
        ? 'cart.reviewWithoutPromo' : 'cart.removePromo'],
      onPromo: (e: React.ChangeEvent<HTMLInputElement>) => this.updatePromo(e.target.value),
      applyPromo: this.applyPromo,
      removePromo: this.removePromo,

      total: money(this.total),
      feeLabel: this.fee === 0 ? t['cart.free'] : money(this.fee) + ' ' + t['common.currency'],
      feeFg: this.fee === 0 ? 'var(--color-accent-700)' : 'inherit',
      showFreeHint: this.freeOver > 0 && this.subtotal < this.freeOver && this.subtotal > 0,
      freeHint: fill(t['cart.freeHint'], { amount: money(Math.max(0, this.freeOver - this.subtotal)) }),
      orderingPauseNotice: s.orderingPaused && ['menu', 'catalog', 'cats', 'item', 'cart', 'checkout'].includes(s.screen),
      closedMessage: this.cfg.quickDesign?.hours.msg || t['checkout.orderingPaused'],
      busyMessage: this.cfg.quickDesign?.cart.busyMessage || '',
      offline: s.offline,
      checkoutLabel: s.orderingPaused && !s.pendingOrder ? t['cart.orderingPaused'] : s.busy || s.accountLoading ? t['cart.checking']
        : this.belowMin ? fill(t['cart.minOrder'], { amount: money(this.minOrder) }) : t['cart.checkoutButton'] || t['checkout.title'],
      checkoutDisabled: this.belowMin || s.busy || s.accountLoading || ((s.orderingPaused || s.deliveryRecovery !== null || deliveryStatus === 'unavailable') && !s.pendingOrder),

      /* checkout */
      deliveryRecovery: s.deliveryRecovery && s.cart.length > 0 && !s.pendingOrder ? {
        message: this.deliveryRecoveryMessage(s.deliveryRecovery.issue),
        retry: s.deliveryRecovery.issue === 'unavailable' && this.currentAddress() ? this.retryDeliveryQuote : undefined,
        changeAddress: this.openAddressPicker,
        busy: s.busy || s.accountLoading,
        retryDisabled: s.screen === 'cart' && s.deliveryRecovery.target === 'checkout' && this.belowMin,
      } : null,
      checkoutAddress: this.currentAddress(),
      checkoutEta: s.quote && Number.isFinite(s.quote.eta) && s.quote.eta > 0 ? s.quote.eta : null,
      checkoutLineTotals,
      checkoutPricing: checkoutAmountsToShow && {
        subtotal: money(checkoutAmountsToShow.subtotal), total: money(checkoutAmountsToShow.finalTotal),
        deliveryFee: s.quote ? money(s.quote.deliveryFee) : null,
        promo: s.quote?.promoCode ? { code: s.quote.promoCode, discount: money(s.quote.discount) } : null,
        rounding: Math.abs(rounding) >= 0.5 ? (rounding < 0 ? '−' : '+') + money(Math.abs(rounding)) : null,
      },
      checkoutPriceReview: s.priceReview && {
        total: s.quote && s.quote.finalTotal !== s.priceReview.finalTotal ? fill(t['checkout.totalCompared'], {
          before: money(s.priceReview.finalTotal), after: money(s.quote.finalTotal), currency: t['common.currency'],
        }) : fill(t[s.quote ? 'checkout.totalUnchanged' : 'checkout.previousTotal'], {
          amount: money(s.priceReview.finalTotal), currency: t['common.currency'],
        }),
        subtotal: s.quote && s.priceReview.subtotal !== s.quote.subtotal ? fill(t['checkout.subtotalCompared'], {
          before: money(s.priceReview.subtotal), after: money(s.quote.subtotal), currency: t['common.currency'],
        }) : '',
      },
      placeOrderLabel: s.busy
        ? t[s.quote || s.pendingOrder ? 'checkout.sending' : 'checkout.refreshingPrices']
        : t[s.pendingOrder ? 'checkout.placeOrder' : !s.quote ? 'checkout.refreshPrices'
          : s.priceReview ? 'checkout.confirmUpdatedTotal' : 'checkout.placeOrder'],
      isLater: s.timeMode === 'later',
      asapW: s.timeMode === 'asap' ? 800 : 600,
      asapBc: s.timeMode === 'asap' ? red : div,
      asapBg: s.timeMode === 'asap' ? red : 'transparent',
      asapFg: s.timeMode === 'asap' ? '#fff' : ink,
      pickAsap: () => this.setState({ timeMode: 'asap' }),
      cashOnly, cardOpacity: cashOnly ? 0.45 : 1,
      cardTag: cashOnly ? t['common.comingSoon'] : t['common.enabled'],
      placeOrderDisabled: s.busy || (s.orderingPaused && !s.pendingOrder),
      placeOrder: this.placeOrder,

      /* confirmation */
      orderLoaded: confirmation !== null,
      orderUnavailable: s.orderUnavailable || (s.screen === 'confirm' && !confirmationNo),
      retryTracking: this.refreshTracking,
      orderNo: confirmationNo || '',
      orderDetail: s.viewedOrderNo && confirmation ? {
        status: confirmationStatus,
        branch: confirmation.detail?.branch || '',
        date: formatOrderTime(confirmation.detail?.createdAt, true),
        times: [confirmation.detail?.createdAt, confirmation.detail?.acceptedAt, confirmation.detail?.dispatchedAt, confirmation.detail?.deliveredAt]
          .map(stamp => formatOrderTime(stamp)),
        subtotal: confirmation.detail?.subtotal, deliveryFee: confirmation.detail?.deliveryFee, discount: confirmation.detail?.discount,
        cashLabel: this.cfg.quickDesign?.payment.cashLabel || 'نقداً عند التوصيل',
        reorder: () => { void this.reorder(confirmation.no); },
      } : null,
      orderTotal: confirmation ? money(confirmation.total) : '0',
      orderDelayed: confirmationDelayed,
      orderOverdue: confirmationEstimate.overdue,
      orderEta: confirmationEstimate.minutes,
      orderLines: confirmation?.lines.map(line => isOrderLine(line) ? line : {
        title: this.nm(line), modifiers: [], note: '',
      }) ?? [],
      orderAddress: confirmation?.address ?? null,
      orderStage: orderProgress.findIndex(status => status === confirmationStatus),
      orderStatusLabel: t['tracking.' + confirmationStatus],
      orderNeedsSupport: confirmationEstimate.overdue || confirmationStatus === 'failed' || confirmationStatus === 'cancelled',
      trackingInterrupted: s.trackingInterrupted,

      /* address */
      deleteMyAccount: this.deleteMyAccount,
      isAddressList: s.screen === 'addresses',
      manageAddresses: () => this.go('addresses'),
      addrBack: this.backFromAddress,
      addressDefault: addressBeingEdited ? {
        checked: s.addr.useAsDefault ?? (s.selectedAddressId === addressBeingEdited.id),
        toggle: () => this.setState(state => ({
          addr: { ...state.addr, useAsDefault: !(state.addr.useAsDefault ?? (state.selectedAddressId === addressBeingEdited.id)) },
        })),
      } : null,
      saveAddress: this.saveAddress,
      askToRemoveAddress: addressBeingEdited ? this.askToRemoveAddress : undefined,
      addressRemoval: addressBeingEdited && s.addressRemoval ? {
        name: [addressBeingEdited.label, addressBeingEdited.street].filter(Boolean).join(' · '),
        busy: s.addressRemoval === 'removing', failed: s.addressRemoval === 'error',
        cancel: this.cancelAddressRemoval, confirm: this.removeAddress,
      } : null,
      addressSaveLabel: !this.nm(s.addr.street).trim() ? t['address.enterStreet'] : (s.editingAddressId ? t['address.saveEdit'] : t['address.saveLabel']),
      canSaveAddress: Boolean(this.nm(s.addr.street).trim() && (s.addressPin || this.AREAS[addressAreaIdx])) && !s.busy,
      addressPinned: Boolean(s.addressPin),
      addressMap: s.addressPin || this.AREAS.some(area => area.hasPublishedBoundary) ? {
        open: s.addressMapOpen, pin: s.addressPin,
        show: () => this.setState({ addressMapOpen: true, error: '' }, () => window.scrollTo(0, 0)),
        close: () => this.setState({ addressMapOpen: false }),
        confirm: this.confirmAddressPin,
      } : null,
      areas: this.AREAS.map((a, i): AreaRowVM => ({
        n: this.nm(a.name),
        meta: fill(t['area.meta'], { fee: money(a.deliveryFee), mins: a.deliveryMinutes }),
        w: addressAreaIdx === i ? 800 : 600,
        bg: addressAreaIdx === i ? 'var(--color-accent-100)' : 'transparent',
        dotBc: addressAreaIdx === i ? red : 'var(--color-neutral-500)',
        dotBg: addressAreaIdx === i ? red : 'transparent',
        pick: () => this.setState({ addressAreaIdx: i }),
      })),
      onStreet: (e: React.ChangeEvent<HTMLInputElement>) => this.setState((p) => ({ addr: { ...p.addr, street: e.target.value } })),
      onLandmark: (e: React.ChangeEvent<HTMLInputElement>) => this.setState((p) => ({ addr: { ...p.addr, landmark: e.target.value } })),
      labels: this.cfg.addressLabels.map((l): AddressLabelVM => {
        const name = this.nm(l.name);
        const on = this.nm(s.addr.label) === name;
        return {
          n: name, w: on ? 800 : 600, bc: on ? red : div,
          bg: on ? red : 'transparent', fg: on ? '#fff' : ink,
          pick: () => this.setState((p) => ({ addr: { ...p.addr, label: l.name } })),
        };
      }),

      /* orders + account */
      history: s.history.map((o): HistoryRowVM => {
        const status = orderStatus(o.status);
        const delayed = status === 'waiting' && o.deliveryDelayed === true;
        const estimate = !delayed && activeOrder(status) ? deliveryEstimate(o.eta ?? null, o.expectedAt, now)
          : { minutes: null, overdue: false };
        return {
          no: o.no, when: this.nm(o.when), total: money(o.total),
          summary: o.lines.map(line => isOrderLine(line) ? line.title : this.nm(line)).join(' · '),
          status: delayed ? t['tracking.delayed'] : t['orders.status.' + status],
          needsSupport: estimate.overdue || status === 'failed' || status === 'cancelled',
          overdue: estimate.overdue,
          eta: estimate.minutes,
          detailsHref: validOrderNumber(o.no) ? pathFor('confirm', o.no) : null,
          detailsLabel: t[activeOrder(status) ? 'orders.trackOrder' : 'orders.viewOrder'],
          reorder: () => { void this.reorder(o.no); },
        };
      }),
      historyCount: fill(t[s.historyNextCursor ? 'orders.loadedCount' : 'orders.count'], { n: s.history.length }),
      historyHasMore: s.historyNextCursor !== null,
      historyLoadingMore: s.historyLoadingMore,
      historyPageError: s.historyPageError,
      loadOlderOrders: this.loadOlderOrders,
      notificationsEnabled: s.notif,
      notifBg: s.notif ? red : 'transparent',
      notifKnob: s.notif ? '#fff' : '#201e1d',
      notifJustify: s.notif ? 'flex-start' : 'flex-end',
      toggleNotif: this.toggleOrderNotifications,

      /* auth */
      phoneInput: s.phoneInput, code: s.code,
      onPhone: (e: React.ChangeEvent<HTMLInputElement>) => {
        const input = westernDigits(e.target.value);
        this.setState({ phoneInput: normalizeIraqiMobile(input).slice(4) || input, authError: '' });
      },
      onCode: (e: React.ChangeEvent<HTMLInputElement>) =>
        this.setState({ code: westernDigits(e.target.value).replace(/\D/g, '').slice(0, PHONE_CODE_LENGTH), authError: '' }),
      sentPhone: formatIraqiPhone(s.sentPhone),
      canSendCode: !this.props.editorPreview && Boolean(normalizeIraqiMobile(s.phoneInput)) && !s.busy,
      canVerifyCode: s.code.length === PHONE_CODE_LENGTH && !s.busy && !this.lockSeconds() &&
        (!this.codeExpiresAt || this.codeExpiresAt > Date.now()),
      resendIn: this.resendIn(),
      codeLockedFor: this.lockSeconds(),
      codeExpired: this.codeExpiresAt > 0 && this.codeExpiresAt <= Date.now(),
      changeSignInPhone: this.changeSignInPhone,
      pressCodeKey: (digit: string) => this.setState(previous => ({
        code: digit ? (previous.code + digit).slice(0, PHONE_CODE_LENGTH) : previous.code.slice(0, -1),
        authError: '',
      })),
      authError: s.authError,
      accountActionLabel: s.signedIn ? t['account.signOut'] : (this.props.locale === 'ar' ? 'تسجيل الدخول' : 'Sign in'),
      isSignedIn: s.signedIn,
      profileName: [s.profile?.firstName, s.profile?.lastName].filter(Boolean).join(' '),
      profileEdit: s.screen === 'profile' && s.signedIn,
      accountSetup: Boolean(this.accountDestination()),
      loadingAccountSetup: s.accountLoading,
      retryAccountSetup: this.retryAccountSetup,
      navigation: this.navigation,
      accountLanguage: false,
      coupon: this.cfg.quickDesign?.coupon ?? null,
      couponSlide: Boolean(quickHome?.codeSlide),
      legal: s.screen === 'terms' || s.screen === 'privacy' ? {
        page: s.screen, back: () => {
          if (window.history.state?.previousScreen || document.referrer === window.location.origin + '/') window.history.back();
          else this.go('account');
        },
      } : null,
      openLegal: (page) => {
        this.push(page, undefined, { previousScreen: s.screen });
        this.setState({ screen: page });
        window.scrollTo(0, 0);
      },
      showLegal: this.cfg.quickDesign?.legal.show !== false,
      contactPhone: this.cfg.quickDesign?.contact.phone ?? '',
      complaintOpen: s.screen === 'complaint' && s.signedIn,
      complaintTypes: this.cfg.quickDesign?.complaints.types ?? [],
      complaintOrderNo: complaintOrder?.scope === this.scope && this.scope === readCustomerSession()?.user?.id &&
        typeof complaintOrder.no === 'string' ? complaintOrder.no : null,
      goComplaint: () => this.openComplaint(),
      goOrderComplaint: (orderNo) => this.openComplaint(orderNo),
      firstName, lastName,
      profileEmail: (s.profileDetails.contactEmail === undefined ? s.profile?.contactEmail : s.profileDetails.contactEmail) ?? '',
      profileBirth: this.cfg.quickDesign?.account.askDob !== false ? {
        value: (s.profileDetails.birthDate === undefined ? s.profile?.birthDate : s.profileDetails.birthDate) ?? '',
        change: (birthDate) => this.setState((state) => ({ profileDetails: { ...state.profileDetails, birthDate: birthDate || null } })),
      } : null,
      profileGender: this.cfg.quickDesign?.account.askSex !== false ? {
        value: (s.profileDetails.gender === undefined ? s.profile?.gender : s.profileDetails.gender) ?? '',
        change: (gender) => this.setState((state) => ({ profileDetails: { ...state.profileDetails, gender: gender || null } })),
      } : null,
      openProfile: this.openProfile,
      closeProfile: () => this.go('account'),
      changeProfileText: (field, value) => this.setState(state => ({ profileDetails: { ...state.profileDetails, [field]: value } })),
      saveProfile: this.saveProfile,
      canSaveProfile: !s.busy && Boolean(s.profile && firstName.trim() && lastName.trim() && Object.keys(s.profileDetails).length) &&
        (this.cfg.quickDesign?.account.askDob === false || !s.profileDetails.birthDate || Boolean(profileBirthDate(s.profileDetails.birthDate))),
      otpSendBg: normalizeIraqiMobile(s.phoneInput) ? red : 'var(--color-neutral-300)',
      otpSendFg: normalizeIraqiMobile(s.phoneInput) ? '#fff' : 'var(--color-neutral-600)',
      sendOtp: this.sendPhoneCode,
      verifyBg: s.code.length === PHONE_CODE_LENGTH ? red : 'var(--color-neutral-300)',
      verifyFg: s.code.length === PHONE_CODE_LENGTH ? '#fff' : 'var(--color-neutral-600)',
      verifyOtp: this.submitPhoneCode,

      busy: s.busy,
      error: s.error,
      dismissError: () => this.setState({ error: '' }),
      toggleLanguage: () => this.go('language'),

      /* shell */
      showNav: sectionVisible(this.cfg, 'bottomNav') &&
        !['signin', 'phone-code', 'item', 'language', 'address', 'addresses', 'terms', 'privacy', 'checkout', 'complaint'].includes(s.screen) &&
        !(s.screen === 'confirm' && !s.viewedOrderNo) && !(s.screen === 'cart' && s.cart.length > 0) && !this.accountDestination(),
      tabMenuW: tabOn('menu') ? 800 : 600,
      tabMenuSw: tabOn('menu') ? 2.4 : 1.9,
      tabCartW: tabOn('cart') ? 800 : 600,
      tabCartSw: tabOn('cart') ? 2.4 : 1.9,
      tabOrdersW: tabOn('orders') ? 800 : 600,
      tabOrdersSw: tabOn('orders') ? 2.4 : 1.9,
      tabAccountW: tabOn('account') ? 800 : 600,
      tabAccountSw: tabOn('account') ? 2.4 : 1.9,

      goMenu: () => this.go('catalog'), goCart: () => this.go('cart'), goCheckout: this.reviewCheckout,
      goOrders: () => this.go('orders'), goOrder: this.openOrder, goAccount: () => this.go('account'), goAddress: this.openAddressPicker,
      goSignin: this.accountAction,
    };
  }

  render() {
    return <>
      {this.state.orderFailureOpen && <OrderFailureSheet
        dismiss={() => this.setState({ orderFailureOpen: false })}
        retry={this.placeOrder}
        cart={() => { this.setState({ orderFailureOpen: false }); this.go('cart'); }} />}
      {this.state.pendingOrder && <aside role="status" data-testid="pending-order" style={{ position: 'sticky', top: 0, zIndex: 1000, padding: 16, background: '#fff3cd', color: '#302600', display: 'flex', alignItems: 'center', gap: 12 }}>
        <span>{this.props.locale === 'ar' ? 'بانتظار تأكيد إرسال طلبك. أعد المحاولة للتحقق من نفس الطلب دون تكراره.' : 'Your order confirmation is pending. Retry to check the same order without duplicating it.'}</span>
        <button type="button" disabled={this.state.busy} onClick={this.placeOrder} style={{ padding: '12px 18px', flexShrink: 0 }}>{this.props.locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}</button>
      </aside>}
      {customizeTree(AppScreens(this.buildViewModel()), this.cfg, this.props.locale)}
    </>;
  }
}

export default OrderingApp;
