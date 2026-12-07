import nodemailer from 'nodemailer';
import { env } from '../Configs/env';

const transport = env.smtp.host
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    })
  : null;

/** Sends mail when SMTP is configured; otherwise logs so local dev never blocks. */
export async function sendMail(opts: { to: string; subject: string; text: string; replyTo?: string }) {
  if (!transport) {
    console.log(`[mail:dev] to=${opts.to} subject="${opts.subject}"\n${opts.text}\n`);
    return;
  }
  try {
    await transport.sendMail({ from: env.smtp.from, ...opts });
  } catch (err) {
    // Never fail a form submission because email delivery failed; the record is saved.
    console.error('[mail] delivery failed', err);
  }
}
