import { displayDate, recommendations } from '../utils/inventory.js';
import { BatchTotals } from './WasteAnalytics.jsx';
import Icon from './Icon.jsx';

export default function Overview({ items, today, stats, navigate }) {
  const rows = recommendations(items, today);
  return <div className="overviewGrid">
    <section className="panel report">
      <h2><Icon name="soon" size={22} />Use first</h2>
      <p>Due today or in the next seven days. Dates alone do not guarantee food safety.</p>
      {!rows.length && <p className="empty">{items.length ? 'No active batches due in this window.' : 'Add your first batch to see recommendations.'}</p>}
      {rows.map(item => <div className="priority" key={item._id}>
        <div><b>{item.name}</b><small>{item.quantity} {item.unit} · {displayDate(item.expiryDate)}</small></div>
        <span className={'badge ' + (item.days === 0 ? 'expired' : item.days <= 2 ? 'soon' : 'all')}>
          {item.days === 0 ? 'Expires today' : item.days === 1 ? '1 day left' : item.days + ' days left'}
        </span>
      </div>)}
      <button className="outline" onClick={() => navigate('inventory', 'soon')}>View expiring batches</button>
    </section>
    <section className="panel report summary">
      <h2><Icon name="analytics" size={22} />Batch outcomes</h2>
      <p>All completed batches, counted equally.</p>
      <BatchTotals stats={stats} />
      <button className="outline" onClick={() => navigate('analytics')}>View waste analytics</button>
    </section>
  </div>;
}
