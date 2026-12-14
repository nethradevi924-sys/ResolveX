import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedIfEmpty } from './seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const run = async () => {
  await connectDB();
  const seeded = await seedIfEmpty();
  console.log(seeded ? '[SEED] Demo users and tickets created.' : '[SEED] Database already contains users.');
  await disconnectDB();
};

run().catch((err) => {
  console.error('[SEED] Failed:', err);
  process.exit(1);
});
