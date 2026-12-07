import rateLimit from 'express-rate-limit';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

const limiter = (limit: number, message: string) =>
  rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { message } },
  });

export const loginLimiter = limiter(20, 'Too many login attempts. Try again later.');
export const enquiryLimiter = limiter(10, 'Too many submissions. Please try again later.');
export const newsletterLimiter = limiter(10, 'Too many submissions. Please try again later.');
