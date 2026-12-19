export const labels = { all: 'Total items', good: 'Not expired', soon: 'Expiring soon', expired: 'Expired' };

export const categoryOptions = ['Fruits', 'Vegetables', 'Dairy', 'Bakery', 'Grains', 'Beverages', 'Snacks', 'Other'];
export const unitOptions = ['kg', 'grams', 'litres', 'ml', 'pieces', 'packs', 'bottles'];

export function recommendations(items, today) {
  const active = items.filter(item => !item.status || item.status === 'active');
  return inventory(active, today, { status: 'soon' }).rows;
}

export function filterHistory(items, query, status) {
  const term = query.trim().toLowerCase();
  return items.filter(item => (!status || item.status === status) &&
    [item.name, item.category].some(field => field.toLowerCase().includes(term)));
}

export function localDay(now = new Date()) {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(n => String(n).padStart(2, '0')).join('-');
}

// Compare calendar labels as UTC midnights so DST never changes the day count.
export function daysLeft(value, today) {
  return (Date.parse(value.slice(0, 10)) - Date.parse(today)) / 86400000;
}

const formatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
export const displayDate = value => formatter.format(Date.parse(value.slice(0, 10)));

export function inventory(items, today, { query = '', category = '', status = 'all' } = {}) {
  const counts = { all: items.length, good: 0, soon: 0, expired: 0 };
  const term = query.trim().toLowerCase();
  const rows = [];
  for (const item of items) {
    const days = daysLeft(item.expiryDate, today);
    const state = days < 0 ? 'expired' : days <= 7 ? 'soon' : 'good';
    counts[state]++;
    if (state === 'soon') counts.good++;
    if (status !== 'all' && status !== state && !(status === 'good' && days >= 0)) continue;
    if (category && item.category !== category) continue;
    if (!item.name.toLowerCase().includes(term)) continue;
    rows.push({ ...item, state, days });
  }
  return { counts, rows: rows.sort((a, b) => a.days - b.days) };
}

export function itemFields(data) {
  const { name, category, quantity, unit, expiryDate } = data;
  if (![name, category, unit].every(s => s?.trim())) throw Error('Enter a name, category and unit.');
  if (quantity == null || !String(quantity).trim() || !Number.isFinite(Number(quantity)) || Number(quantity) < 0) {
    throw Error('Enter a quantity of zero or more.');
  }
  if (!/^\d{4}-\d\d-\d\d$/.test(expiryDate) || !Number.isFinite(Date.parse(expiryDate)) ||
      new Date(expiryDate).toISOString().slice(0, 10) !== expiryDate) {
    throw Error('Enter a valid expiry date.');
  }
  return { name: name.trim(), category: category.trim(), unit: unit.trim(), quantity: Number(quantity), expiryDate };
}
