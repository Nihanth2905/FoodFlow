import { HttpError } from './errors.js';

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T00:00:00\.000Z)?$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value.slice(0, 10);
}

const nonblank = value => typeof value === 'string' && value.trim().length > 0;
const rules = {
  name: nonblank,
  category: nonblank,
  unit: nonblank,
  quantity: value => Number.isFinite(value) && value >= 0,
  expiryDate: isDate,
};

export function validateFoodItem(req, _res, next) {
  if (!req.is('application/json')) throw new HttpError(415, 'Expected application/json');
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.keys(body).length) {
    throw new HttpError(400, 'Expected a nonempty food item object');
  }
  if (Object.keys(body).some(key => !Object.hasOwn(rules, key))) {
    throw new HttpError(400, 'Unknown food item field');
  }
  for (const [key, valid] of Object.entries(rules)) {
    if (req.method === 'PATCH' && !Object.hasOwn(body, key)) continue;
    if (!valid(body[key])) throw new HttpError(400, 'Missing or invalid ' + key);
  }
  next();
}
