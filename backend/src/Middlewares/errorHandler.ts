import type { NextFunction, Request, Response } from 'express';
import { HttpError, toErrorResponse } from '../Configs/error';

export function notFound(_req: Request, _res: Response, next: NextFunction) {
  next(new HttpError(404, 'Route not found'));
}

// Express recognises error middleware by its four-argument signature.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const { status, body } = toErrorResponse(err);
  res.status(status).json(body);
}
