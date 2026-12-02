import assert from 'node:assert/strict';
import test from 'node:test';
import { snapshotOrderLines } from '../src/app/orderDetails.ts';

test('saved item labels, modifier quantities and notes are used without consulting the current catalog', () => {
  const details = snapshotOrderLines([
    {
      sku: 'CC-2030', name: 'مقبلات وسط', qty: 2, note: 'بدون ملح',
      modifiers: [
        { optionId: 'salad', name: 'سلطة لهانة', quantity: 3 },
        { optionId: 'hummus', name: 'حمص', quantity: 1 },
      ],
    },
    { name: 'مشروب', qty: 1, note: '', item_note: 'Old note', modifiers: [] },
  ], () => assert.fail('Stored names must be used even when the menu changes'));
  assert.deepEqual(details, [
    {
      title: '2× مقبلات وسط', name: 'مقبلات وسط', quantity: 2, amount: undefined, note: 'بدون ملح',
      modifiers: [{ name: 'سلطة لهانة', quantity: 3 }, { name: 'حمص', quantity: 1 }],
    },
    { title: 'مشروب', name: 'مشروب', quantity: 1, amount: undefined, modifiers: [], note: '' },
  ]);
});

test('historical item fields and repeated selections retain the exact saved counts', () => {
  const details = snapshotOrderLines([{
    sku: 'CC-2030', name_snapshot: 'Archived platter', quantity: '2', item_note: 'Serve separately',
    modifiers_snapshot: [
      { option_id: 'retired', name: 'Retired selection' },
      { option_id: 'retired', name: 'Retired selection', qty: 2 },
      'Without onions',
      { optionId: 'known', quantity: 2 },
      { optionId: 'unknown' },
      { name: 'Invalid option', quantity: 0 },
    ],
  }], () => ({ name: 'Current menu name', modifierName: id => id === 'known' ? 'Known option' : '' }));
  assert.deepEqual(details, [{
    title: '2× Archived platter', name: 'Archived platter', quantity: 2, amount: undefined, note: 'Serve separately',
    modifiers: [
      { name: 'Retired selection', quantity: 3 },
      { name: 'Without onions', quantity: 1 },
      { name: 'Known option', quantity: 2 },
    ],
  }]);
});
