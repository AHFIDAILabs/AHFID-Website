import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from './env';

let memoryServer: { stop: () => Promise<boolean> } | null = null;

/**
 * Connects to MongoDB. With MONGODB_URI set (Atlas or local) it uses that.
 * Otherwise, outside production, it starts an embedded MongoDB that persists to
 * backend/.data so local development works with zero setup.
 */
export async function connectDatabase(): Promise<string> {
  let uri = env.mongoUri;

  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.resolve(process.cwd(), '.data', 'mongo');
    fs.mkdirSync(dbPath, { recursive: true });
    const server = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger' } });
    memoryServer = server;
    uri = server.getUri('ahfid');
    console.log('[db] Using embedded dev MongoDB (persisted in backend/.data)');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { dbName: process.env.MONGODB_DB_NAME || 'ahfid' });
  console.log('[db] Connected');
  return uri;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}
