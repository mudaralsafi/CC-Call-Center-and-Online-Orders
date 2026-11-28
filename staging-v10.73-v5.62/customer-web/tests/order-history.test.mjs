import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeOrderHistory } from '../src/app/orderHistory.ts';

test('order history keeps older pages and merges head and tracked updates without duplicates', () => {
  const row = (id, day, status = 'waiting', updatedDay = day) => ({
    no: id, status, stateUpdatedAt: `2026-11-${updatedDay}T12:00:00Z`,
    historyPosition: { at: `2026-11-${day}T12:00:00Z`, id, source: 1 },
  });
  const older = row('older', 20);
  const existing = [row('head', 23, 'accepted', 24), older, row('oldest', 19, 'delivered')];
  const head = [row('new', 25), row('head', 23, 'waiting')];
  const updates = [row('older', 20, 'delivered', 25), row('unloaded', 24)];
  const kept = mergeOrderHistory(existing, head, updates, false);
  assert.deepEqual(kept.map(order => [order.no, order.status]), [
    ['new', 'waiting'], ['head', 'accepted'], ['older', 'delivered'], ['oldest', 'delivered'],
  ]);
  assert.deepEqual(
    mergeOrderHistory(kept, [row('older', 20), row('archived', 18, 'delivered')], [], true).map(order => order.no),
    ['new', 'head', 'older', 'oldest', 'archived'],
  );
});
