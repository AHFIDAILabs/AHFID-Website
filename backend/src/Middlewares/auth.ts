import type { NextFunction, Request, Response } from 'express';
import { COOKIE_NAME } from '../Configs/auth';
import { HttpError } from '../Configs/error';
import { resolveSession } from '../Services/authService';
import type { Role } from '../Types';

function readToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  const cookie = (req as Request & { cookies?: Record<string, string> }).cookies?.[COOKIE_NAME];
  return cookie || null;
}

/** Attaches req.user when a valid token is present; never rejects. */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = readToken(req);
    if (token) {
      const user = await resolveSession(token);
      if (user) req.user = user;
    }
    next();
  } catch (err) {
    next(err);
  }
}

/** Requires a valid session for an active account. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = readToken(req);
    const user = token ? await resolveSession(token) : null;
    if (!user) return next(new HttpError(401, 'Authentication required'));
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new HttpError(401, 'Authentication required'));
    if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Insufficient permissions'));
    next();
  };
