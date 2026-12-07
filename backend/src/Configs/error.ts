import mongoose from 'mongoose';
import { ZodError } from 'zod';

/** An error that is safe to show to API consumers. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export interface ErrorResponse {
  status: number;
  body: { error: { message: string; details?: unknown } };
}

/**
 * Maps any thrown value to a consistent, safe response. Unexpected errors are logged
 * server-side and reduced to a generic message so no internals reach the client.
 */
export function toErrorResponse(err: unknown): ErrorResponse {
  if (err instanceof HttpError) {
    return { status: err.status, body: { error: { message: err.message, details: err.details } } };
  }
  if (err instanceof ZodError) {
    return {
      status: 400,
      body: {
        error: {
          message: 'Validation failed',
          details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
        },
      },
    };
  }
  if (err instanceof mongoose.Error.ValidationError) {
    return {
      status: 400,
      body: {
        error: {
          message: 'Validation failed',
          details: Object.values(err.errors).map((e) => ({ path: e.path, message: e.message })),
        },
      },
    };
  }
  if (err instanceof mongoose.Error.CastError) {
    return { status: 400, body: { error: { message: `Invalid value for ${err.path}` } } };
  }
  const mongoErr = err as { code?: number; keyValue?: Record<string, unknown> };
  if (mongoErr?.code === 11000) {
    const field = Object.keys(mongoErr.keyValue || {})[0] || 'field';
    return { status: 409, body: { error: { message: `A record with this ${field} already exists` } } };
  }
  console.error('[error]', err);
  return { status: 500, body: { error: { message: 'Internal server error' } } };
}
