'use client';

import { useId, useState } from 'react';
import { AlertCircle, CheckCircle2, WifiOff } from 'lucide-react';
import { ApiError, apiPost, OFFLINE_MESSAGE } from '@/lib/api';
import { useOnline } from '@/lib/useOnline';
import { cx } from '@/lib/utils';

type Fields = 'name' | 'email' | 'organisation' | 'phone' | 'subject' | 'message';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(field: Fields, value: string): string {
  const v = value.trim();
  if (field === 'name' && !v) return 'Enter your name.';
  if (field === 'email') {
    if (!v) return 'Enter your email address.';
    if (!EMAIL.test(v)) return 'Enter a valid email address, like name@organisation.org.';
  }
  if (field === 'message') {
    if (!v) return 'Write a message.';
    if (v.length < 10) return 'Write at least 10 characters so we can understand your request.';
  }
  return '';
}

function Field({ id, label, error, optional, children }: { id: string; label: string; error?: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="t-label mb-1.5 block">
        {label}{optional && <span className="ml-1 font-normal text-muted">(optional)</span>}
      </label>
      {children}
      {error && <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-[14px] text-danger"><AlertCircle size={16} className="mt-0.5 flex-none" aria-hidden="true" />{error}</p>}
    </div>
  );
}

const inputCls = (err?: string) =>
  cx('h-12 w-full rounded-lg border bg-white px-4 text-[16px] placeholder:text-faint', err ? 'border-danger' : 'border-[#b9b5b1]');

function OfflineNotice({ dark }: { dark?: boolean }) {
  return (
    <p role="status" className={cx('flex items-start gap-2 rounded-lg border-l-4 border-warning p-3 text-[14px]', dark ? 'bg-white text-ink' : 'bg-surface')}>
      <WifiOff size={16} className="mt-0.5 flex-none" aria-hidden="true" />
      <span>You appear to be offline. You can fill in the form, but sending needs a connection.</span>
    </p>
  );
}

export function EnquiryForm({ type = 'general', reference, showSubject = false, messageLabel = 'How can we help?', submitLabel = 'Send message', successTitle = 'Message sent' }: {
  type?: 'general' | 'partner' | 'collaborate' | 'careers' | 'consultancy' | 'training';
  reference?: string;
  showSubject?: boolean;
  messageLabel?: string;
  submitLabel?: string;
  successTitle?: string;
}) {
  const uid = useId();
  const online = useOnline();
  const [values, setValues] = useState<Record<Fields, string>>({ name: '', email: '', organisation: '', phone: '', subject: '', message: '' });
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [honeypot, setHoneypot] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [serverError, setServerError] = useState('');

  const set = (f: Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((v) => ({ ...v, [f]: e.target.value }));
    if (errors[f]) setErrors((x) => ({ ...x, [f]: validate(f, e.target.value) }));
  };
  const blur = (f: Fields) => () => setErrors((x) => ({ ...x, [f]: validate(f, values[f]) }));
  const id = (f: string) => `${uid}-${f}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Partial<Record<Fields, string>> = {};
    (['name', 'email', 'message'] as Fields[]).forEach((f) => { const m = validate(f, values[f]); if (m) next[f] = m; });
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(id(Object.keys(next)[0]))?.focus();
      return;
    }
    setState('sending');
    setServerError('');
    try {
      await apiPost('/enquiries', {
        type, reference,
        name: values.name.trim(), email: values.email.trim(), message: values.message.trim(),
        organisation: values.organisation.trim() || undefined,
        phone: values.phone.trim() || undefined,
        subject: values.subject.trim() || undefined,
        website: honeypot,
      });
      setState('sent');
    } catch (err) {
      const ae = err as ApiError;
      if (ae.fields) {
        const mapped: Partial<Record<Fields, string>> = {};
        for (const [k, m] of Object.entries(ae.fields)) if (k in values) mapped[k as Fields] = m;
        if (Object.keys(mapped).length) setErrors(mapped);
      }
      setServerError(ae.status === 429 ? 'You have sent several messages in a short time. Please wait a few minutes and try again.' : ae.message);
      setState('error');
    }
  }

  if (state === 'sent') {
    return (
      <div role="status" className="rounded-lg border-l-4 border-success bg-surface p-6">
        <p className="t-sub mb-1 flex items-center gap-2"><CheckCircle2 size={22} className="text-success" aria-hidden="true" />{successTitle}</p>
        <p className="text-muted">Thank you. We have received your message and will reply to {values.email.trim()}.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field id={id('name')} label="Full name" error={errors.name}>
          <input id={id('name')} name="name" autoComplete="name" value={values.name} onChange={set('name')} onBlur={blur('name')} required aria-required="true" aria-invalid={!!errors.name} aria-describedby={errors.name ? `${id('name')}-error` : undefined} className={inputCls(errors.name)} />
        </Field>
        <Field id={id('email')} label="Email address" error={errors.email}>
          <input id={id('email')} name="email" type="email" autoComplete="email" value={values.email} onChange={set('email')} onBlur={blur('email')} required aria-required="true" aria-invalid={!!errors.email} aria-describedby={errors.email ? `${id('email')}-error` : undefined} className={inputCls(errors.email)} />
        </Field>
        <Field id={id('organisation')} label="Organisation" optional>
          <input id={id('organisation')} name="organisation" autoComplete="organization" value={values.organisation} onChange={set('organisation')} className={inputCls()} />
        </Field>
        <Field id={id('phone')} label="Phone" optional>
          <input id={id('phone')} name="phone" type="tel" autoComplete="tel" value={values.phone} onChange={set('phone')} className={inputCls()} />
        </Field>
      </div>
      {showSubject && (
        <Field id={id('subject')} label="Subject" optional>
          <input id={id('subject')} name="subject" value={values.subject} onChange={set('subject')} className={inputCls()} />
        </Field>
      )}
      <Field id={id('message')} label={messageLabel} error={errors.message}>
        <textarea id={id('message')} name="message" rows={6} value={values.message} onChange={set('message')} onBlur={blur('message')} required aria-required="true" aria-invalid={!!errors.message} aria-describedby={errors.message ? `${id('message')}-error` : undefined} className={cx('w-full rounded-lg border bg-white px-4 py-3 text-[16px]', errors.message ? 'border-danger' : 'border-[#b9b5b1]')} />
      </Field>

      {/* Honeypot: hidden from people and assistive tech; bots fill it in */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor={id('website')}>Website</label>
        <input id={id('website')} name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      {!online && <OfflineNotice />}
      {state === 'error' && (
        <p role="alert" className="flex items-start gap-2 rounded-lg border-l-4 border-danger bg-surface p-4 text-[15px]"><AlertCircle size={18} className="mt-0.5 flex-none text-danger" aria-hidden="true" />{serverError}</p>
      )}
      <button type="submit" className="btn btn-primary" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : submitLabel}</button>
    </form>
  );
}

export function NewsletterForm() {
  const uid = useId();
  const online = useOnline();
  const [email, setEmail] = useState('');
  const [hp, setHp] = useState('');
  const [error, setError] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!navigator.onLine) { setError(OFFLINE_MESSAGE); return; }
    const m = validate('email', email);
    if (m) { setError(m); return; }
    setError('');
    setState('sending');
    try {
      await apiPost('/newsletter/subscribe', { email: email.trim(), website: hp });
      setState('sent');
    } catch (err) {
      setError((err as Error).message);
      setState('idle');
    }
  }

  if (state === 'sent') return <p role="status" className="flex items-center gap-2 text-white"><CheckCircle2 size={18} aria-hidden="true" />You are subscribed. Thank you.</p>;

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={`${uid}-email`} className="sr-only">Email address</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={`${uid}-email`} type="email" autoComplete="email" placeholder="Email address" value={email}
          onChange={(e) => setEmail(e.target.value)} onBlur={() => setError(email ? validate('email', email) : '')}
          aria-invalid={!!error} aria-describedby={error ? `${uid}-err` : undefined}
          className="h-12 min-w-0 flex-1 rounded-lg border border-white/40 bg-white px-4 text-[16px] text-ink placeholder:text-faint"
        />
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><input tabIndex={-1} autoComplete="off" name="website" value={hp} onChange={(e) => setHp(e.target.value)} /></div>
        <button type="submit" className="btn btn-primary" disabled={state === 'sending'}>{state === 'sending' ? 'Subscribing…' : 'Subscribe'}</button>
      </div>
      {!online && !error && <div className="mt-2"><OfflineNotice dark /></div>}
      {error && <p id={`${uid}-err`} role="alert" className="mt-2 text-[14px] text-white"><span className="rounded bg-danger px-2 py-0.5">{error}</span></p>}
    </form>
  );
}
