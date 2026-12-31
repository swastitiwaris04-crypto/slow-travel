import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import fs from 'node:fs/promises';
import api from './routes/api.js';
import auth from './routes/auth.js';
import provider from './routes/providers.js';
import admin from './routes/admin.js';
import cmsPublic from './routes/cmsPublic.js';
import cmsAdmin, { UPLOADS_DIR } from './routes/cmsAdmin.js';
import { seedCmsIfEmpty } from './seedCms.js';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

const app = express();
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' }));

// Media upload endpoint uses its own higher JSON limit; standard routes stay tight
app.use((req, res, next) => {
  if (req.path === '/api/admin/cms/media/upload') return next();
  return express.json({ limit: '1mb' })(req, res, next);
});

app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 50 }));
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d', dotfiles: 'deny' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', api);
app.use('/api/auth', auth);
app.use('/api/provider', provider);
app.use('/api/admin', admin);
app.use('/api/cms', cmsPublic);
app.use('/api/admin/cms', cmsAdmin);

app.use((err, req, res, next) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Payload too large' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

try {
  await mongoose.connect(process.env.MONGO_URI);
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await seedCmsIfEmpty();
  const port = process.env.PORT || 5000;
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log(`Cities: http://localhost:${port}/api/cities`);
    console.log(`CMS API: http://localhost:${port}/api/cms/bootstrap`);
  });
} catch (err) {
  console.error('MongoDB connection failed:', err.message);
  process.exit(1);
}
