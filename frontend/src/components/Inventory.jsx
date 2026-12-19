import { displayDate, labels } from '../utils/inventory.js';
import Icon from './Icon.jsx';

export default function Inventory({ categories, filters, filter, rows, total, reset, open, add }) {
  return <>
    <div className="filters">
      <label className="search"><Icon name="search" />
        <input aria-label="Search by name" type="search" placeholder="Search by name…" value={filters.query}
          onChange={event => filter({ query: event.target.value })} />
      </label>
      <select aria-label="Filter by category" value={filters.category} onChange={event => filter({ category: event.target.value })}>
        <option value="">All categories</option>
        {categories.map(category => <option key={category}>{category}</option>)}
      </select>
      <select aria-label="Filter by expiry status" value={filters.status} onChange={event => filter({ status: event.target.value })}>
        {Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{key === 'all' ? 'All statuses' : label}</option>)}
      </select>
    </div>
    {!rows.length ? <div className="empty">
      {total ? <span className="tile"><Icon name="search" size={32} /></span> :
        <svg aria-hidden="true" width="150" height="108" viewBox="0 0 150 108">
          <ellipse cx="75" cy="96" rx="65" ry="6" fill="#e1efe7" />
          <circle cx="75" cy="54" r="50" fill="#edf8ed" />
          <g stroke="#1a6046" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
            <path fill="#88ce87" d="M68 66Q36 57 29 22q36 1 39 44Z" />
            <path fill="#389961" d="M65 57Q48 18 69 9q16 20-4 48Z" />
            <path fill="#f8af57" d="M77 70Q91 16 111 31t-34 39Z" />
            <path d="m105 29 3-13m2 14 11-10m-7 14 11-2M44 37l19 25m27-22 6 4" />
            <circle cx="49" cy="59" r="18" fill="#ff8765" />
            <path d="m41 43 9 2 5-7m-5 7-1-10" />
            <path fill="#d4ebac" d="M25 57h100l-10 37H35Z" />
            <rect x="21" y="54" width="108" height="10" rx="4" fill="#87cd96" />
            <path d="M50 73v12m16-12v12m18-12v12m16-12v12" />
          </g>
        </svg>}
      <h3>{total ? 'No matching items' : 'Your inventory is empty'}</h3>
      <p>{total ? 'Try a different name or clear the filters.' : 'Add your first food item to start tracking expiry dates.'}</p>
      <button className="outline" onClick={total ? reset : add}>{total ? 'Clear filters' : 'Add first item'}</button>
    </div> :
    <table aria-label="Food items, earliest expiry first">
      <thead><tr>{['Name', 'Category', 'Quantity', 'Expiry date', 'Status', 'Actions'].map(label => <th key={label}>{label}</th>)}</tr></thead>
      <tbody>{rows.map(item => <tr key={item._id}>
        <th scope="row">{item.name}</th>
        <td data-label="Category">{item.category}</td>
        <td data-label="Quantity">{item.quantity} {item.unit}</td>
        <td data-label="Expiry date"><time dateTime={item.expiryDate.slice(0, 10)}>{displayDate(item.expiryDate)}</time></td>
        <td data-label="Status"><span className={'badge ' + item.state}>{labels[item.state]}</span></td>
        <td className="actions">
          <button className="consume" aria-label={'Mark consumed: ' + item.name} title="Mark consumed" onClick={() => open('consumed', item)}><Icon name="good" /><span>Consumed</span></button>
          <button className="waste" aria-label={'Mark wasted: ' + item.name} title="Mark wasted" onClick={() => open('wasted', item)}><Icon name="expired" /><span>Wasted</span></button>
          <button aria-label={'Edit ' + item.name} title="Edit" onClick={() => open('edit', item)}><Icon name="edit" /></button>
          <button aria-label={'Delete ' + item.name} title="Delete" onClick={() => open('delete', item)}><Icon name="delete" /></button>
        </td>
      </tr>)}</tbody>
    </table>}
    <footer role="status">{rows.length} of {total} items</footer>
  </>;
}
