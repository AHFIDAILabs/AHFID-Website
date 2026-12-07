import type { CookieOptions } from 'express';
import { env } from './env';

export const COOKIE_NAME = 'ahfid_token';

export const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

export const BCRYPT_COST = 12;
export const MIN_PASSWORD_LENGTH = 10;
