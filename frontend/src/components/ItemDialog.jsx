import { useEffect, useRef, useState } from 'react';
import { itemFields } from '../utils/inventory.js';
import Icon from './Icon.jsx';
import { categoryOptions, unitOptions } from '../utils/inventory.js';

export default function ItemDialog({ mode, item, categories, save, close }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const deleting = mode === 'delete';
  const completing = mode === 'consumed' || mode === 'wasted';
  const confirming = deleting || completing;
  const title = { add: 'Add item', edit: 'Edit item', delete: 'Delete item',
    consumed: 'Mark consumed', wasted: 'Mark wasted' }[mode];

  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    if (!confirming) dialog.querySelector('input').focus();
    return () => {
      dialog.close();
      if (trigger?.isConnected) trigger.focus();
      else document.getElementById('inventory')?.focus();
    };
  }, [confirming]);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    try {
      const fields = confirming ? null : itemFields(Object.fromEntries(new FormData(event.currentTarget)));
      setBusy(true);
      await save(fields);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return <dialog ref={ref} aria-labelledby="dialogTitle" onCancel={event => {
    event.preventDefault();
    if (!busy) close();
  }}>
    <form onSubmit={submit}>
      <div className="dialogTop"><h2 id="dialogTitle">{title}{confirming && '?'}</h2>
        <button disabled={busy} type="button" onClick={close} aria-label="Close"><Icon name="close" /></button>
      </div>
      {completing ? <p>Move the entire batch of <b>{item.name}</b> ({item.quantity} {item.unit}) to
        history as <b>{mode}</b>? This cannot be undone.</p> :
        deleting ? <p>This permanently removes <b>{item.name}</b> without recording it in history or waste statistics.</p> :
        <fieldset disabled={busy}>
          <label>Food name<input name="name" required defaultValue={item?.name} /></label>
          <label>Category<input name="category" placeholder="Choose or type a category" list="categories" required defaultValue={item?.category} /></label>
          <datalist id="categories">{[...new Set([...categoryOptions, ...categories])].map(value => <option key={value} value={value} />)}</datalist>
          <div className="pair">
            <label>Quantity<input name="quantity" type="number" required min="0" step="any" defaultValue={item?.quantity} /></label>
            <label>Unit<input name="unit" list="units" placeholder="Choose or type" required defaultValue={item?.unit} /></label>
            <datalist id="units">{unitOptions.map(value => <option key={value} value={value} />)}</datalist>
          </div>
          <label>Expiry date<input name="expiryDate" type="date" required defaultValue={item?.expiryDate.slice(0, 10)} /></label>
        </fieldset>}
      {error && <p role="alert">{error}</p>}
      <div className="buttons">
        <button type="button" className="outline" disabled={busy} onClick={close}>Cancel</button>
        <button disabled={busy} className={deleting || mode === 'wasted' ? 'danger' : 'primary'}>
          {busy ? 'Please wait…' : mode === 'edit' ? 'Save changes' : title}
        </button>
      </div>
    </form>
  </dialog>;
}
