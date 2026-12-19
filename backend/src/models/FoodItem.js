import mongoose from 'mongoose';

const text = { type: String, required: true, trim: true };
const schema = new mongoose.Schema({
  name: text,
  category: text,
  quantity: { type: Number, required: true, min: 0, validate: Number.isFinite },
  unit: text,
  expiryDate: { type: Date, required: true },
  status: { type: String, enum: ['active', 'consumed', 'wasted'], default: 'active', required: true },
  completedAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false });

export default mongoose.model('FoodItem', schema);
