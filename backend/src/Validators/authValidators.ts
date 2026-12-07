import { z } from 'zod';
import { MIN_PASSWORD_LENGTH } from '../Configs/auth';

const passwordSchema = z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`).max(128);

export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

export const changePasswordSchema = z.object({ currentPassword: z.string(), newPassword: passwordSchema });

export const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: passwordSchema,
  role: z.enum(['admin', 'editor']).default('editor'),
});

export const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.enum(['admin', 'editor']).optional(),
  active: z.boolean().optional(),
  password: passwordSchema.optional(),
});
