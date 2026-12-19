import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import app from '../src/app.js';
import FoodItem from '../src/models/FoodItem.js';

const database = 'foodflow_test_' + randomUUID().replaceAll('-', '');
const item = { name: ' Rice ', category: 'Grains', quantity: 1.5, unit: 'kg', expiryDate: '2028-02-29' };
let server, url;

before(async () => {
  await mongoose.connect('mongodb://127.0.0.1:27017/' + database, { serverSelectionTimeoutMS: 4000 });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port + '/api/food-items';
});

after(async () => {
  server?.close();
  try {
    if (mongoose.connection.host === '127.0.0.1' &&
        mongoose.connection.name === database && mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
    }
  } finally {
    await mongoose.disconnect();
  }
});

async function request(method, path, status, body) {
  const response = await fetch(url + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  assert.equal(response.status, status, method + ' ' + path);
  if (status === 204) return assert.equal(await response.text(), '');
  const data = await response.json();
  if (status >= 400) assert.deepEqual(Object.keys(data), ['error']);
  return data;
}

test('create, list, fetch, edit, replace and delete a persisted item', async () => {
  assert.deepEqual(await request('GET', '', 200), []);
  const created = await request('POST', '', 201, item);
  const path = '/' + created._id;
  assert.equal(created.name, 'Rice');
  assert.equal(created.expiryDate, '2028-02-29T00:00:00.000Z');
  assert.ok(created.createdAt && created.updatedAt);
  assert.deepEqual(await request('GET', '', 200), [created]);
  assert.deepEqual(await request('GET', path, 200), created);
  await request('PATCH', path, 400, { quantity: -1 });
  await request('PATCH', path, 400, { $inc: { quantity: 2 } });
  await request('PATCH', path, 400, {});
  await request('PUT', path, 400, { name: 'Incomplete' });
  assert.equal((await FoodItem.findById(created._id)).quantity, 1.5);
  const edited = await request('PATCH', path, 200, { quantity: 0 });
  assert.equal(edited.quantity, 0);
  assert.equal(edited.name, 'Rice');
  const replaced = await request('PUT', path, 200, { ...item, name: 'Oats', expiryDate: edited.expiryDate });
  assert.equal(replaced.createdAt, created.createdAt);
  assert.equal((await FoodItem.findById(created._id)).name, 'Oats');
  await request('DELETE', path, 204);
  assert.equal(await FoodItem.countDocuments(), 0);
  await request('GET', path, 404);
});

test('reject invalid fields, unexpected keys and malformed JSON without inserting', async () => {
  for (const field of Object.keys(item)) {
    await request('POST', '', 400, { ...item, [field]: undefined });
  }
  for (const invalid of [
    { name: ' ' }, { category: 42 }, { unit: null }, { quantity: '2' },
    { quantity: -1 }, { name: { $ne: null } }, { createdAt: '2020-01-01' },
    { expiryDate: '2027-02-29' }, { expiryDate: 'tomorrow' },
  ]) await request('POST', '', 400, { ...item, ...invalid });
  await request('POST', '', 400, []);
  await request('POST', '', 400, '{');
  assert.equal(await FoodItem.countDocuments(), 0);
});

test('distinguish malformed IDs from absent records for every item route', async () => {
  const missing = '/' + new mongoose.Types.ObjectId();
  for (const method of ['GET', 'PATCH', 'PUT', 'DELETE']) {
    const body = ['PATCH', 'PUT'].includes(method) ? item : undefined;
    await request(method, '/bad-id', 400, body);
    await request(method, missing, 404, body);
  }
});
