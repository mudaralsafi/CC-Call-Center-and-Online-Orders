import type { CustomerOrder } from '../api/cityCenterGateway';

export interface CartLine {
  itemKey: string;
  name: string;
  unit: number;
  qty: number;
  notes: string[];
  optionIds: string[];
  note: string;
}
export interface CartDraft { cart: CartLine[]; orderNote: string; promo: string }
export interface PendingOrder {
  payload: Record<string, unknown> & { clientRequestId: string };
  draft?: CartDraft;
  response?: { order: CustomerOrder };
}
declare global {
  interface Window {
    CustomerSubmission: {
      begin(scope: string, payload: PendingOrder['payload'], draft: CartDraft): Promise<PendingOrder>;
      peek(scope: string): Promise<PendingOrder | undefined>;
      confirm(scope: string, key: string, response: PendingOrder['response']): Promise<unknown>;
      finish(scope: string, key: string): Promise<unknown>;
      reject(scope: string, key: string): Promise<unknown>;
    };
  }
}
export const draftKey = (scope: string) => 'cc.customer.cart.v1:' + scope;
export const emptyDraft = (): CartDraft => ({ cart: [], orderNote: '', promo: '' });
export function readDraft(scope: string): CartDraft {
  try {
    const value = JSON.parse(localStorage.getItem(draftKey(scope)) || 'null');
    if (!value || !Array.isArray(value.cart) || value.cart.length > 100) return emptyDraft();
    if (!value.cart.every((line: CartLine) => line && typeof line.itemKey === 'string'
      && typeof line.name === 'string' && Number.isFinite(line.unit) && line.unit >= 0
      && Number.isInteger(line.qty) && line.qty > 0 && line.qty <= 100
      && typeof line.note === 'string' && Array.isArray(line.notes) && line.notes.every(n => typeof n === 'string')
      && Array.isArray(line.optionIds) && line.optionIds.every(id => typeof id === 'string'))) return emptyDraft();
    return { cart: value.cart, orderNote: typeof value.orderNote === 'string' ? value.orderNote : '', promo: typeof value.promo === 'string' ? value.promo : '' };
  } catch { return emptyDraft(); }
}
export function saveDraft(scope: string, draft: CartDraft) {
  // Callers may pass React state structurally. Never persist account, password,
  // session, address or history fields that happen to be on that object.
  localStorage.setItem(draftKey(scope), JSON.stringify({ cart: draft.cart, orderNote: draft.orderNote, promo: draft.promo }));
}
