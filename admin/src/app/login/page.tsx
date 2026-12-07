'use client';

import { useEffect, useState } from 'react';
import { BookOpen, ImageIcon, Inbox, type LucideIcon } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button, ErrorNote } from '@/components/ui/ui';
import { inputCls } from '@/components/form/fields';

const POINTS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: BookOpen, title: 'Edit every page', text: 'Projects, publications, people and more, from one place.' },
  { icon: ImageIcon, title: 'Manage photographs', text: 'Upload once and use them across the site.' },
  { icon: Inbox, title: 'Read enquiries', text: 'Messages from the website forms arrive here.' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [logo, setLogo] = useState('');

  useEffect(() => {
    api.get<{ logoWhite?: { url?: string } }>('/settings').then((r) => setLogo(r.data.logoWhite?.url || '')).catch(() => undefined);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign in failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[1fr_1.1fr]">
      <section className="relative hidden flex-col justify-between bg-ink p-12 text-white lg:flex" aria-label="About this site">
        <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-red" />
        <div>
          {logo
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={logo} alt="AHFID" className="h-14 w-auto" />
            : <p className="text-2xl font-extrabold">AHFID</p>}
          <p className="mt-4 text-[13px] font-semibold uppercase tracking-[0.16em] text-white/70">Value :: Impact :: Possibilities</p>
        </div>
        <div>
          <h2 className="max-w-md text-4xl font-extrabold leading-tight">Run the AHFID website, without touching code.</h2>
          <ul className="mt-8 space-y-5">
            {POINTS.map((p) => (
              <li key={p.title} className="flex items-start gap-4">
                <span aria-hidden className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-white/10 text-white"><p.icon className="h-5 w-5" /></span>
                <span><span className="block font-bold">{p.title}</span><span className="block text-white/75">{p.text}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/60">Africa Hub for Innovation &amp; Development</p>
      </section>

      <section className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <p className="text-2xl font-extrabold text-red lg:hidden">AHFID</p>
          <h1 className="mt-1 text-2xl font-extrabold lg:mt-0">Welcome back</h1>
          <p className="mt-1 text-gray-mid">Sign in to the website admin.</p>
          <form onSubmit={submit} className="card mt-6 space-y-4 p-6" noValidate>
            {error && <ErrorNote message={error} />}
            <div>
              <label htmlFor="email" className="mb-1 block text-[13px] font-semibold">Email</label>
              <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} border-line`} />
            </div>
            <div>
              <label htmlFor="password" className="mb-1 block text-[13px] font-semibold">Password</label>
              <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} border-line`} />
            </div>
            <Button type="submit" variant="primary" className="w-full" disabled={busy || !email || !password}>{busy ? 'Signing in…' : 'Sign in'}</Button>
          </form>
          <p className="mt-4 text-xs text-gray-mid">Ask an administrator if you need an account or have forgotten your password.</p>
        </div>
      </section>
    </main>
  );
}
