import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import api from './routes/api.js';
import auth from './routes/auth.js';
import provider from './routes/providers.js';
import admin from './routes/admin.js';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' }));
app.use(express.json());
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 50 }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', api);
app.use('/api/auth', auth);
app.use('/api/provider', provider);
app.use('/api/admin', admin);
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

try {
  await mongoose.connect(process.env.MONGO_URI);
  const port = process.env.PORT || 5000;
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log(`Cities: http://localhost:${port}/api/cities`);
    });
} catch (err) {
  console.error('MongoDB connection failed:', err.message);
  process.exit(1);
}