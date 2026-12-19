import { useEffect, useRef, useState } from 'react';
import { itemFields } from '../utils/inventory.js';
import Icon from './Icon.jsx';

export default function ItemDialog({ mode, item, categories, save, close }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const deleting = mode === 'delete';
  const title = { add: 'Add item', edit: 'Edit item', delete: 'Delete item' }[mode];

  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    if (!deleting) dialog.querySelector('input').focus();
    return () => {
      dialog.close();
      if (trigger?.isConnected) trigger.focus();
      else document.getElementById('inventory')?.focus();
    };
  }, [deleting]);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    try {
      const fields = deleting ? null : itemFields(Object.fromEntries(new FormData(event.currentTarget)));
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
      <div className="dialogTop"><h2 id="dialogTitle">{title}{deleting && '?'}</h2>
        <button disabled={busy} type="button" onClick={close} aria-label="Close"><Icon name="close" /></button>
      </div>
      {deleting ? <p>This permanently removes <b>{item.name}</b> from your inventory.</p> :
        <fieldset disabled={busy}>
          <label>Food name<input name="name" required defaultValue={item?.name} /></label>
          <label>Category<input name="category" list="categories" required defaultValue={item?.category} /></label>
          <datalist id="categories">{categories.map(value => <option key={value} value={value} />)}</datalist>
          <div className="pair">
            <label>Quantity<input name="quantity" type="number" required min="0" step="any" defaultValue={item?.quantity} /></label>
            <label>Unit<input name="unit" placeholder="e.g. kg" required defaultValue={item?.unit} /></label>
          </div>
          <label>Expiry date<input name="expiryDate" type="date" required defaultValue={item?.expiryDate.slice(0, 10)} /></label>
        </fieldset>}
      {error && <p role="alert">{error}</p>}
      <div className="buttons">
        <button type="button" className="outline" disabled={busy} onClick={close}>Cancel</button>
        <button disabled={busy} className={deleting ? 'danger' : 'primary'}>
          {busy ? 'Please wait…' : mode === 'edit' ? 'Save changes' : title}
        </button>
      </div>
    </form>
  </dialog>;
}
