import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import app from '../../backend/src/app.js';
import config from '../vite.config.js';
import { foodApi } from '../src/services/foodItems.js';
import { itemFields } from '../src/utils/inventory.js';

const mongoose = createRequire(new URL('../../backend/package.json', import.meta.url))('mongoose');
const host = '127.0.0.1';
const db = 'foodflow_ui_test_' + randomUUID().replaceAll('-', '');

test('frontend service through Vite, Express and isolated local MongoDB', async t => {
  await mongoose.connect('mongodb://' + host + ':27017/' + db, { serverSelectionTimeoutMS: 5000 });
  t.after(async () => {
    try {
      if (mongoose.connection.host === host && mongoose.connection.name === db) {
        await mongoose.connection.dropDatabase();
      }
    } finally {
      await mongoose.disconnect();
    }
  });
  const backend = app.listen(0, host);
  await once(backend, 'listening');
  t.after(() => backend.close());
  assert.equal(config.server.proxy['/api'], 'http://127.0.0.1:5000');
  const vite = await createServer({
    ...config, configFile: false, envDir: false, logLevel: 'silent',
    server: { host, port: 0, hmr: false, proxy: { '/api': 'http://' + host + ':' + backend.address().port } },
  });
  t.after(() => vite.close());
  await vite.listen();
  const api = foodApi('http://' + host + ':' + vite.httpServer.address().port);
  const fields = itemFields({ name: 'Rice', category: 'Grains', quantity: '1.5', unit: 'kg', expiryDate: '2028-02-29' });
  assert.deepEqual(await api.list(), []);
  await assert.rejects(api.create({ ...fields, quantity: -1 }), /Check the item/);
  const created = await api.create(fields);
  assert.equal(created.expiryDate, '2028-02-29T00:00:00.000Z');
  assert.deepEqual(await api.list(), [created]);
  const edited = await api.edit(created._id, { ...fields, quantity: 0 });
  assert.equal(edited.quantity, 0);
  assert.deepEqual(await api.list(), [edited]);
  await api.remove(created._id);
  assert.deepEqual(await api.list(), []);
  await assert.rejects(api.remove(created._id), /no longer available/);
  assert.equal((await api.analytics()).wastePercentage, 0);
  const first = await api.create({ ...fields, category: 'Pantry', unit: 'sacks' });
  const second = await api.create(fields);
  const done = await api.complete(first._id, 'consumed');
  assert.equal(done.status, 'consumed');
  assert.equal(done.unit, 'sacks');
  await api.complete(second._id, 'wasted');
  assert.deepEqual(await api.list(), []);
  assert.equal((await api.history()).length, 2);
  assert.equal((await api.analytics()).wastePercentage, 50);
  await assert.rejects(api.complete(first._id, 'wasted'), /already complete/);
  await assert.rejects(api.remove(first._id), /already complete/);
  await assert.rejects(api.edit(first._id, fields), /already complete/);
});
