import type { CustomerApi } from './adapter';
import type { ApiArea, ApiMenu, ApiOrder, ApiQuote, ApiQuoteRequest, ApiSession, ApiAddress } from './types';
import { apiCall } from './routes';

/**
 * Production customer adapter. It owns no URLs: every call names a route id from
 * src/api/routes.ts, which is the only file that knows paths, base URLs and auth.
 *
 * Note the split — menu, areas and the login codes are public content routes; addresses,
 * quotes and orders are customer-authenticated routes. Admin configuration and media are
 * different surfaces again and are NOT reachable from this adapter.
 */
export class HttpCustomerApi implements CustomerApi {
  readonly kind = 'http' as const;

  getAreas() { return apiCall<ApiArea[]>('content.areas'); }
  getMenu(areaId?: string) { return apiCall<ApiMenu>('content.menu', { query: { areaId } }); }

  getAddresses() { return apiCall<ApiAddress[]>('customer.addresses.list'); }
  saveAddress(address: Omit<ApiAddress, 'id'> & { id?: string }) {
    return apiCall<ApiAddress>('customer.addresses.save', { body: address });
  }
  quote(request: ApiQuoteRequest) { return apiCall<ApiQuote>('customer.quote', { body: request }); }
  placeOrder(quoteId: string, payment: { method: 'cash' | 'card'; note?: string }) {
    return apiCall<ApiOrder>('customer.orders.place', { body: { quoteId, payment } });
  }
  getOrders() { return apiCall<ApiOrder[]>('customer.orders.list'); }
  getOrder(id: string) { return apiCall<ApiOrder>('customer.orders.get', { params: { id } }); }

  requestOtp(phone: string) {
    return apiCall<{ sent: boolean; retryAfterSeconds: number }>('auth.otpRequest', { body: { phone } });
  }
  verifyOtp(phone: string, code: string) {
    return apiCall<ApiSession>('auth.otpVerify', { body: { phone, code } });
  }
}
