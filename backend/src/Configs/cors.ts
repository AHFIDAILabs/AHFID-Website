import type { CorsOptions } from 'cors';
import { env } from './env';
import { HttpError } from './error';

export const corsOptions: CorsOptions = {
  origin(origin, cb) {
    // Allow same-origin tools (no Origin header) and the configured front ends only.
    if (!origin || env.clientOrigins.includes(origin)) return cb(null, true);
    cb(new HttpError(403, 'Origin not allowed'));
  },
  credentials: true,
};
