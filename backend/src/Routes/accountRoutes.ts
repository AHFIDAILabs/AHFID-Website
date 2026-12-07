import { Router } from 'express';
import * as auth from '../Controllers/authController';
import * as users from '../Controllers/userController';
import { requireAuth, requireRole } from '../Middlewares/auth';
import { loginLimiter } from '../Middlewares/rateLimiters';

export const authRoutes = Router();
authRoutes.post('/login', loginLimiter, auth.login);
authRoutes.post('/logout', auth.logout);
authRoutes.get('/me', requireAuth, auth.me);
authRoutes.post('/change-password', requireAuth, auth.changePassword);

/** User management is admin only. */
export const userRoutes = Router();
userRoutes.use(requireAuth, requireRole('admin'));
userRoutes.get('/', users.list);
userRoutes.post('/', users.create);
userRoutes.put('/:id', users.update);
userRoutes.delete('/:id', users.remove);
