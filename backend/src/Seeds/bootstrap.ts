import { hashPassword } from '../Services/authService';
import { env } from '../Configs/env';
import { User } from '../Models';

/**
 * Makes sure there is at least one admin so the dashboard is reachable on a fresh database.
 * In production, set SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD and change the password after first login.
 */
export async function ensureBootstrapAdmin() {
  if (await User.exists({ role: 'admin' })) return;
  if (env.isProd && !process.env.SEED_ADMIN_PASSWORD) {
    console.warn('[bootstrap] No admin exists and SEED_ADMIN_PASSWORD is not set — skipping admin creation');
    return;
  }
  await User.create({
    name: env.seedAdmin.name,
    email: env.seedAdmin.email,
    role: 'admin',
    passwordHash: await hashPassword(env.seedAdmin.password),
  });
  console.log(`[bootstrap] Created admin ${env.seedAdmin.email}${env.isProd ? '' : ` / ${env.seedAdmin.password}`}`);
}
