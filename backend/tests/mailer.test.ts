import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

// Configure Graph before the mailer module reads the environment.
process.env.GRAPH_TENANT_ID = 'tenant-1';
process.env.GRAPH_CLIENT_ID = 'client-1';
process.env.GRAPH_CLIENT_SECRET = 'secret-value';
process.env.GRAPH_SENDER = 'no-reply@example.org';

type Call = { url: string; init: RequestInit };
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

function stub(handler: (c: Call) => Response) {
  const calls: Call[] = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const call = { url: String(url), init: init ?? {} };
    calls.push(call);
    return handler(call);
  }) as typeof fetch;
  return calls;
}
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const ok = (c: Call) => (c.url.includes('/oauth2/') ? json(200, { access_token: 'tok-1', expires_in: 3600 }) : new Response(null, { status: 202 }));

describe('mailer (Microsoft Graph)', () => {
  it('gets a token, then sends as the configured mailbox with the enquirer as reply-to', async () => {
    const { sendMail } = await import('../src/Services/mailer');
    const calls = stub(ok);
    await sendMail({ to: 'info@example.org', subject: 'Hello', text: 'Body', replyTo: 'visitor@example.org' });

    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, 'https://login.microsoftonline.com/tenant-1/oauth2/v2.0/token');
    const form = new URLSearchParams(String(calls[0].init.body));
    assert.equal(form.get('grant_type'), 'client_credentials');
    assert.equal(form.get('scope'), 'https://graph.microsoft.com/.default');

    assert.equal(calls[1].url, 'https://graph.microsoft.com/v1.0/users/no-reply%40example.org/sendMail');
    assert.equal((calls[1].init.headers as Record<string, string>).Authorization, 'Bearer tok-1');
    const sent = JSON.parse(String(calls[1].init.body));
    assert.equal(sent.message.subject, 'Hello');
    assert.deepEqual(sent.message.body, { contentType: 'Text', content: 'Body' });
    assert.equal(sent.message.toRecipients[0].emailAddress.address, 'info@example.org');
    assert.equal(sent.message.replyTo[0].emailAddress.address, 'visitor@example.org');
    assert.equal(sent.saveToSentItems, false);
  });

  it('reuses the cached token for later messages', async () => {
    const { sendMail } = await import('../src/Services/mailer');
    const calls = stub(ok);
    await sendMail({ to: 'a@example.org', subject: 'One', text: 'x' });
    assert.equal(calls.filter((c) => c.url.includes('/oauth2/')).length, 0);
    assert.equal(calls.length, 1);
  });

  it('never throws when Graph rejects the message, and never logs the client secret', async () => {
    const { sendMail } = await import('../src/Services/mailer');
    stub(() => json(403, { error: { code: 'ErrorAccessDenied' } }));
    const logged: string[] = [];
    const realError = console.error;
    console.error = (...a: unknown[]) => { logged.push(a.map(String).join(' ')); };
    try {
      await assert.doesNotReject(sendMail({ to: 'a@example.org', subject: 'Two', text: 'x' }));
    } finally { console.error = realError; }
    assert.ok(logged.some((l) => l.includes('403') && l.includes('ErrorAccessDenied')));
    assert.ok(!logged.join('\n').includes('secret-value'));
  });
});
