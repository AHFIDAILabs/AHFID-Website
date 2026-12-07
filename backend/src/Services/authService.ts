import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { BCRYPT_COST } from '../Configs/auth';
import { env } from '../Configs/env';
import { HttpError } from '../Configs/error';
import { User } from '../Models';
import type { AuthUser, Role } from '../Types';

// Compared against when the email is unknown, so response time does not reveal which accounts exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_COST);

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_COST);

export function signToken(user: AuthUser): string {
  return jwt.sign(user, env.jwtSecret, { expiresIn: env.jwtExpiresIn } as jwt.SignOptions);
}

/**
 * Verifies the token, then re-reads the account so that deactivating a user or changing their role
 * takes effect immediately rather than when the token expires (fail-safe default).
 */
export async function resolveSession(token: string): Promise<AuthUser | null> {
  let claims: { id?: string };
  try {
    claims = jwt.verify(token, env.jwtSecret) as { id?: string };
  } catch {
    return null;
  }
  if (!claims.id || !mongoose.isValidObjectId(claims.id)) return null;
  const account = await User.findById(claims.id).select('name email role active').lean();
  if (!account || !account.active) return null;
  return { id: String(account._id), email: account.email, name: account.name, role: account.role as Role };
}

export async function login(email: string, password: string): Promise<{ user: AuthUser; token: string }> {
  const account = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  // Always run one bcrypt comparison; give one generic message for unknown, disabled and wrong password.
  const matches = await bcrypt.compare(password, account?.passwordHash ?? DUMMY_HASH);
  if (!account || !account.active || !matches) throw new HttpError(401, 'Invalid email or password');
  account.lastLoginAt = new Date();
  await account.save();
  const user: AuthUser = { id: account.id, email: account.email, name: account.name, role: account.role as Role };
  return { user, token: signToken(user) };
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const account = await User.findById(userId).select('+passwordHash');
  if (!account || !(await bcrypt.compare(currentPassword, account.passwordHash))) {
    throw new HttpError(400, 'Current password is incorrect');
  }
  account.passwordHash = await hashPassword(newPassword);
  await account.save();
}

export const listUsers = () => User.find().sort('name').lean();

export async function createUser(input: { name: string; email: string; password: string; role: Role }) {
  const user = await User.create({
    name: input.name,
    email: input.email,
    role: input.role,
    passwordHash: await hashPassword(input.password),
  });
  return { id: user.id, name: user.name, email: user.email, role: user.role, active: user.active };
}

export async function updateUser(
  actorId: string,
  id: string,
  input: { name?: string; role?: Role; active?: boolean; password?: string },
) {
  if (id === actorId && (input.active === false || (input.role && input.role !== 'admin'))) {
    throw new HttpError(400, 'You cannot deactivate or demote your own account');
  }
  const { password, ...rest } = input;
  const update: Record<string, unknown> = { ...rest };
  if (password) update.passwordHash = await hashPassword(password);
  const user = await User.findByIdAndUpdate(id, update, { new: true });
  if (!user) throw new HttpError(404, 'Not found');
  return { user, changed: Object.keys(update) };
}

export async function deleteUser(actorId: string, id: string) {
  if (id === actorId) throw new HttpError(400, 'You cannot delete your own account');
  const user = await User.findByIdAndDelete(id);
  if (!user) throw new HttpError(404, 'Not found');
  return { id, deleted: true };
}
