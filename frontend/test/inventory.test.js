import test from 'node:test';
import assert from 'node:assert/strict';
import { daysLeft, displayDate, inventory, itemFields, localDay } from '../src/utils/inventory.js';

test('local calendar, leap day, DST and year boundaries', () => {
  assert.equal(localDay(new Date(2028, 1, 29, 0, 1)), '2028-02-29');
  assert.equal(displayDate('2028-02-29T00:00:00.000Z'), '29 Feb 2028');
  assert.equal(daysLeft('2027-03-15', '2027-03-08'), 7);
  assert.equal(daysLeft('2028-03-01', '2028-02-28'), 2);
  assert.equal(daysLeft('2027-01-01', '2026-12-31'), 1);
});

test('day 0 through 7 inclusive, non-expired overlap and combined filters', () => {
  const items = [9, 10, 17, 18].map(day => ({
    name: 'Item ' + day, expiryDate: '2027-01-' + String(day).padStart(2, '0') + 'T00:00:00.000Z',
    category: day === 10 ? 'Fruit' : 'Other',
  }));
  const view = filters => inventory(items, '2027-01-10', filters);
  assert.deepEqual(view().counts, { all: 4, good: 3, soon: 2, expired: 1 });
  assert.deepEqual(view().rows.map(row => row.state), ['expired', 'soon', 'soon', 'good']);
  assert.equal(view({ status: 'good' }).rows.length, 3);
  assert.equal(view({ status: 'soon', category: 'Fruit', query: ' ITEM 1 ' }).rows.length, 1);
  assert.equal(view({ status: 'expired', category: 'Fruit' }).rows.length, 0);
  assert.equal(inventory([], '2027-01-10').counts.all, 0);
});

test('form sends only editable fields and rejects invalid values', () => {
  const valid = { name: ' Lime ', category: 'Fruit', quantity: '0', unit: 'kg', expiryDate: '2027-02-28' };
  assert.deepEqual(itemFields({ ...valid, _id: 'ignored' }), { ...valid, name: 'Lime', quantity: 0 });
  for (const fields of [{ name: ' ' }, { unit: '' }, { category: '' }, { quantity: '-1' },
    { quantity: '' }, { quantity: 'Infinity' }, { expiryDate: '2027-02-29' }]) {
    assert.throws(() => itemFields({ ...valid, ...fields }));
  }
});
