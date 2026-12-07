import type { Request } from 'express';

/**
 * Security-relevant events are written as one structured JSON line (actor, action, resource, outcome, time)
 * so they can be searched in the host's log stream. Passwords, tokens and request bodies are never logged.
 * Limitation: retention is whatever the log host provides; this is not a tamper-resistant store.
 */
export function audit(
  event: string,
  req: Request | undefined,
  detail: { resource?: string; id?: string; outcome?: 'success' | 'denied' | 'failure'; actorEmail?: string; note?: string } = {},
) {
  if (process.env.NODE_ENV === 'test') return;
  console.log(
    JSON.stringify({
      type: 'audit',
      time: new Date().toISOString(),
      event,
      actor: req?.user?.id ?? null,
      actorEmail: req?.user?.email ?? detail.actorEmail ?? null,
      role: req?.user?.role ?? null,
      ip: req?.ip ?? null,
      outcome: detail.outcome ?? 'success',
      resource: detail.resource ?? null,
      id: detail.id ?? null,
      note: detail.note ?? null,
    }),
  );
}
