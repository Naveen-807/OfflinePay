import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { smsRouter } from './controllers/sms.controller';

dotenv.config();

const app = express();
app.use(express.json());

// Routes
app.use('/sms', smsRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/kred')
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
