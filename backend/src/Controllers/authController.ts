import { COOKIE_NAME, cookieOptions } from '../Configs/auth';
import { audit } from '../Services/audit';
import * as authService from '../Services/authService';
import { asyncHandler } from '../Utils/helpers';
import { changePasswordSchema, loginSchema } from '../Validators/authValidators';

export const login = asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  try {
    const { user, token } = await authService.login(email, password);
    audit('login.success', req, { actorEmail: user.email });
    res.cookie(COOKIE_NAME, token, cookieOptions).json({ data: { user, token } });
  } catch (err) {
    audit('login.failed', req, { outcome: 'denied', actorEmail: email.toLowerCase() });
    throw err;
  }
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: undefined }).json({ data: { ok: true } });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ data: { user: req.user } });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
  await authService.changePassword(req.user!.id, currentPassword, newPassword);
  audit('password.changed', req, { resource: 'User', id: req.user!.id });
  res.json({ data: { ok: true } });
});
