import { useEffect, useState } from 'react';
import { foodApi } from './services/foodItems.js';
import { displayDate, inventory, labels, localDay } from './utils/inventory.js';
import Icon from './components/Icon.jsx';
import Inventory from './components/Inventory.jsx';
import ItemDialog from './components/ItemDialog.jsx';

const api = foodApi();
const defaults = { query: '', category: '', status: 'all' };
const hints = { all: 'Across all categories', good: 'Includes expiring soon', soon: 'Today through day 7', expired: 'Before today' };

export default function App() {
  const [items, setItems] = useState([]);
  const [today, setToday] = useState(localDay);
  const [filters, setFilters] = useState(defaults);
  const [dialog, setDialog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const categories = [...new Set(items.map(item => item.category))].sort();
  const { rows, counts } = inventory(items, today, filters);

  async function load() {
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const list = await api.list();
      setItems(list);
      setFilters(defaults);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const sync = () => setToday(localDay());
    const timer = setInterval(sync, 30000);
    window.addEventListener('focus', sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', sync);
    };
  }, []);

  async function save(fields) {
    const { mode, item } = dialog;
    let next;
    if (mode === 'delete') {
      await api.remove(item._id);
      next = items.filter(entry => entry._id !== item._id);
    } else if (mode === 'edit') {
      const saved = await api.edit(item._id, fields);
      next = items.map(entry => entry._id === saved._id ? saved : entry);
    } else {
      next = [...items, await api.create(fields)];
    }
    setItems(next);
    if (mode === 'add' || !next.some(entry => entry.category === filters.category)) {
      setFilters(mode === 'add' ? defaults : { ...filters, category: '' });
    }
    setNotice({ add: 'Item added.', edit: 'Changes saved.', delete: 'Item deleted.' }[mode]);
    setDialog(null);
  }

  const add = () => setDialog({ mode: 'add' });
  const filter = change => setFilters(previous => ({ ...previous, ...change }));

  return <>
    <header><div className="wrap bar">
      <div className="brand"><span><Icon name="leaf" size={26} /></span>FoodFlow</div>
      <div className="today"><Icon name="date" />{displayDate(today)}</div>
    </div></header>
    <main className="wrap">
      <div className="heading">
        <div><h1>Inventory overview</h1><p>Track your food and see what needs using first.</p></div>
        <button className="primary" disabled={loading || !!error} onClick={add}><Icon name="plus" />Add item</button>
      </div>
      <section className="metrics" aria-label="Inventory totals">
        {Object.entries(labels).map(([key, label]) =>
          <button key={key} className={'metric ' + key} aria-pressed={filters.status === key}
            disabled={loading || !!error} onClick={() => filter({ status: key })}>
            <span className="tile"><Icon name={key} size={23} /></span>
            {label}<strong>{loading || error ? '—' : counts[key]}</strong><small>{hints[key]}</small>
          </button>)}
      </section>
      <section className="panel" aria-labelledby="inventory">
        <div className="panelTop"><h2 id="inventory" tabIndex={-1}>Food inventory</h2>
          <span role="status">{notice}</span>
          <button disabled={loading} aria-label="Refresh inventory" title="Refresh inventory" onClick={load}><Icon name="refresh" /></button>
        </div>
        {loading ? <p className="empty" role="status">Loading inventory…</p> :
          error ? <div className="empty" role="alert">{error}<button className="outline" onClick={load}>Try again</button></div> :
          <Inventory {...{ categories, filters, filter, rows, add }} total={items.length}
            reset={() => setFilters(defaults)} open={(mode, item) => setDialog({ mode, item })} />}
      </section>
    </main>
    {dialog && <ItemDialog {...dialog} categories={categories} save={save} close={() => setDialog(null)} />}
  </>;
}
