import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '.env') });

import { connectDB, isUsingMemoryDb } from './config/db.js';
import { UPLOADS_DIR } from './middleware/upload.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { seedIfEmpty } from './utils/seed.js';

import authRoutes from './routes/authRoutes.js';
import ticketRoutes from './routes/ticketRoutes.js';
import userRoutes from './routes/userRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'ResolveX API',
    database: isUsingMemoryDb() ? 'mongodb-memory-server' : 'mongodb',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/users', userRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use('/api/*', notFoundHandler);
app.use(errorHandler);

export const startServer = async () => {
  await connectDB();
  const seeded = await seedIfEmpty();
  if (seeded) {
    console.log('[SEED] Initialized demo users and IT support tickets');
  }

  const port = Number(process.env.PORT) || 5000;
  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      console.log(`[SERVER] ResolveX API running on http://localhost:${port}`);
      resolve(server);
    });
  });
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer().catch((err) => {
    console.error('[SERVER] Fatal startup error:', err);
    process.exit(1);
  });
}

export default app;
