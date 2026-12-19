import dotenv from 'dotenv';
import mongoose from 'mongoose';
import app from './app.js';

dotenv.config({ quiet: true });
const port = process.env.PORT || 5000;
const localUri = 'mongodb://127.0.0.1:27017/foodflow';
const uri = process.argv.includes('--local') ? localUri : process.env.MONGODB_URI?.trim() ?? localUri;

if (uri) {
  try {
    await mongoose.connect(uri);
  } catch {
    console.error('MongoDB connection failed. Check MONGODB_URI and database availability.');
    process.exit(1);
  }
}

app.listen(port, () => console.log(`FoodFlow API listening on port ${port}`));
