import assert from 'node:assert/strict';
import test from 'node:test';
import { activeOrder, orderProgress, orderStatus } from '../src/app/orderStatus.ts';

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
