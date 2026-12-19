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
  assert.match(markup, /Mark consumed/);
  assert.match(markup, /Mark wasted/);
  for (const mode of ['consumed', 'wasted']) {
    const confirm = renderToStaticMarkup(createElement(Dialog, { mode, item }));
    assert.match(confirm, /entire batch/);
    assert.match(confirm, /cannot be undone/);
    assert.match(confirm, /Cancel/);
  }
  const form = renderToStaticMarkup(createElement(Dialog, { mode: 'edit', item, categories: ['Fruit'] }));
  assert.match(form, /Vegetables/);
  assert.match(form, /bottles/);
  const { default: History } = await vite.ssrLoadModule('/src/components/History.jsx');
  const { default: Overview } = await vite.ssrLoadModule('/src/components/Overview.jsx');
  const { default: Analytics } = await vite.ssrLoadModule('/src/components/WasteAnalytics.jsx');
  const record = { ...item, status: 'wasted', completedAt: '2028-02-28T12:00:00Z' };
  const history = renderToStaticMarkup(createElement(History, { records: [record] }));
  assert.match(history, /2 kg/);
  assert.doesNotMatch(history, /<button/);
  const stats = { consumed: 1, wasted: 1, completed: 2, wastePercentage: 50 };
  const overview = renderToStaticMarkup(createElement(Overview, { stats, items: [item], today: '2028-02-29' }));
  assert.match(overview, /Expires today/);
  assert.match(overview, /do not guarantee food safety/);
  const chart = renderToStaticMarkup(createElement(Analytics, { stats: { ...stats, categories: [{ ...stats, category: 'Fruit' }] } }));
  assert.match(chart, /width:50%/);
  assert.match(chart, /Fruit/);
});
