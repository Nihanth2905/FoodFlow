import express from 'express';
import mongoose from 'mongoose';
import * as items from '../controllers/foodItems.js';
import { analytics } from '../controllers/analytics.js';
import { validateCompletion } from '../middleware/validateCompletion.js';
import { HttpError } from '../middleware/errors.js';
import { validateFoodItem } from '../middleware/validateFoodItem.js';

const router = express.Router();
router.use(express.json());
router.use((_req, _res, next) => {
  if (mongoose.connection.readyState !== 1) throw new HttpError(503, 'Database unavailable');
  next();
});
router.param('id', (_req, _res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) throw new HttpError(400, 'Invalid food item ID');
  next();
});

router.route('/')
  .get(items.list)
  .post(validateFoodItem, items.create);

router.get('/history', items.history);
router.get('/analytics', analytics);
router.patch('/:id/complete', validateCompletion, items.complete);

router.route('/:id')
  .get(items.read)
  .put(validateFoodItem, items.update)
  .patch(validateFoodItem, items.update)
  .delete(items.remove);

export default router;
