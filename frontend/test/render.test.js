import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

test('render empty, filtered, populated and confirmation views', async t => {
  const vite = await createServer({
    configFile: false, envDir: false, server: { middlewareMode: true, hmr: false },
  });
  t.after(() => vite.close());
  const { default: Inventory } = await vite.ssrLoadModule('/src/components/Inventory.jsx');
  const { default: Dialog } = await vite.ssrLoadModule('/src/components/ItemDialog.jsx');
  const item = { _id: '1', name: 'A & B', category: 'Fruit', unit: 'kg', quantity: 2,
    expiryDate: '2028-02-29T00:00:00.000Z', state: 'soon' };
  const render = (rows, total) => renderToStaticMarkup(createElement(Inventory, {
    rows, total, filters: { category: '', query: '', status: 'all' }, categories: [],
  }));
  assert.match(render([], 0), /Add first item/);
  assert.match(render([], 1), /Clear filters/);
  const markup = render([item], 1);
  assert.match(markup, /Edit A &amp; B/);
  assert.match(markup, /29 Feb 2028/);
  assert.match(markup, /Expiring soon/);
  const dialog = renderToStaticMarkup(createElement(Dialog, { mode: 'delete', item }));
  assert.match(dialog, /permanently removes/);
  assert.match(dialog, /Cancel/);
});
