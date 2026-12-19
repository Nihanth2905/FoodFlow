import { useEffect, useState } from 'react';
import { foodApi } from './services/foodItems.js';
import { displayDate, inventory, labels, localDay } from './utils/inventory.js';
import Icon from './components/Icon.jsx';
import Inventory from './components/Inventory.jsx';
import ItemDialog from './components/ItemDialog.jsx';
import Navigation, { pages } from './components/Navigation.jsx';
import Overview from './components/Overview.jsx';
import History from './components/History.jsx';
import WasteAnalytics from './components/WasteAnalytics.jsx';

const api = foodApi();
const defaults = { query: '', category: '', status: 'all' };
const hints = { all: 'Across all categories', good: 'Includes expiring soon', soon: 'Today through day 7', expired: 'Before today' };

export default function App() {
  const [page, setPage] = useState('overview');
  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState(null);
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
      const [list, history, analytics] = await Promise.all([api.list(), api.history(), api.analytics()]);
      setItems(list);
      setRecords(history);
      setStats(analytics);
      setFilters(previous => list.some(entry => entry.category === previous.category)
        ? previous : { ...previous, category: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    let timer;
    const sync = () => {
      clearTimeout(timer);
      const now = new Date();
      setToday(localDay(now));
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(sync, midnight - now);
    };
    sync();
    window.addEventListener('focus', sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', sync);
    };
  }, []);

  async function save(fields) {
    const { mode, item } = dialog;
    if (mode === 'consumed' || mode === 'wasted') {
      await api.complete(item._id, mode);
      setDialog(null);
      await load();
      setNotice('Batch marked ' + mode + ' and saved in history.');
      return;
    }
    let next;
    if (mode === 'delete') {
      await api.remove(item._id);
      next = items.filter(entry => entry._id !== item._id);
    } else if (mode === 'edit') {
      const saved = await api.edit(item._id, fields);
      next = items.map(entry => entry._id === saved._id ? saved : entry);
    } else {
      next = [...items, await api.create(fields)];
      setPage('inventory');
    }
    setItems(next);
    if (mode === 'add' || !next.some(entry => entry.category === filters.category)) {
      setFilters(mode === 'add' ? defaults : { ...filters, category: '' });
    }
    setNotice({ add: 'Item added.', edit: 'Changes saved.', delete: 'Item deleted.' }[mode]);
    setDialog(null);
  }

  const add = () => setDialog({ mode: 'add' });
  function navigate(destination, status = 'all') {
    setNotice('');
    setPage(destination);
    setFilters({ ...defaults, status });
  }
  const activeView = page === 'overview' || page === 'inventory';
  const filter = change => setFilters(previous => ({ ...previous, ...change }));

  return <>
    <header><div className="wrap bar">
      <div className="brand"><span><Icon name="leaf" size={26} /></span>FoodFlow</div>
      <Navigation {...{ page, navigate }} />
      <div className="today"><Icon name="date" />{displayDate(today)}</div>
    </div></header>
    <main className="wrap">
      <div className="heading">
        <div><h1>{pages[page].title}</h1><p>{pages[page].hint}</p></div>
        <div className="toolbar">
          <button disabled={loading} aria-label="Refresh inventory" title="Refresh inventory" onClick={load}><Icon name="refresh" /></button>
          {activeView && <button className="primary" disabled={loading || !!error} onClick={add}><Icon name="plus" />Add item</button>}
        </div>
      </div>
      <div className="notice" role="status">{notice}</div>
      {activeView && <section className="metrics" aria-label="Inventory totals">
        {Object.entries(labels).map(([key, label]) =>
          <button key={key} className={'metric ' + key} aria-pressed={filters.status === key}
            disabled={loading || !!error} onClick={() => page === 'overview' ? navigate('inventory', key) : filter({ status: key })}>
            <span className="tile"><Icon name={key} size={23} /></span>
            {label}<strong>{loading || error ? '—' : counts[key]}</strong><small>{hints[key]}</small>
          </button>)}
      </section>}
      {loading ? <p className="empty" role="status">Loading inventory…</p> :
        error ? <div className="empty" role="alert">{error}<button className="outline" onClick={load}>Try again</button></div> :
        page === 'overview' ? <Overview {...{ items, today, stats, navigate }} /> :
        page === 'history' ? <History records={records} /> :
        page === 'analytics' ? <WasteAnalytics stats={stats} /> :
        <section className="panel" aria-labelledby="inventory">
          <div className="panelTop"><h2 id="inventory" tabIndex={-1}>Food inventory</h2></div>
          <Inventory {...{ categories, filters, filter, rows, add }} total={items.length}
            reset={() => setFilters(defaults)} open={(mode, item) => setDialog({ mode, item })} />
        </section>}
    </main>
    {dialog && <ItemDialog {...dialog} categories={categories} save={save} close={() => setDialog(null)} />}
  </>;
}
