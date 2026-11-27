import React from 'react';
import { draftKey, emptyDraft, readDraft, saveDraft, type CartLine, type PendingOrder } from './orderDraft';
import { AppScreens } from '../screens/AppScreens';
import { customizeTree } from '../config/appearance';
import { money, fill } from '../lib/format';
import { pathFor, parsePath } from './router';
import { categoryIllustration } from './categoryIllustration';
import type { Screen } from './types.routes';
import type {
  AddressLabelVM, AreaRowVM, CartLineVM, CategoryStripVM, Dir, GroupVM,
  HistoryRowVM, KeypadKeyVM, Locale, MenuItemVM, ModifierCounts, ModifierSelection,
  ModifierValue, OptionVM, OtpBoxVM, QuotaBarVM, SavedAddressVM, UpsellItemVM, UpsellTabVM,
  ViewModel,
} from './types';
import type { CCConfig, ItemConfig, L10n, ModifierGroupConfig } from '../config/schema';
import { sectionVisible } from '../config/ConfigProvider';
import type { Dictionary } from '../i18n';
import {
  customerRequest,
  CustomerRequestError,
  readCustomerSession,
  signInCustomer,
  signOutCustomer,
  type CustomerAddress,
  type CustomerOrder,
  type CustomerProfile,
  type TrustedQuote,
} from '../api/cityCenterGateway';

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

interface Props {
  config: CCConfig;
  locale: Locale;
  dir: Dir;
  t: Dictionary;
  onLocale: (l: Locale) => void;
}

type Text = L10n | string;
interface HistoryOrder { no: string; when: Text; total: number; lines: Text[]; status?: string }

interface State {
  screen: Screen;
  cat: number;
  q: string;
  itemKey: string | null;
  sel: ModifierSelection;
  qty: number;
  notes: string;
  cart: CartLine[];
  areaIdx: number;
  promo: string;
  promoOn: boolean;
  email: string;
  password: string;
  authError: string;
  busy: boolean;
  error: string;
  signedIn: boolean;
  profile: CustomerProfile | null;
  addresses: CustomerAddress[];
  selectedAddressId: string | null;
  quote: TrustedQuote | null;
  desiredAfterAuth: Screen | null;
  pendingOrder: PendingOrder | null;
  lastOrder: HistoryOrder | null;
  timeMode: 'asap' | 'later';
  notif: boolean;
  upsellTab: number;
  orderNote: string;
  kitchenNoteOpen: boolean;
  areaQuery: string;
  addr: { street: Text; landmark: Text; phone: string; label: Text };
  history: HistoryOrder[];
}

type Group = ModifierGroupConfig;

export class OrderingApp extends React.Component<Props, State> {
  private submitting = false;
  private itemReturn: Screen = 'catalog';
  private scope = readCustomerSession()?.user?.id || 'guest';
  private restored = readDraft(this.scope);

  state: State = {
    screen: 'menu',
    cat: 0,
    q: '',
    itemKey: null,
    sel: {},
    qty: 1,
    notes: '',
    cart: this.restored.cart,
    areaIdx: 0,
    promo: this.restored.promo,
    promoOn: false,
    email: '',
    password: '',
    authError: '',
    busy: false,
    error: '',
    signedIn: Boolean(readCustomerSession()),
    profile: null,
    addresses: [],
    selectedAddressId: localStorage.getItem('cc.customer.address.v1'),
    quote: null,
    desiredAfterAuth: null,
    pendingOrder: null,
    lastOrder: null,
    timeMode: 'asap',
    notif: true,
    upsellTab: 0,
    orderNote: this.restored.orderNote,
    kitchenNoteOpen: false,
    areaQuery: '',
    addr: { street: '', landmark: '', phone: '', label: { ar: 'البيت', en: 'Home' } },
    history: [],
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

  private unitPrice(item: ItemConfig | null, sel: ModifierSelection) {
    if (!item) return 0;
    let price = item.price;
    for (const g of this.groupsFor(item)) {
      const v = sel[g.key];
      if (g.type === 'one') {
        const chosen = asIndex(v);
        if (chosen != null && g.options[chosen]) price += g.options[chosen].price;
      } else if (g.type === 'many') {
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
          if (n > 0) out.push('+ ' + this.nm(g.options[i].name) + (n > 1 ? ' ×' + n : ''));
        }
      } else if (g.type === 'remove') {
        for (const i of asList(v)) out.push(fill(this.t['group.without'], { name: this.nm(g.options[i].name) }));
      } else if (g.type === 'quota') {
        const counts = asCounts(v);
        const parts: string[] = [];
        for (const k of Object.keys(counts)) {
          const i = Number(k);
          const n = counts[i] || 0;
          if (n > 0) parts.push(this.nm(g.options[i].name) + (n > 1 ? ' ×' + n : ''));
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
      if (!g.required) continue;
      const v = sel[g.key];
      if (g.type === 'one' && asIndex(v) == null) n++;
      if (g.type === 'quota' && this.quotaCount(v) !== g.max) n++;
    }
    return n;
  }

  /* ----------------------------------------------------------------- navigation */

  componentDidMount() {
    const { screen, itemKey } = parsePath(window.location.pathname);
    if (screen !== 'menu') this.setState({ screen, itemKey: itemKey ?? null });
    window.addEventListener('popstate', this.onPop);
    window.addEventListener('storage', this.onStorage);
    void this.restorePending();
    if (readCustomerSession()) void this.loadAccount();
  }
  componentWillUnmount() {
    window.removeEventListener('popstate', this.onPop);
    window.removeEventListener('storage', this.onStorage);
  }
  componentDidUpdate(_props: Props, previous: State) {
    if (previous.cart !== this.state.cart || previous.orderNote !== this.state.orderNote || previous.promo !== this.state.promo) {
      try { saveDraft(this.scope, this.state); }
      catch { this.setState({ error: this.props.locale === 'ar' ? 'تعذر حفظ السلة على هذا الجهاز. لا تغلق الصفحة.' : 'Your cart could not be saved on this device. Keep this page open.' }); }
    }
  }
  private onStorage = (event: StorageEvent) => {
    if (event.key === draftKey(this.scope) && !this.submitting) {
      this.setState({ ...readDraft(this.scope), quote: null });
      void this.restorePending();
    }
  };
  private restorePending = async () => {
    if (this.scope === 'guest') return;
    try {
      const scope = this.scope;
      const pending = await window.CustomerSubmission.peek(scope);
      if (scope !== this.scope) return;
      this.setState(s => ({ pendingOrder: pending || null, cart: pending?.draft?.cart || s.cart, orderNote: pending?.draft?.orderNote ?? s.orderNote, promo: pending?.draft?.promo ?? s.promo }));
    } catch (cause) { this.fail(cause); }
  };
  private canEditCart() {
    if (!this.state.pendingOrder && !this.submitting) return true;
    this.setState({ error: this.props.locale === 'ar' ? 'تحقق من إرسال الطلب السابق أولاً باستخدام زر إعادة المحاولة.' : 'Resolve the previous order using Retry before changing this cart.' });
    return false;
  }

  private onPop = () => {
    const { screen, itemKey } = parsePath(window.location.pathname);
    this.setState({ screen, itemKey: itemKey ?? this.state.itemKey });
  };

  private push(screen: Screen, itemKey?: string | null) {
    const path = pathFor(screen, itemKey ?? undefined);
    if (window.location.pathname !== path) window.history.pushState({ screen }, '', path);
  }

  private go(screen: Screen) {
    this.setState({ screen });
    this.push(screen);
    window.scrollTo(0, 0);
    if (screen === 'orders' && this.state.signedIn) void this.loadOrders();
  }

  private fail = (cause: unknown) => {
    const error = cause instanceof Error ? cause.message : String(cause);
    this.setState({ error, busy: false });
  };

  private loadAccount = async () => {
    try {
      const body = await customerRequest<{ customer: CustomerProfile; addresses: CustomerAddress[] }>('profile');
      const addresses = Array.isArray(body.addresses) ? body.addresses : [];
      let selectedAddressId = this.state.selectedAddressId;
      if (!selectedAddressId || !addresses.some((address) => address.id === selectedAddressId)) {
        selectedAddressId = addresses[0]?.id || null;
      }
      const chosen = addresses.find((address) => address.id === selectedAddressId);
      const areaIdx = chosen ? this.areaIndexForAddress(chosen) : this.state.areaIdx;
      this.setState({
        signedIn: true,
        profile: body.customer,
        addresses,
        selectedAddressId,
        areaIdx: Math.max(0, areaIdx),
        addr: chosen ? {
          street: chosen.street,
          landmark: chosen.details,
          phone: body.customer?.phone || '',
          label: chosen.label || { ar: 'البيت', en: 'Home' },
        } : { ...this.state.addr, phone: body.customer?.phone || this.state.addr.phone },
      });
      if (selectedAddressId) localStorage.setItem('cc.customer.address.v1', selectedAddressId);
      await this.loadOrders();
      return body.customer;
    } catch (cause) {
      this.fail(cause);
      return null;
    }
  };

  private loadOrders = async () => {
    try {
      const body = await customerRequest<{ orders: CustomerOrder[] }>('orders');
      const history: HistoryOrder[] = (body.orders || []).map((order) => ({
        no: String(order.orderNo),
        when: order.createdAt ? new Date(order.createdAt).toLocaleString(this.props.locale === 'ar' ? 'ar-IQ' : 'en-IQ', { numberingSystem: 'latn' }) : '',
        total: Number(order.finalTotal ?? order.total ?? 0),
        status: String(order.status || ''),
        lines: [String(order.status || ''), String(order.branch || '')].filter(Boolean),
      }));
      this.setState({ history });
    } catch (cause) { this.fail(cause); }
  };

  private areaIndexForAddress(address: CustomerAddress) {
    return this.AREAS.findIndex((area) =>
      area.routingKey === address.area || area.name.ar === address.area || area.name.en === address.area);
  }

  private openItem(key: string) {
    this.itemReturn = this.state.screen === 'item' ? 'catalog' : this.state.screen;
    this.setState({ screen: 'item', itemKey: key, sel: {}, qty: 1, notes: '' });
    this.push('item', key);
    window.scrollTo(0, 0);
  }

  /* -------------------------------------------------------------- selection ops */

  private pickOne(gid: string, i: number) {
    this.setState((s) => ({ sel: { ...s.sel, [gid]: i } }));
  }
  private toggleMany(gid: string, i: number) {
    this.setState((s) => {
      const cur = asList(s.sel[gid]).slice();
      const at = cur.indexOf(i);
      if (at > -1) cur.splice(at, 1); else cur.push(i);
      return { sel: { ...s.sel, [gid]: cur } };
    });
  }
  private bumpAddon(gid: string, i: number, d: number) {
    this.setState((s): Pick<State, 'sel'> | null => {
      const cur: ModifierCounts = { ...asCounts(s.sel[gid]) };
      const next = (cur[i] || 0) + d;
      if (next < 0 || next > this.ADDON_MAX) return null;
      cur[i] = next;
      if (cur[i] <= 0) delete cur[i];
      return { sel: { ...s.sel, [gid]: cur } };
    });
  }
  private bumpQuota(gid: string, i: number, d: number, max: number) {
    this.setState((s): Pick<State, 'sel'> | null => {
      const cur: ModifierCounts = { ...asCounts(s.sel[gid]) };
      const total = this.quotaCount(cur);
      const now = cur[i] || 0;
      if (d > 0 && total >= max) return null;
      if (d < 0 && now <= 0) return null;
      cur[i] = now + d;
      if (cur[i] <= 0) delete cur[i];
      return { sel: { ...s.sel, [gid]: cur } };
    });
  }

  /* -------------------------------------------------------------------- the cart */

  private addToCart() {
    if (!this.canEditCart()) return;
    const item = this.itemByKey(this.state.itemKey);
    if (!item || this.missing(item, this.state.sel) > 0) return;
    const line: CartLine = {
      itemKey: item.key,
      name: this.nm(item.name),
      unit: this.unitPrice(item, this.state.sel),
      qty: this.state.qty,
      notes: this.summarize(item, this.state.sel, this.state.notes),
      optionIds: this.optionIds(item, this.state.sel),
      note: this.state.notes.trim(),
    };
    this.setState((s) => ({ cart: s.cart.concat([line]), quote: null, screen: 'cart' }));
    this.push('cart');
    window.scrollTo(0, 0);
  }

  private quickAdd(key: string) {
    if (!this.canEditCart()) return;
    const item = this.itemByKey(key);
    if (!item) return;
    if (this.missing(item, {}) > 0) { this.openItem(key); return; }
    this.setState((s) => {
      const at = s.cart.findIndex((l) => l.itemKey === key && l.notes.length === 0);
      if (at > -1) {
        const c = s.cart.slice();
        c[at] = { ...c[at], qty: c[at].qty + 1 };
        return { cart: c, quote: null };
      }
      return { cart: s.cart.concat([{
        itemKey: key, name: this.nm(item.name), unit: item.price, qty: 1, notes: [], optionIds: [], note: '',
      }]), quote: null };
    });
  }

  private lineQty(i: number, d: number) {
    if (!this.canEditCart()) return;
    this.setState((s) => {
      const c = s.cart.slice();
      c[i] = { ...c[i], qty: c[i].qty + d };
      if (c[i].qty <= 0) c.splice(i, 1);
      return { cart: c, quote: null };
    });
  }
  private removeLine(i: number) {
    if (!this.canEditCart()) return;
    this.setState((s) => { const c = s.cart.slice(); c.splice(i, 1); return { cart: c, quote: null }; });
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
  get promoActive() {
    const p = this.cfg.payment.promo;
    if (!p.enabled) return false;
    const now = new Date();
    if (p.startAt && now < new Date(p.startAt)) return false;
    if (p.endAt && now > new Date(p.endAt)) return false;
    return true;
  }
  get discount() {
    if (this.state.quote) return Number(this.state.quote.discount || 0);
    return this.state.promoOn ? Math.round(this.subtotal * (Number(this.cfg.payment.promo.percent || 0) / 100)) : 0;
  }
  get total() { return this.state.quote ? Number(this.state.quote.finalTotal || 0) : this.subtotal + this.fee - this.discount; }

  private orderItemsPayload() {
    return this.state.cart.map((line) => ({
      sku: this.itemByKey(line.itemKey)?.sku || line.itemKey,
      qty: line.qty,
      optionIds: line.optionIds,
      note: line.note,
    }));
  }

  private currentAddress() {
    return this.state.addresses.find((address) => address.id === this.state.selectedAddressId) || null;
  }

  private reviewCheckout = async () => {
    if (this.state.pendingOrder) { await this.placeOrder(); return; }
    if (!this.state.cart.length || this.state.busy || this.belowMin) return;
    if (!this.state.signedIn) {
      this.setState({ desiredAfterAuth: 'checkout', screen: 'signin', authError: '' });
      this.push('signin');
      return;
    }
    if (!this.state.profile?.firstName || !this.state.profile?.lastName || !this.state.profile?.phone) {
      this.setState({ error: this.props.locale === 'ar' ? 'يجب إكمال الاسم ورقم الهاتف في حساب Staging أولاً.' : 'Complete the name and phone number in your Staging account first.' });
      return;
    }
    if (!this.state.selectedAddressId) { this.go('address'); return; }
    this.setState({ busy: true, error: '' });
    try {
      const body = await customerRequest<{ quote: TrustedQuote }>('quote', {
        serviceType: 'delivery',
        addressId: this.state.selectedAddressId,
        items: this.orderItemsPayload(),
        promoCode: this.state.promo.trim(),
        deliveryWhen: 'now',
      });
      this.setState({ quote: body.quote, promoOn: Boolean(body.quote.promoCode), screen: 'checkout', busy: false });
      this.push('checkout');
      window.scrollTo(0, 0);
    } catch (cause) { this.fail(cause); }
  };

  private placeOrder = async () => {
    if (this.state.busy || this.submitting) return;
    if (!readCustomerSession()?.user?.id || this.scope !== readCustomerSession()?.user?.id) {
      this.go('signin'); return;
    }
    this.submitting = true;
    this.setState({ busy: true, error: '' });
    const scope = this.scope;
    let pending: PendingOrder | undefined;
    try {
      // Check the immutable envelope before quoting: the server may have already
      // created the order even though its response never reached this browser.
      pending = await window.CustomerSubmission.peek(scope) || this.state.pendingOrder || undefined;
      if (!pending) {
        if (!this.state.quote) {
          this.submitting = false;
          this.setState({ busy: false }, () => { void this.reviewCheckout(); });
          return;
        }
        pending = await window.CustomerSubmission.begin(scope, {
          platform: 'web', clientRequestId: crypto.randomUUID(), serviceType: 'delivery',
          addressId: this.state.selectedAddressId, items: this.orderItemsPayload(),
          promoCode: this.state.promo.trim(), deliveryWhen: 'now', generalNotes: this.state.orderNote.trim(),
        }, { cart: this.state.cart, orderNote: this.state.orderNote, promo: this.state.promo });
      }
      this.setState({ pendingOrder: pending });
      const body = pending.response || await customerRequest<{ order: CustomerOrder }>('create-order', pending.payload);
      if (!body.order?.orderNo) throw new Error('Order confirmation was incomplete. Please retry.');
      if (!pending.response) await window.CustomerSubmission.confirm(scope, pending.payload.clientRequestId, body);
      const created = body.order;
      const order: HistoryOrder = {
        no: String(created.orderNo), when: this.t['orders.today'],
        total: Number(created.finalTotal || 0), status: String(created.status || 'waiting'),
        lines: (pending.draft?.cart || this.state.cart).map(l => (l.qty > 1 ? l.qty + '× ' : '') + l.name),
      };
      // Persist the empty cart before removing the confirmed recovery record.
      saveDraft(scope, emptyDraft());
      await window.CustomerSubmission.finish(scope, pending.payload.clientRequestId);
      if (scope !== this.scope) return;
      this.setState(s => ({
        lastOrder: order, history: [order].concat(s.history.filter(o => o.no !== order.no)),
        ...emptyDraft(), quote: null, promoOn: false, screen: 'confirm', busy: false, pendingOrder: null,
      }));
      sessionStorage.removeItem('cc.customer.pending-order.v1');
      this.push('confirm');
      window.scrollTo(0, 0);
      void this.loadOrders();
    } catch (cause) {
      // Only definite validation rejection permits a new request. Network
      // failures, 5xx and idempotency conflicts retain the original envelope.
      if (pending && cause instanceof CustomerRequestError && cause.status === 422) {
        await window.CustomerSubmission.reject(scope, pending.payload.clientRequestId);
        this.setState({ pendingOrder: null, quote: null });
      }
      this.fail(cause);
    } finally {
      this.submitting = false;
      this.setState({ busy: false });
    }
  };

  private saveAddress = async () => {
    if (this.state.busy) return;
    if (!this.state.signedIn) {
      this.setState({ desiredAfterAuth: 'address', screen: 'signin' }); this.push('signin'); return;
    }
    const street = this.nm(this.state.addr.street).trim();
    if (!street) {
      this.setState({ error: this.props.locale === 'ar' ? 'أدخل اسم الشارع.' : 'Enter the street.' }); return;
    }
    this.setState({ busy: true, error: '' });
    try {
      const body = await customerRequest<{ address: CustomerAddress; addresses: CustomerAddress[] }>('address-save', {
        label: this.nm(this.state.addr.label),
        area: this.area.routingKey || this.nm(this.area.name),
        street,
        details: this.nm(this.state.addr.landmark),
      });
      localStorage.setItem('cc.customer.address.v1', body.address.id);
      this.setState({
        addresses: body.addresses || [], selectedAddressId: body.address.id, quote: null, busy: false,
        screen: this.state.cart.length ? 'cart' : 'menu',
      });
      this.push(this.state.cart.length ? 'cart' : 'menu');
    } catch (cause) { this.fail(cause); }
  };

  private continueEmail = () => {
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.state.email.trim());
    if (!valid) { this.setState({ authError: this.props.locale === 'ar' ? 'أدخل بريداً إلكترونياً صحيحاً.' : 'Enter a valid email address.' }); return; }
    this.setState({ screen: 'password', authError: '' }); this.push('password');
  };

  private submitPassword = async () => {
    if (this.state.password.length < 8 || this.state.busy) {
      if (this.state.password.length < 8) this.setState({ authError: this.props.locale === 'ar' ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.' : 'Password must be at least 8 characters.' });
      return;
    }
    this.setState({ busy: true, authError: '' });
    try {
      await signInCustomer(this.state.email.trim().toLowerCase(), this.state.password);
      const guest = this.scope === 'guest' ? { cart: this.state.cart, orderNote: this.state.orderNote, promo: this.state.promo } : null;
      this.scope = readCustomerSession()?.user?.id || 'guest';
      const draft = readDraft(this.scope);
      const adopted = draft.cart.length ? draft : guest || draft;
      saveDraft(this.scope, adopted);
      this.setState({ ...adopted, quote: null, pendingOrder: null });
      localStorage.removeItem(draftKey('guest'));
      await this.restorePending();
      const profile = await this.loadAccount();
      const target = this.state.desiredAfterAuth || 'menu';
      this.setState({ signedIn: true, profile: profile || this.state.profile, busy: false, password: '', desiredAfterAuth: null, screen: target });
      this.push(target);
    } catch (cause) {
      this.setState({ authError: cause instanceof Error ? cause.message : String(cause), busy: false });
    }
  };

  private accountAction = async () => {
    if (this.submitting) return;
    if (!this.state.signedIn) {
      this.setState({ screen: 'signin', authError: '', desiredAfterAuth: 'account' }); this.push('signin'); return;
    }
    await signOutCustomer();
    this.scope = 'guest';
    this.setState({ ...emptyDraft(), quote: null, pendingOrder: null, signedIn: false, profile: null, addresses: [], selectedAddressId: null, history: [], screen: 'signin' });
    this.push('signin');
  };

  /* ---------------------------------------------------------------- view model */

  buildViewModel(): ViewModel {
    const s = this.state;
    const t = this.t;
    const A = this.area;
    const cashOnly = !this.flag('cardPayment', false);
    const q = s.q.trim().toLowerCase();
    const items = this.ITEMS;
    const categories = this.CATS;
    const isLanding = s.screen === 'menu';
    const activeCategory = categories[s.cat];
    const categoryByKey = new Map(categories.map((category) => [category.key, category]));
    const featuredKey = this.cfg.sections['home.featured']?.itemKey;
    const configuredFeature = items.find((it) => it.key === featuredKey);
    const family = isLanding ? items.filter((it) => /^(وجبة|طبق|كيلو)|10 قطع/.test(it.name.ar)) : [];
    const featured = configuredFeature || family.find((it) => /^طبق.*ستي\s*سنتر/.test(it.name.ar)) || family[0] || items[0];
    const iconFor = (category?: typeof activeCategory) => categoryIllustration(
      category ? `${category.name.en} ${category.name.ar}` : '',
    );
    const toMenuItem = (it: ItemConfig): MenuItemVM => ({
      key: it.key, n: this.nm(it.name), d: this.nm(it.description), price: money(it.price),
      image: it.image || `item.${it.key}`,
      icon: iconFor(categoryByKey.get(it.category)),
      tag: it.tag ? this.nm(it.tag) : '', open: () => this.openItem(it.key),
    });

    const src = q
      ? items.filter((it) => [this.nm(it.name), this.nm(it.description)].some((value) => value.toLowerCase().includes(q)))
      : items;
    const itemsByCategory = new Map<string, MenuItemVM[]>();
    if (s.screen === 'catalog' && !q) {
      for (const item of items) {
        const list = itemsByCategory.get(item.category) || [];
        list.push(toMenuItem(item));
        itemsByCategory.set(item.category, list);
      }
    }
    const homePicks = isLanding ? categories.flatMap((category) => {
      const pick = items.find((it) => it.category === category.key);
      return pick ? [pick] : [];
    }).slice(0, 6) : [];

    const item = this.itemByKey(s.itemKey);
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
          badge: t['group.required'],
          badgeBg: red, badgeFg: '#fff', badgeBc: red,
          opts: g.options.map((o, i): OptionVM => ({
            n: this.nm(o.name),
            plus: o.price ? '+ ' + money(o.price) + ' ' + t['common.currency'] : '',
            deco: 'none', w: chosen === i ? 800 : 500, fg: ink, priceFg: grey,
            dotRadius: '50%', boxBg: 'transparent', tick: 0,
            dotBc: chosen === i ? red : 'var(--color-neutral-500)', dotBg: red, dotOp: chosen === i ? 1 : 0,
            pick: () => this.pickOne(g.key, i),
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
              pick: () => this.toggleMany(g.key, i),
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
            const full = n >= this.ADDON_MAX;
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
              inc: () => this.bumpAddon(g.key, i, 1), dec: () => this.bumpAddon(g.key, i, -1),
            };
          }),
        };
      }
      const counts = asCounts(v);
      const max = Number(g.max || 0);
      const c = this.quotaCount(v);
      const left = max - c;
      const full = c >= max;
      return {
        ...common,
        hint: t['group.hintQuota'],
        badge: t['group.required'],
        badgeBg: red, badgeFg: '#fff', badgeBc: red,
        quotaLabel: fill(t['group.quotaLabel'], { n: c, max }),
        quotaLeft: left > 0 ? fill(t['group.quotaLeft'], { n: left }) : t['group.quotaDone'],
        bars: Array.from({ length: max }, (_, i): QuotaBarVM => ({ bg: i < c ? red : 'var(--color-neutral-700)' })),
        opts: g.options.map((o, i): OptionVM => {
          const n = counts[i] || 0;
          return {
            n: this.nm(o.name), count: n, w: n ? 800 : 500, fg: n ? ink : 'var(--color-text)',
            plus: '', priceFg: grey, bc: n ? ink : div,
            decOp: n ? 1 : 0.3, incOp: full ? 0.3 : 1,
            incBg: n ? ink : 'transparent', incFg: n ? '#f3f2f2' : ink,
            inc: () => this.bumpQuota(g.key, i, 1, max), dec: () => this.bumpQuota(g.key, i, -1, max),
          };
        }),
      };
    });

    const cartQty = s.cart.reduce((t2, l) => t2 + l.qty, 0);
    const tabOn = (k: string) =>
      (!isLanding && s.screen === k)
      || (k === 'menu' && (s.screen === 'catalog' || s.screen === 'cats' || s.screen === 'item'))
      || (k === 'cart' && (s.screen === 'checkout' || s.screen === 'confirm'));

    const savedOn = this.flag('savedAddresses', true) && s.addresses.length > 0;
    const upsellTabs = this.cfg.upsellTabs;
    const upsellCategory = upsellTabs[s.upsellTab]?.category;
    const categoryTiles = categories.map((c, i): CategoryStripVM => ({
      key: c.key, short: this.nm(c.short) || this.nm(c.name), full: this.nm(c.name),
      image: c.image || `category.${c.key}`, icon: iconFor(c),
      pick: () => {
        this.push('catalog');
        this.setState({ cat: i, q: '', screen: 'catalog' }, () => {
          const section = document.getElementById(`cc-category-${c.key}`);
          if (section) section.scrollIntoView({ block: 'start' });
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
      isOrders: s.screen === 'orders', isAccount: s.screen === 'account', isSignin: s.screen === 'signin',
      isOtp: s.screen === 'password', isCats: s.screen === 'cats', isArea: s.screen === 'area',

      /* home */
      isLanding, menuCurrent: s.screen === 'catalog' || s.screen === 'cats' || s.screen === 'item',
      goHome: () => { this.setState({ q: '' }); this.go('menu'); },
      showPoster: isLanding && sectionVisible(this.cfg, 'home.poster') && this.flag('poster', true),
      showHero: isLanding && !!featured && sectionVisible(this.cfg, 'home.featured') && this.flag('featuredBanner', true),
      featureImage: featured?.image || '',
      featureIcon: iconFor(categoryByKey.get(featured?.category || '')),
      featureName: featured ? this.cfg.copy[this.props.locale]?.['copy.featuredTitle']?.trim() || this.nm(featured.name) : '',
      featureDescription: featured ? this.nm(featured.description) : '',
      featurePrice: featured ? money(featured.price) : '',
      homePicks: isLanding ? homePicks.map(toMenuItem) : [],
      homeFamilies: isLanding ? family.slice(0, 6).map(toMenuItem) : [],
      homeNew: isLanding ? items.filter((it) => it.tag && /^(new|جديد)/i.test(it.tag.en || it.tag.ar)).slice(0, 6).map(toMenuItem) : [],
      activeMenuCategory: activeCategory?.key || '',
      menuSections: categories.flatMap((category) => {
        const list = itemsByCategory.get(category.key);
        return list ? [{ key: category.key, name: this.nm(category.name), count: fill(t['menu.itemCount'], { n: list.length }), items: list }] : [];
      }),
      onVisibleCategory: (key) => {
        const cat = categories.findIndex((category) => category.key === key);
        if (cat !== this.state.cat && cat !== -1) this.setState({ cat });
      },
      showSearch: sectionVisible(this.cfg, 'home.search') && this.flag('search', true),
      posterKicker: t['copy.posterKicker'], posterLine1: t['copy.posterLine1'], posterLine2: t['copy.posterLine2'],
      featuredKicker: configuredFeature ? t['copy.featuredKicker'] : t['home.featuredDish'],
      brandName: this.nm(this.cfg.brand.name),
      brandLogo: this.cfg.assets['brand.logo'] ? (this.cfg.assets['brand.logo'].enabled === false ? '' : this.cfg.assets['brand.logo'].src) : this.cfg.brand.logo || 'assets/logo-tight.png',

      areaName: this.nm(A.name), areaMins: Number(s.quote?.eta || A.deliveryMinutes), areaFee: money(this.fee),
      addrStreet: this.nm(s.addr.street), addrLandmark: this.nm(s.addr.landmark),
      addrPhone: s.profile?.phone || s.addr.phone, addrLabel: this.nm(s.addr.label),

      query: s.q, hasQuery: q.length > 0, noQuery: q.length === 0,
      searchPlaceholder: t['copy.searchPlaceholder'],
      onQuery: (e: React.ChangeEvent<HTMLInputElement>) => this.setState({ q: e.target.value }),
      clearQuery: () => this.setState({ q: '' }),

      catName: this.nm(activeCategory?.name),
      cats: categoryTiles,
      goCats: () => this.go('cats'),
      goArea: () => { this.setState({ screen: 'area', areaQuery: '' }); this.push('area'); window.scrollTo(0, 0); },

      hasSaved: savedOn,
      savedList: s.addresses.map((sa): SavedAddressVM => {
        const on = s.selectedAddressId === sa.id;
        const addressArea = this.AREAS[this.areaIndexForAddress(sa)];
        return {
          label: sa.label, street: sa.street, area: addressArea ? this.nm(addressArea.name) : sa.area,
          bg: on ? 'var(--color-accent-100)' : 'transparent',
          dotBc: on ? red : 'var(--color-neutral-500)', dotBg: on ? red : 'transparent',
          pick: () => {
            localStorage.setItem('cc.customer.address.v1', sa.id);
            this.setState((p) => ({
              selectedAddressId: sa.id, areaIdx: Math.max(0, this.areaIndexForAddress(sa)), quote: null,
              addr: { ...p.addr, street: sa.street, landmark: sa.details, label: sa.label },
            }));
          },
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
            pick: () => this.setState({ areaIdx: x.i, selectedAddressId: null, quote: null }),
          }));
      })(),
      noAreaResults: (() => {
        const aq = s.areaQuery.trim();
        return aq.length > 0 && !this.AREAS.some((a) => this.nm(a.name).indexOf(aq) > -1);
      })(),
      outsideZone: t['copy.outsideZone'],

      listTitle: q ? t['menu.searchResults'] : this.nm(activeCategory?.name) || t['nav.menu'],
      listCount: fill(t['menu.itemCount'], { n: src.length }),
      items: q ? src.map(toMenuItem) : [],
      noResultsVisible: src.length === 0,
      noResultsTitle: t['copy.noResults'],
      openFeature: () => {
        if (featured) this.openItem(featured.key);
        else this.go('catalog');
      },

      /* item */
      itemCat: item ? this.nm(this.CATS[this.catIndexOf(item)]?.name) : '',
      itemName: item ? this.nm(item.name) : '',
      itemDesc: item ? this.nm(item.description) : '',
      itemBase: item ? money(item.price) : '0',
      itemImage: item?.image || (item ? `item.${item.key}` : 'productPlaceholder'),
      itemIcon: iconFor(categoryByKey.get(item?.category || '')),
      itemBack: () => this.go(this.itemReturn),
      groups,
      qty: s.qty, notes: s.notes,
      itemNotesTitle: t['copy.itemNotesTitle'], itemNotesHint: t['copy.itemNotesHint'],
      itemNoteMax: this.cfg.ordering.itemNoteMaxLength,
      notesCount: fill(t['item.notesCounter'], { n: s.notes.length, max: this.cfg.ordering.itemNoteMaxLength }),
      onNotes: (e: React.ChangeEvent<HTMLTextAreaElement>) => this.setState({ notes: e.target.value.slice(0, this.cfg.ordering.itemNoteMaxLength) }),
      qtyUp: () => this.setState((p) => ({ qty: p.qty + 1 })),
      qtyDown: () => this.setState((p) => ({ qty: Math.max(1, p.qty - 1) })),
      trashOp: s.qty <= 1 ? 1 : 0, minusOp: s.qty <= 1 ? 0 : 1,
      itemTotal: item ? money(this.unitPrice(item, s.sel) * s.qty) : '0',
      addLabel: miss > 0 ? fill(t['item.completeRequired'], { n: miss }) : t['item.addToCart'],
      addBg: miss > 0 ? 'var(--color-neutral-300)' : red,
      addFg: miss > 0 ? 'var(--color-neutral-600)' : '#fff',
      addPriceOp: miss > 0 ? 0 : 1,
      addToCart: () => this.addToCart(),

      /* cart */
      cartCount: fill(cartQty === 1 ? t['cart.itemsOne'] : t['cart.itemsMany'], { n: cartQty }),
      cartSubtotal: money(this.subtotal),
      showCartBar: sectionVisible(this.cfg, 'cartBar') && cartQty > 0 && (isLanding || s.screen === 'catalog'),
      hasCart: cartQty > 0, cartQty,
      cartEmpty: s.cart.length === 0, cartFull: s.cart.length > 0,
      emptyCartTitle: t['copy.emptyCartTitle'], emptyCartBody: t['copy.emptyCartBody'],
      lines: s.cart.map((l, i): CartLineVM => ({
        n: l.name, qty: l.qty, unit: money(l.unit), total: money(l.unit * l.qty),
        image: this.itemByKey(l.itemKey)?.image || `item.${l.itemKey}`,
        notes: l.notes, noteLine: l.notes.join(' · '),
        trashOp: l.qty <= 1 ? 1 : 0, minusOp: l.qty <= 1 ? 0 : 1,
        inc: () => this.lineQty(i, 1), dec: () => this.lineQty(i, -1), remove: () => this.removeLine(i),
      })),

      showUpsell: sectionVisible(this.cfg, 'cart.upsell') && this.flag('upsell', true),
      upsellTitle: t['copy.upsellTitle'], upsellHint: t['copy.upsellHint'],
      upsellTabs: upsellTabs.map((tab, i): UpsellTabVM => ({
        label: this.nm(tab.name), w: s.upsellTab === i ? 800 : 600,
        bc: s.upsellTab === i ? ink : div, bg: s.upsellTab === i ? ink : 'transparent',
        fg: s.upsellTab === i ? 'var(--color-bg)' : ink,
        pick: () => this.setState({ upsellTab: i }),
      })),
      upsell: items.filter((it) => it.category === upsellCategory).map((it): UpsellItemVM => ({
        n: this.nm(it.name), image: it.image || `item.${it.key}`, price: money(it.price), add: () => this.quickAdd(it.key),
      })),

      kitchenNoteOpen: s.kitchenNoteOpen && this.flag('kitchenNotes', true),
      kitchenNoteLabel: s.orderNote.trim() ? s.orderNote.trim() : t['cart.addNote'],
      toggleKitchenNote: () => this.setState((p) => ({ kitchenNoteOpen: !p.kitchenNoteOpen })),
      orderNote: s.orderNote,
      orderNoteMax: this.cfg.ordering.orderNoteMaxLength,
      onOrderNote: (e: React.ChangeEvent<HTMLTextAreaElement>) => { if (this.canEditCart()) this.setState({ orderNote: e.target.value.slice(0, this.cfg.ordering.orderNoteMaxLength) }); },

      showPromo: sectionVisible(this.cfg, 'cart.promo') && this.flag('promoCodes', true) && this.promoActive,
      promo: s.promo, promoOn: s.promoOn, discount: money(this.discount),
      promoTitle: t['copy.promoTitle'], promoPlaceholder: t['copy.promoPlaceholder'],
      promoCode: this.cfg.payment.promo.code, promoPercent: this.cfg.payment.promo.percent,
      onPromo: (e: React.ChangeEvent<HTMLInputElement>) => { if (this.canEditCart()) this.setState({ promo: e.target.value }); },
      applyPromo: () => this.setState({ promoOn: false, quote: null }),

      total: money(this.total),
      feeLabel: this.fee === 0 ? t['cart.free'] : money(this.fee) + ' ' + t['common.currency'],
      feeFg: this.fee === 0 ? 'var(--color-accent-700)' : 'inherit',
      showFreeHint: this.freeOver > 0 && this.subtotal < this.freeOver && this.subtotal > 0,
      freeHint: fill(t['cart.freeHint'], { amount: money(Math.max(0, this.freeOver - this.subtotal)) }),
      checkoutLabel: this.belowMin ? fill(t['cart.minOrder'], { amount: money(this.minOrder) }) : t['checkout.title'],
      checkoutBg: this.belowMin ? 'var(--color-neutral-300)' : red,
      checkoutFg: this.belowMin ? 'var(--color-neutral-600)' : '#fff',
      checkoutPriceOp: this.belowMin ? 0 : 1,

      /* checkout */
      isLater: s.timeMode === 'later',
      asapW: s.timeMode === 'asap' ? 800 : 600,
      asapBc: s.timeMode === 'asap' ? red : div,
      asapBg: s.timeMode === 'asap' ? red : 'transparent',
      asapFg: s.timeMode === 'asap' ? '#fff' : ink,
      pickAsap: () => this.setState({ timeMode: 'asap' }),
      cashOnly, cardOpacity: cashOnly ? 0.45 : 1,
      cardTag: cashOnly ? t['common.comingSoon'] : t['common.enabled'],
      placeOrder: this.placeOrder,

      /* confirmation */
      orderNo: s.lastOrder ? s.lastOrder.no : '',
      orderTotal: s.lastOrder ? money(s.lastOrder.total) : '0',
      orderLines: s.lastOrder ? s.lastOrder.lines.map((l) => this.nm(l)) : [],

      /* address */
      addrBack: () => this.go(s.cart.length ? 'cart' : 'menu'),
      saveAddress: this.saveAddress,
      areas: this.AREAS.map((a, i): AreaRowVM => ({
        n: this.nm(a.name),
        meta: fill(t['area.meta'], { fee: money(a.deliveryFee), mins: a.deliveryMinutes }),
        w: s.areaIdx === i ? 800 : 600,
        bg: s.areaIdx === i ? 'var(--color-accent-100)' : 'transparent',
        dotBc: s.areaIdx === i ? red : 'var(--color-neutral-500)',
        dotBg: s.areaIdx === i ? red : 'transparent',
        pick: () => this.setState({ areaIdx: i, selectedAddressId: null, quote: null }),
      })),
      onStreet: (e: React.ChangeEvent<HTMLInputElement>) => this.setState((p) => ({ addr: { ...p.addr, street: e.target.value } })),
      onLandmark: (e: React.ChangeEvent<HTMLInputElement>) => this.setState((p) => ({ addr: { ...p.addr, landmark: e.target.value } })),
      onPhone: (e: React.ChangeEvent<HTMLInputElement>) => this.setState((p) => ({ addr: { ...p.addr, phone: e.target.value } })),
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
      history: s.history.map((o): HistoryRowVM => ({
        no: o.no, when: this.nm(o.when), total: money(o.total),
        summary: o.lines.map((l) => this.nm(l)).join(' · '),
        reorder: () => this.go('menu'),
      })),
      historyCount: fill(t['orders.count'], { n: s.history.length }),
      notifBg: s.notif ? red : 'transparent',
      notifKnob: s.notif ? '#fff' : '#201e1d',
      notifJustify: s.notif ? 'flex-start' : 'flex-end',
      toggleNotif: () => this.setState((p) => ({ notif: !p.notif })),

      /* auth */
      email: s.email, password: s.password,
      onEmail: (e: React.ChangeEvent<HTMLInputElement>) => this.setState({ email: e.target.value, authError: '' }),
      onPassword: (e: React.ChangeEvent<HTMLInputElement>) => this.setState({ password: e.target.value, authError: '' }),
      authError: s.authError,
      accountActionLabel: s.signedIn ? t['account.signOut'] : (this.props.locale === 'ar' ? 'تسجيل الدخول' : 'Sign in'),
      isSignedIn: s.signedIn,
      profileName: [s.profile?.firstName, s.profile?.lastName].filter(Boolean).join(' '),
      otpSendBg: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email.trim()) ? red : 'var(--color-neutral-300)',
      otpSendFg: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email.trim()) ? '#fff' : 'var(--color-neutral-600)',
      sendOtp: this.continueEmail,
      otpBoxes: [] as OtpBoxVM[],
      keys: [] as KeypadKeyVM[],
      verifyBg: s.password.length >= 8 ? red : 'var(--color-neutral-300)',
      verifyFg: s.password.length >= 8 ? '#fff' : 'var(--color-neutral-600)',
      verifyOtp: this.submitPassword,

      busy: s.busy,
      error: s.error,
      dismissError: () => this.setState({ error: '' }),
      toggleLanguage: () => this.props.onLocale(this.props.locale === 'ar' ? 'en' : 'ar'),

      /* shell */
      showNav: sectionVisible(this.cfg, 'bottomNav') && s.screen !== 'signin' && s.screen !== 'password' && s.screen !== 'item',
      tabMenuW: tabOn('menu') ? 800 : 600,
      tabMenuSw: tabOn('menu') ? 2.4 : 1.9,
      tabCartW: tabOn('cart') ? 800 : 600,
      tabCartSw: tabOn('cart') ? 2.4 : 1.9,
      tabOrdersW: tabOn('orders') ? 800 : 600,
      tabOrdersSw: tabOn('orders') ? 2.4 : 1.9,
      tabAccountW: tabOn('account') ? 800 : 600,
      tabAccountSw: tabOn('account') ? 2.4 : 1.9,

      goMenu: () => { this.setState({ q: '' }); this.go('catalog'); }, goCart: () => this.go('cart'), goCheckout: this.reviewCheckout,
      goOrders: () => this.go('orders'), goAccount: () => this.go('account'), goAddress: () => this.go('address'),
      goSignin: this.accountAction,
    };
  }

  render() {
    return <>
      {this.state.pendingOrder && <aside role="status" data-testid="pending-order" style={{ position: 'sticky', top: 0, zIndex: 1000, padding: 16, background: '#fff3cd', color: '#302600', display: 'flex', alignItems: 'center', gap: 12 }}>
        <span>{this.props.locale === 'ar' ? 'بانتظار تأكيد إرسال طلبك. أعد المحاولة للتحقق من نفس الطلب دون تكراره.' : 'Your order confirmation is pending. Retry to check the same order without duplicating it.'}</span>
        <button type="button" disabled={this.state.busy} onClick={this.placeOrder} style={{ padding: '12px 18px', flexShrink: 0 }}>{this.props.locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}</button>
      </aside>}
      {customizeTree(AppScreens(this.buildViewModel()), this.cfg, this.props.locale)}
    </>;
  }
}

export default OrderingApp;
