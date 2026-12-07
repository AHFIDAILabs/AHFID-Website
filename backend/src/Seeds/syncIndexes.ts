/**
 * Makes the database indexes match the model definitions exactly: creates missing ones and DROPS indexes
 * that are no longer declared (e.g. unused text indexes). Safe to run repeatedly.
 *   npm run indexes
 * Review the printed "dropped" lines before running this against production.
 */
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../Configs/db';
import '../Models';

async function main() {
  await connectDatabase();
  for (const name of mongoose.modelNames().sort()) {
    const model = mongoose.model(name);
    const dropped = await model.syncIndexes();
    const indexes = await model.listIndexes();
    console.log(`${name.padEnd(12)} indexes=${indexes.length}${dropped.length ? `  dropped=[${dropped.join(', ')}]` : ''}`);
  }
  await disconnectDatabase();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
