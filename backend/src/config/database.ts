import mongoose from 'mongoose';
import { env, isProduction } from './env.js';
import { logger } from '../core/logger.js';

/**
 * Connects to MongoDB. Returns true when connected.
 * In development a missing/unreachable database is tolerated so the realtime
 * features can be worked on without Mongo; persistence then falls back to memory.
 */
export async function connectDatabase(): Promise<boolean> {
  if (!env.MONGODB_URI) {
    logger.warn('MONGODB_URI not set: using in-memory storage (data is lost on restart).');
    return false;
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      dbName: env.MONGODB_DB,
      serverSelectionTimeoutMS: 5_000,
      maxPoolSize: 20,
    });
    logger.info({ db: env.MONGODB_DB }, 'MongoDB connected');
    return true;
  } catch (error) {
    if (isProduction) throw error;
    logger.warn({ err: (error as Error).message }, 'MongoDB unreachable: using in-memory storage.');
    return false;
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export const isDatabaseConnected = () => mongoose.connection.readyState === 1;
