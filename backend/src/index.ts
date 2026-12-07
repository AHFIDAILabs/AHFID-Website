import { createApp } from './app';
import { connectDatabase } from './Configs/db';
import { env } from './Configs/env';
import { ensureBootstrapAdmin } from './Seeds/bootstrap';
import { runSeed } from './Seeds/seed';

async function main() {
  await connectDatabase();
  await ensureBootstrapAdmin();
  // Zero-setup dev: with the embedded database, fill empty collections from the supplied AHFID content.
  if (!env.mongoUri && !env.isProd) await runSeed();
  createApp().listen(env.port, () => console.log(`[api] listening on http://localhost:${env.port}`));
}

main().catch((err) => {
  console.error('Fatal startup error', err);
  process.exit(1);
});
