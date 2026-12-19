import express from 'express';
import foodItems from './routes/foodItems.js';
import { handleError, HttpError } from './middleware/errors.js';

const app = express();

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.use('/api/food-items', foodItems);
app.use((_req, _res, next) => next(new HttpError(404, 'Route not found')));
app.use(handleError);

export default app;
