import FoodItem from '../models/FoodItem.js';
import { HttpError } from '../middleware/errors.js';

// Match legacy documents without rewriting them. Every mutation checks this
// predicate in the write itself, never just in a preceding read.
const active = { $or: [{ status: 'active' }, { status: { $exists: false } }] };

async function requireWrite(result, id) {
  if (result) return result;
  if (await FoodItem.exists({ _id: id })) throw new HttpError(409, 'Batch already completed');
  throw new HttpError(404, 'Food item not found');
}

function requireItem(item) {
  if (!item) throw new HttpError(404, 'Food item not found');
  return item;
}

export async function create(req, res) {
  const item = await FoodItem.create(req.body);
  res.location(req.baseUrl + '/' + item.id).status(201).json(item);
}

export async function list(_req, res) {
  res.json(await FoodItem.find(active).sort({ _id: 1 }));
}

export async function history(_req, res) {
  res.json(await FoodItem.find({ status: { $in: ['consumed', 'wasted'] } })
    .sort({ completedAt: -1, _id: -1 }).lean());
}

export async function complete(req, res) {
  const item = await FoodItem.findOneAndUpdate({ _id: req.params.id, ...active }, {
    $set: { status: req.body.status, completedAt: new Date() },
  }, { returnDocument: 'after', runValidators: true });
  res.json(await requireWrite(item, req.params.id));
}

export async function read(req, res) {
  res.json(requireItem(await FoodItem.findById(req.params.id)));
}

export async function update(req, res) {
  const item = await FoodItem.findOneAndUpdate({ _id: req.params.id, ...active }, { $set: req.body }, {
    returnDocument: 'after',
    runValidators: true,
  });
  res.json(await requireWrite(item, req.params.id));
}

export async function remove(req, res) {
  const item = await FoodItem.findOneAndDelete({ _id: req.params.id, ...active });
  await requireWrite(item, req.params.id);
  res.status(204).end();
}
