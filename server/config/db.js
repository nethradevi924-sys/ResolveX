import mongoose from 'mongoose';

let memoryServer = null;
let usingMemoryDb = false;

export const isUsingMemoryDb = () => usingMemoryDb;

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/resolvex';
  const useMemoryOnly = process.env.USE_MEMORY_DB === 'true';
  const allowFallback = process.env.ALLOW_MEMORY_FALLBACK === 'true';

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!useMemoryOnly) {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 2500,
      });
      usingMemoryDb = false;
      console.log(`[DB] Connected to MongoDB at ${conn.connection.host}/${conn.connection.name}`);
      return conn.connection;
    } catch (err) {
      if (!allowFallback) {
        console.error('[DB] Failed to connect to MongoDB:', err.message);
        throw err;
      }
      console.warn(`[DB] MongoDB unavailable (${err.message}). Starting in-memory MongoDB fallback...`);
    }
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  const memUri = memoryServer.getUri();
  const conn = await mongoose.connect(memUri);
  usingMemoryDb = true;
  console.log(`[DB] Connected to in-memory MongoDB instance`);
  return conn.connection;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};
