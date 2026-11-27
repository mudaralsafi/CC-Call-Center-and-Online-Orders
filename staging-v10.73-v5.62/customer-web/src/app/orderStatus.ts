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
  ['ملغى', 'cancelled'], ['تم الالغاء', 'cancelled'], ['تم الغاء الطلب', 'cancelled'],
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

export function remainingDeliveryMinutes(eta: number | null, expectedAt: string | null | undefined, now: number): number | null {
  const deadline = Date.parse(expectedAt ?? '');
  return Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - now) / 60_000)) : eta;
}
