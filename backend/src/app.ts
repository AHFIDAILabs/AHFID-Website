import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { createHash } from 'node:crypto';
import os from 'node:os';
import mongoose from 'mongoose';
import { corsOptions } from './Configs/cors';
import { UPLOAD_DIR } from './Configs/storage';
import { errorHandler, notFound } from './Middlewares/errorHandler';
import { Capability } from './Models';
import { apiRoutes } from './Routes';

// Identifies this running process in /health, so a deploy that leaves two instances answering can be told apart.
const startedAt = Date.now();
const instanceId = createHash('sha1').update(`${os.hostname()}-${process.pid}-${startedAt}`).digest('hex').slice(0, 8);

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // Render sits behind a proxy; needed for rate limiting by real client IP
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors(corsOptions));
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());
  app.use(
    '/uploads',
    express.static(UPLOAD_DIR, {
      maxAge: '7d',
      // Uploaded files are untrusted: never let them run script or be sniffed as another type.
      setHeaders: (res) => {
        res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );

  // Healthy only once the database is connected, so Render never routes traffic to an API that cannot read content yet.
  // Also reports which instance answered and how many capabilities it can read, to diagnose a deploy that serves no content.
  app.get('/health', async (_req, res) => {
    const db = mongoose.connection.readyState === 1;
    let capabilities: number | null = null;
    if (db) capabilities = await Capability.estimatedDocumentCount().catch(() => null);
    res.status(db ? 200 : 503).json({ ok: db, instance: instanceId, uptimeSeconds: Math.round((Date.now() - startedAt) / 1000), capabilities });
  });
  app.use('/api/v1', apiRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
