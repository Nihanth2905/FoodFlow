import FoodItem from '../models/FoodItem.js';
import { HttpError } from '../middleware/errors.js';

function requireItem(item) {
  if (!item) throw new HttpError(404, 'Food item not found');
  return item;
}

export async function create(req, res) {
  const item = await FoodItem.create(req.body);
  res.location(req.baseUrl + '/' + item.id).status(201).json(item);
}

export async function list(_req, res) {
  res.json(await FoodItem.find().sort({ _id: 1 }).lean());
}

export async function read(req, res) {
  res.json(requireItem(await FoodItem.findById(req.params.id)));
}

export async function update(req, res) {
  const item = await FoodItem.findByIdAndUpdate(req.params.id, { $set: req.body }, {
    returnDocument: 'after',
    runValidators: true,
  });
  res.json(requireItem(item));
}

export async function remove(req, res) {
  requireItem(await FoodItem.findByIdAndDelete(req.params.id));
  res.status(204).end();
}
