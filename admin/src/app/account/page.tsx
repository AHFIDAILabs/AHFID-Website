'use client';

import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { FieldShell, inputCls } from '@/components/form/fields';
import { Button, PageHeader, cx, useToast } from '@/components/ui/ui';

export default function AccountPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!current) errs.current = 'Enter your current password';
    if (next.length < 10) errs.next = 'Use at least 10 characters';
    if (next && next === current) errs.next = 'Choose a password different from the current one';
    if (confirmPw !== next) errs.confirm = 'The passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await api.post('/auth/change-password', { currentPassword: current, newPassword: next });
      toast('success', 'Password changed');
      setCurrent(''); setNext(''); setConfirmPw('');
    } catch (err) {
      if (err instanceof ApiError && err.issues.length) setErrors(Object.fromEntries(err.issues.map((i) => [i.path === 'newPassword' ? 'next' : i.path === 'currentPassword' ? 'current' : i.path, i.message])));
      else setErrors({ current: (err as Error).message });
      toast('error', (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="My account" />
      <section className="mb-5 card p-5">
        <dl className="grid gap-3 sm:grid-cols-3">
          <div><dt className="text-xs font-semibold text-gray-mid">Name</dt><dd>{user?.name}</dd></div>
          <div><dt className="text-xs font-semibold text-gray-mid">Email</dt><dd className="break-all">{user?.email}</dd></div>
          <div><dt className="text-xs font-semibold text-gray-mid">Role</dt><dd className="capitalize">{user?.role}</dd></div>
        </dl>
      </section>
      <form onSubmit={submit} noValidate className="space-y-4 card p-5">
        <h2 className="text-base font-bold">Change password</h2>
        <FieldShell id="pw-cur" label="Current password" required error={errors.current}><input id="pw-cur" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={cx(inputCls, errors.current ? 'border-error' : 'border-line')} /></FieldShell>
        <FieldShell id="pw-new" label="New password" required error={errors.next} hint="At least 10 characters."><input id="pw-new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={cx(inputCls, errors.next ? 'border-error' : 'border-line')} /></FieldShell>
        <FieldShell id="pw-conf" label="Confirm new password" required error={errors.confirm}><input id="pw-conf" type="password" autoComplete="new-password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} className={cx(inputCls, errors.confirm ? 'border-error' : 'border-line')} /></FieldShell>
        <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</Button>
      </form>
    </div>
  );
}
