import test from 'node:test';
import assert from 'node:assert/strict';
import { recommendations, filterHistory, itemFields } from '../src/utils/inventory.js';

test('use-first includes only active days 0–7, earliest first across a leap day', () => {
  const batch = (date, status = 'active') => ({ name: 'Batch', status, expiryDate: date + 'T00:00:00.000Z' });
  const items = [
    batch('2028-03-07'), batch('2028-03-06'), batch('2028-02-27'),
    batch('2028-03-01'), batch('2028-02-29'), batch('2028-02-28'),
    batch('2028-03-02', 'consumed'), batch('2028-02-28', 'wasted'),
  ];
  delete items[3].status;
  assert.deepEqual(recommendations(items, '2028-02-28').map(row => row.days), [0, 1, 2, 7]);
  assert.deepEqual(recommendations(items, '2028-03-08'), []);
});

test('history combines name or category search with exact outcome', () => {
  const rows = [
    { name: 'Apple', category: 'Fruits', status: 'wasted' },
    { name: 'Apple juice', category: 'Beverages', status: 'consumed' },
  ];
  assert.deepEqual(filterHistory(rows, ' APPLE ', 'consumed'), [rows[1]]);
  assert.deepEqual(filterHistory(rows, 'fruit', ''), [rows[0]]);
  assert.deepEqual(filterHistory(rows, '', ''), rows);
  assert.deepEqual(filterHistory(rows, 'fruit', 'consumed'), []);
});

test('custom values survive form validation and lifecycle fields cannot be submitted', () => {
  const data = { name: 'Peas', category: 'Home grown', quantity: 2, unit: 'bags', expiryDate: '2028-04-10' };
  assert.deepEqual(itemFields({ ...data, status: 'wasted', completedAt: 'invalid' }), data);
});
