import type { ApiArea, ApiMenu, ApiOrder, ApiQuote, ApiQuoteRequest, ApiSession, ApiAddress } from './types';

/**
 * The complete data contract of the customer frontend. Every screen's needs are listed
 * in INTEGRATION.md against these methods. Implement this interface once against the
 * City Center APIs and no component changes.
 *
 * The frontend deliberately cannot: price an order, choose a branch, or trust a total.
 */
export interface CustomerApi {
  readonly kind: 'mock' | 'http';
  getAreas(): Promise<ApiArea[]>;
  getMenu(areaId?: string): Promise<ApiMenu>;
  getAddresses(): Promise<ApiAddress[]>;
  saveAddress(address: Omit<ApiAddress, 'id'> & { id?: string }): Promise<ApiAddress>;
  /** Server-side pricing. Called on every cart change before checkout. */
  quote(request: ApiQuoteRequest): Promise<ApiQuote>;
  placeOrder(quoteId: string, payment: { method: 'cash' | 'card'; note?: string }): Promise<ApiOrder>;
  getOrders(): Promise<ApiOrder[]>;
  getOrder(id: string): Promise<ApiOrder>;
  requestOtp(phone: string): Promise<{ sent: boolean; retryAfterSeconds: number }>;
  verifyOtp(phone: string, code: string): Promise<ApiSession>;
}
