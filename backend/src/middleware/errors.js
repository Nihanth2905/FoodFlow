import mongoose from 'mongoose';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function handleError(error, _req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON' });
  if (error.status === 413) return res.status(413).json({ error: 'Request too large' });
  if (error.status === 415) return res.status(415).json({ error: 'Unsupported encoding' });
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: 'Invalid food item' });
  }
  if (error instanceof mongoose.mongo.MongoNetworkError ||
      error instanceof mongoose.mongo.MongoServerSelectionError) {
    return res.status(503).json({ error: 'Database unavailable' });
  }
  return res.status(500).json({ error: 'Internal server error' });
}
