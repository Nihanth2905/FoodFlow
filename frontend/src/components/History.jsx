import { useState } from 'react';
import { filterHistory } from '../utils/inventory.js';
import Icon from './Icon.jsx';

export default function History({ records }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const rows = filterHistory(records, query, status);
  return <section className="panel">
    <div className="panelTop"><h2>Completed batches</h2><span role="status">{rows.length} of {records.length}</span></div>
    <div className="filters">
      <label className="search"><Icon name="search" />
        <input type="search" aria-label="Search history by name or category" placeholder="Search name or category"
          value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <select aria-label="Completion status" value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">All outcomes</option><option value="consumed">Consumed</option><option value="wasted">Wasted</option>
      </select>
    </div>
    {!rows.length ? <p className="empty">{records.length ? 'No matching batches. Try another filter.' : 'Consumed and wasted batches will appear here.'}</p> :
      <table aria-label="Completed batches">
        <thead><tr><th>Name</th><th>Category</th><th>Quantity</th><th>Completed</th><th>Outcome</th></tr></thead>
        <tbody>{rows.map(item => <tr key={item._id}>
          <th scope="row">{item.name}</th>
          <td data-label="Category">{item.category}</td>
          <td data-label="Quantity">{item.quantity} {item.unit}</td>
          <td data-label="Completed"><time dateTime={item.completedAt}>{new Date(item.completedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</time></td>
          <td data-label="Outcome"><span className={'badge ' + (item.status === 'wasted' ? 'expired' : 'good')}>{item.status}</span></td>
        </tr>)}</tbody>
      </table>}
  </section>;
}
