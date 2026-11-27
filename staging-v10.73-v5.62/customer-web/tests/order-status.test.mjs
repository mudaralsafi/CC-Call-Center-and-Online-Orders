import assert from 'node:assert/strict';
import test from 'node:test';
import { activeOrder, orderProgress, orderStatus, remainingDeliveryMinutes } from '../src/app/orderStatus.ts';

test('tracking labels distinguish canonical statuses and older Arabic and English values', () => {
  for (const status of [...orderProgress, 'failed', 'cancelled']) {
    assert.equal(orderStatus(status), status);
  }
  const historical = {
    'بانتظار القبول': 'waiting',
    'قيد التجهيز': 'accepted',
    'تم الإرسال': 'dispatched',
    'OUT_FOR_DELIVERY': 'dispatched',
    'تم التوصيل': 'delivered',
    'تعذّر التوصيل': 'failed',
    'تم إلغاء الطلب': 'cancelled',
    'rejected': 'cancelled',
    'unexpected value': 'unknown',
  };
  for (const [source, expected] of Object.entries(historical)) assert.equal(orderStatus(source), expected);
  assert.deepEqual(orderProgress.filter(activeOrder), ['waiting', 'accepted', 'dispatched']);
  assert.equal(activeOrder('cancelled'), false);
  assert.equal(activeOrder('failed'), false);
});

test('the delivery countdown uses the published deadline and falls back for older responses', () => {
  const now = Date.parse('2026-11-27T12:30:45Z');
  assert.equal(remainingDeliveryMinutes(40, '2026-11-27T12:55:00Z', now), 25);
  assert.equal(remainingDeliveryMinutes(40, '2026-11-27T13:05:00Z', now), 35);
  assert.equal(remainingDeliveryMinutes(40, '2026-11-27T17:00:00+03:00', now), 90);
  assert.equal(remainingDeliveryMinutes(40, '2026-11-27T12:20:00Z', now), 0);
  assert.equal(remainingDeliveryMinutes(40, null, now), 40);
});
