import assert from 'node:assert/strict';
import test from 'node:test';
import { activeOrder, deliveryEstimate, orderProgress, orderStatus } from '../src/app/orderStatus.ts';
import { parsePath, pathFor, returnOrderNumber } from '../src/app/router.ts';

test('order links identify one order and retain only a valid order number through sign-in', () => {
  for (const orderNo of ['12345', 'CC-987', '782a53c2-919f-421d-9579-5a40bbdc747e']) {
    assert.deepEqual(parsePath(pathFor('confirm', orderNo)), { screen: 'confirm', orderNo });
    assert.equal(returnOrderNumber(pathFor('signin', orderNo).split('?')[1]), orderNo);
    assert.equal(returnOrderNumber(pathFor('phone-code', orderNo).split('?')[1]), orderNo);
  }
  assert.deepEqual(parsePath('/orders'), { screen: 'orders' });
  assert.deepEqual(parsePath('/order-confirmed'), { screen: 'confirm' });
  assert.deepEqual(parsePath('/orders/invalid/extra'), { screen: 'orders' });
  assert.equal(returnOrderNumber('?order=%2F%2Fexample.test'), null);
});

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

test('the countdown uses the published deadline, becomes overdue at zero, and resumes with a new deadline', () => {
  const now = Date.parse('2026-11-27T12:30:45Z');
  assert.deepEqual(deliveryEstimate(40, '2026-11-27T12:55:00Z', now), { minutes: 25, overdue: false });
  assert.deepEqual(deliveryEstimate(40, '2026-11-27T12:30:45Z', now), { minutes: null, overdue: true });
  assert.deepEqual(deliveryEstimate(40, '2026-11-27T12:20:00Z', now), { minutes: null, overdue: true });
  assert.deepEqual(deliveryEstimate(40, '2026-11-27T13:05:00Z', now), { minutes: 35, overdue: false });
  assert.deepEqual(deliveryEstimate(40, '2026-11-27T17:00:00+03:00', now), { minutes: 90, overdue: false });
  assert.deepEqual(deliveryEstimate(40, null, now), { minutes: 40, overdue: false });
});
