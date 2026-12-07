import nodemailer from 'nodemailer';
import { env } from '../Configs/env';

type Mail = { to: string; subject: string; text: string; replyTo?: string };

const graphOn = !!(env.graph.tenantId && env.graph.clientId && env.graph.clientSecret && env.graph.sender);

const smtp =
  !graphOn && env.smtp.host
    ? nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.port === 465,
        auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
      })
    : null;

// ---- Microsoft Graph (app-only) ----
let token: { value: string; expiresAt: number } | null = null;

/** Client-credentials access token, cached until a minute before it expires. */
async function graphToken(): Promise<string> {
  if (token && Date.now() < token.expiresAt) return token.value;
  const res = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(env.graph.tenantId)}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.graph.clientId,
      client_secret: env.graph.clientSecret,
      scope: 'https://graph.microsoft.com/.default',
      grant_type: 'client_credentials',
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string; error_description?: string };
  if (!res.ok || !body.access_token) {
    // Log the error code only: the description can echo identifiers, and the secret must never be logged.
    throw new Error(`Graph token request failed (${res.status} ${body.error ?? 'unknown'})`);
  }
  token = { value: body.access_token, expiresAt: Date.now() + Math.max(60, (body.expires_in ?? 3600) - 60) * 1000 };
  return token.value;
}

async function sendViaGraph(mail: Mail) {
  const send = async () =>
    fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(env.graph.sender)}/sendMail`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await graphToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: {
          subject: mail.subject,
          body: { contentType: 'Text', content: mail.text },
          toRecipients: [{ emailAddress: { address: mail.to } }],
          ...(mail.replyTo ? { replyTo: [{ emailAddress: { address: mail.replyTo } }] } : {}),
        },
        saveToSentItems: false,
      }),
      signal: AbortSignal.timeout(15_000),
    });
  let res = await send();
  if (res.status === 401) {
    token = null; // the cached token was revoked or expired early: get a new one once
    res = await send();
  }
  if (res.status !== 202) {
    const detail = (await res.json().catch(() => ({}))) as { error?: { code?: string } };
    throw new Error(`Graph sendMail failed (${res.status} ${detail.error?.code ?? 'unknown'})`);
  }
}

/**
 * Sends mail through Microsoft Graph when it is configured, else SMTP, else logs so local dev never blocks.
 * A delivery failure is logged and swallowed: a form submission must never fail because email did.
 */
export async function sendMail(mail: Mail) {
  if (!graphOn && !smtp) {
    console.log(`[mail:dev] to=${mail.to} subject="${mail.subject}"\n${mail.text}\n`);
    return;
  }
  try {
    if (graphOn) await sendViaGraph(mail);
    else await smtp!.sendMail({ from: env.smtp.from, ...mail });
  } catch (err) {
    console.error('[mail] delivery failed', err instanceof Error ? err.message : err);
  }
}
