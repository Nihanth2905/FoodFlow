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

const finish = (id, status) => request('PATCH', '/' + id + '/complete', 200, { status });

async function race(path, method, body) {
  const response = await fetch(url + path, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  return { status: response.status, data: response.status === 204 ? null : await response.json() };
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

test('legacy rows stay active, completed history persists and analytics count batches', async () => {
  const initial = await request('GET', '/analytics', 200);
  assert.deepEqual(initial, { completed: 0, consumed: 0, wasted: 0, wastePercentage: 0, categories: [] });
  const { insertedId } = await FoodItem.collection.insertOne({ ...item, expiryDate: new Date(item.expiryDate) });
  const [legacy] = await request('GET', '', 200);
  assert.equal(legacy.status, 'active');
  assert.equal(legacy._id, String(insertedId));
  assert.equal((await FoodItem.collection.findOne({ _id: insertedId })).status, undefined);
  await request('PATCH', '/' + insertedId, 200, { quantity: 100 });
  const completed = await finish(insertedId, 'consumed');
  assert.ok(Date.parse(completed.completedAt));
  assert.equal(completed.quantity, 100);
  const second = await request('POST', '', 201, item);
  await finish(second._id, 'wasted');
  const third = await request('POST', '', 201, { ...item, category: 'Custom', unit: 'jar' });
  await finish(third._id, 'consumed');
  const active = await request('POST', '', 201, item);
  assert.deepEqual(await request('GET', '', 200), [active]);
  const history = await request('GET', '/history', 200);
  assert.equal(history.length, 3);
  assert.ok(history.some(row => row._id === legacy._id && row.completedAt === completed.completedAt));
  assert.deepEqual(await request('GET', '/analytics', 200), {
    completed: 3, consumed: 2, wasted: 1, wastePercentage: 33.33,
    categories: [
      { category: 'Grains', completed: 2, consumed: 1, wasted: 1, wastePercentage: 50 },
      { category: 'Custom', completed: 1, consumed: 1, wasted: 0, wastePercentage: 0 },
    ],
  });
});

test('reject forged lifecycle fields, missing batches and invalid completion requests', async () => {
  const batch = await request('POST', '', 201, item);
  const path = '/' + batch._id;
  for (const fields of [{ status: 'wasted' }, { completedAt: null }]) {
    await request('POST', '', 400, { ...item, ...fields });
    await request('PATCH', path, 400, fields);
    await request('PUT', path, 400, { ...item, ...fields });
  }
  for (const body of [{}, { status: 'active' }, { status: ['wasted'] }, { status: 'consumed', completedAt: null }]) {
    await request('PATCH', path + '/complete', 400, body);
  }
  await request('PATCH', '/bad/complete', 400, { status: 'consumed' });
  await request('PATCH', '/' + new mongoose.Types.ObjectId() + '/complete', 404, { status: 'wasted' });
  assert.deepEqual(await request('GET', path, 200), batch);
});

test('one completion wins and all later concurrent mutations fail', async () => {
  const batch = await request('POST', '', 201, item);
  const path = '/' + batch._id;
  const attempts = await Promise.all(['consumed', 'wasted', 'consumed'].map(status =>
    race(path + '/complete', 'PATCH', { status })));
  assert.deepEqual(attempts.map(r => r.status).sort(), [200, 409, 409]);
  const winner = attempts.find(r => r.status === 200).data;
  await Promise.all([
    request('DELETE', path, 409),
    request('PATCH', path, 409, { quantity: 5 }),
    request('PUT', path, 409, item),
    request('PATCH', path + '/complete', 409, { status: 'wasted' }),
  ]);
  assert.deepEqual(await request('GET', path, 200), winner);
});

test('simultaneous CRUD and completion preserve the winning MongoDB write', async () => {
  for (const method of ['PUT', 'PATCH', 'DELETE']) {
    const batch = await request('POST', '', 201, item);
    const path = '/' + batch._id;
    const [completion, mutation] = await Promise.all([
      race(path + '/complete', 'PATCH', { status: 'consumed' }),
      race(path, method, method === 'DELETE' ? undefined : { ...item, quantity: 7 }),
    ]);
    if (mutation.status === 204) {
      assert.equal(method, 'DELETE');
      assert.equal(completion.status, 404);
      await request('GET', path, 404);
    } else {
      assert.equal(completion.status, 200);
      assert.ok(mutation.status === 409 || (method !== 'DELETE' && mutation.status === 200));
      assert.equal(completion.data.quantity, mutation.status === 200 ? 7 : item.quantity);
      assert.deepEqual(await request('GET', path, 200), completion.data);
    }
  }
});
