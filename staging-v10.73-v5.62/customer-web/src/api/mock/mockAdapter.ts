import type { CustomerApi } from '../adapter';
import type { ApiArea, ApiMenu, ApiOrder, ApiQuote, ApiQuoteRequest, ApiSession, ApiAddress } from '../types';
import { defaultConfig } from '../../config/defaultConfig';

/**
 * DESIGN PREVIEW ONLY — never imported by the production adapter.
 * Serves the approved design's own data so the interface can be reviewed, screenshotted
 * and regression-tested with no backend. Totals here are naive on purpose: real pricing
 * is the backend's job (see INTEGRATION.md).
 */
const latency = <T,>(value: T, ms = 180): Promise<T> => new Promise((r) => setTimeout(() => r(value), ms));

export class MockCustomerApi implements CustomerApi {
  readonly kind = 'mock' as const;

  async getAreas(): Promise<ApiArea[]> {
    return latency(defaultConfig.areas.map((a) => ({
      id: a.key, name: a.name, deliveryFee: a.deliveryFee, deliveryMinutes: a.deliveryMinutes, enabled: a.enabled,
    })));
  }

  async getMenu(): Promise<ApiMenu> {
    return latency({
      serverTime: new Date().toISOString(),
      categories: defaultConfig.categories.map((c) => ({ id: c.key, name: c.name, short: c.short, order: c.order, enabled: c.enabled })),
      modifierGroups: defaultConfig.modifierGroups.map((g) => ({
        id: g.key, name: g.name, type: g.type, required: g.required, max: g.max,
        options: g.options.map((o) => ({ id: o.key, name: o.name, price: o.price, available: o.enabled })),
      })),
      items: defaultConfig.items.map((i) => ({
        id: i.key, categoryId: i.category, name: i.name, description: i.description, price: i.price,
        tag: i.tag, available: i.enabled, order: i.order,
        modifierGroupIds: i.modifierGroups, removable: i.removable.map((r) => ({ id: r.key, name: r.name })),
      })),
    });
  }

  async getAddresses(): Promise<ApiAddress[]> {
    return latency([
      { id: 'addr-1', label: 'label.home', street: 'شارع الجامعة، بناية 42، الطابق 3', landmark: 'قرب صيدلية النور', phone: '0770 123 4567', areaId: defaultConfig.areas[0].key },
      { id: 'addr-2', label: 'label.work', street: 'شارع فلسطين، مجمع النور، مكتب 12', landmark: '', phone: '0770 123 4567', areaId: defaultConfig.areas[1].key },
    ]);
  }
  async saveAddress(address: Omit<ApiAddress, 'id'> & { id?: string }) { return latency({ ...address, id: address.id || 'addr-' + Date.now() } as ApiAddress); }

  async quote(request: ApiQuoteRequest): Promise<ApiQuote> {
    const area = defaultConfig.areas.find((a) => a.key === request.areaId) ?? defaultConfig.areas[0];
    const subtotal = request.lines.reduce((t, l) => {
      const item = defaultConfig.items.find((i) => i.key === l.itemId);
      return t + (item ? item.price * l.quantity : 0);
    }, 0);
    const promo = defaultConfig.payment.promo;
    const discount = request.promoCode && request.promoCode.toUpperCase() === promo.code ? Math.round(subtotal * (promo.percent / 100)) : 0;
    return latency({
      quoteId: 'mock-quote', subtotal, deliveryFee: area.deliveryFee, discount,
      total: subtotal + area.deliveryFee - discount, currency: 'IQD',
      etaMinutes: area.deliveryMinutes, expiresAt: new Date(Date.now() + 5 * 60000).toISOString(),
      branchId: 'mock-branch',
    });
  }

  async placeOrder(): Promise<ApiOrder> {
    return latency({
      id: 'mock-order', number: 'CC-4472', status: 'received', placedAt: new Date().toISOString(),
      total: 0, etaMinutes: defaultConfig.areas[0].deliveryMinutes, lines: [],
    });
  }
  async getOrders(): Promise<ApiOrder[]> { return latency([]); }
  async getOrder(): Promise<ApiOrder> { return this.placeOrder(); }
  async requestOtp() { return latency({ sent: true, retryAfterSeconds: 30 }); }
  async verifyOtp(phone: string): Promise<ApiSession> {
    return latency({ customerId: 'mock-customer', phone, token: 'mock-token', expiresAt: new Date(Date.now() + 864e5).toISOString() });
  }
}
