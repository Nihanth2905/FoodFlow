import { HttpError } from './errors.js';

export function validateCompletion(req, _res, next) {
  if (!req.is('application/json')) throw new HttpError(415, 'Expected application/json');
  const body = req.body;
  if (!body || Object.keys(body).length !== 1 || !Object.hasOwn(body, 'status') ||
      !['consumed', 'wasted'].includes(body.status)) {
    throw new HttpError(400, 'Expected only a consumed or wasted status');
  }
  next();
}
