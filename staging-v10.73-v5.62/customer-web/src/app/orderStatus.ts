export const orderProgress = ['waiting', 'accepted', 'dispatched', 'delivered'] as const;

export type OrderStatus = typeof orderProgress[number] | 'failed' | 'cancelled' | 'unknown';

const aliases = new Map<string, OrderStatus>([
  ['waiting', 'waiting'], ['pending', 'waiting'], ['received', 'waiting'],
  ['بانتظار القبول', 'waiting'], ['بانتظار قبول الفرع', 'waiting'],
  ['accepted', 'accepted'], ['confirmed', 'accepted'], ['preparing', 'accepted'],
  ['تم القبول', 'accepted'], ['قيد التحضير', 'accepted'], ['قيد التجهيز', 'accepted'],
  ['dispatched', 'dispatched'], ['on the way', 'dispatched'], ['out for delivery', 'dispatched'],
  ['تم الارسال', 'dispatched'], ['خرج للتوصيل', 'dispatched'],
  ['delivered', 'delivered'], ['تم التوصيل', 'delivered'],
  ['cancelled', 'cancelled'], ['canceled', 'cancelled'], ['rejected', 'cancelled'],
  ['ملغى', 'cancelled'], ['ملغي', 'cancelled'], ['تم الالغاء', 'cancelled'], ['تم الغاء الطلب', 'cancelled'],
  ['failed', 'failed'], ['failed delivery', 'failed'], ['delivery failed', 'failed'],
  ['تعذر التوصيل', 'failed'], ['فشل التوصيل', 'failed'],
]);

export function orderStatus(value?: string): OrderStatus {
  const key = (value ?? '').trim().toLowerCase()
    .replace(/[إأآ]/g, 'ا').replace(/[ً-ْ]/g, '').replace(/[\s_-]+/g, ' ');
  return aliases.get(key) ?? 'unknown';
}

export function activeOrder(status: OrderStatus): boolean {
  return status === 'waiting' || status === 'accepted' || status === 'dispatched';
}

export function deliveryEstimate(eta: number | null, expectedAt: string | null | undefined, now: number) {
  const remaining = Date.parse(expectedAt ?? '') - now;
  if (!Number.isFinite(remaining)) return { minutes: eta, overdue: false };
  return remaining <= 0 ? { minutes: null, overdue: true }
    : { minutes: Math.ceil(remaining / 60_000), overdue: false };
}
