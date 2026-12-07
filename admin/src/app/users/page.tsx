'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDateTime, type Doc } from '@/lib/types';
import { FieldShell, inputCls } from '@/components/form/fields';
import { Button, EmptyState, ErrorNote, Modal, PageHeader, Skeleton, Tag, cx, useConfirm, useToast } from '@/components/ui/ui';

interface FormState { name: string; email: string; role: 'admin' | 'editor'; active: boolean; password: string }
const BLANK: FormState = { name: '', email: '', role: 'editor', active: true, password: '' };

export default function UsersPage() {
  const { user, isAdmin, ready } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Doc | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(BLANK);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<Doc[]>('/users');
      setRows(r.data);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { if (isAdmin) load(); else setLoading(false); }, [isAdmin, load]);

  function open(d: Doc | 'new') {
    setEditing(d);
    setErrors({});
    setForm(d === 'new' ? BLANK : { name: d.name, email: d.email, role: d.role, active: d.active !== false, password: '' });
  }

  async function save() {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (editing === 'new') {
      if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email address';
      if (form.password.length < 10) errs.password = 'Use at least 10 characters';
    } else if (form.password && form.password.length < 10) errs.password = 'Use at least 10 characters';
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    try {
      if (editing === 'new') {
        await api.post('/users', { name: form.name.trim(), email: form.email.trim(), role: form.role, password: form.password });
        toast('success', 'User created');
      } else if (editing) {
        await api.put(`/users/${editing._id}`, { name: form.name.trim(), role: form.role, active: form.active, ...(form.password ? { password: form.password } : {}) });
        toast('success', 'User updated');
      }
      setEditing(null);
      load();
    } catch (e) {
      if (e instanceof ApiError && e.issues.length) setErrors(Object.fromEntries(e.issues.map((i) => [i.path, i.message])));
      toast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(d: Doc) {
    const ok = await confirm({ title: 'Delete this user?', body: <p>{d.name} ({d.email}) will lose access immediately. Content they created is kept.</p>, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    try {
      await api.del(`/users/${d._id}`);
      toast('success', 'User deleted');
      load();
    } catch (e) {
      toast('error', (e as Error).message);
    }
  }

  if (ready && !isAdmin) return <ErrorNote message="Only administrators can manage users." />;
  const isSelf = (d: Doc) => d._id === user?.id;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Users" description="Administrators can publish and delete. Editors can create and edit content and send it for review."
        actions={<Button variant="primary" onClick={() => open('new')}><Plus className="h-4 w-4" aria-hidden /> New user</Button>} />
      {error && <ErrorNote message={error} />}
      <div className="overflow-x-auto card">
        <table className="w-full min-w-[600px] text-left">
          <caption className="sr-only">Users</caption>
          <thead className="border-b border-line bg-surface text-[13px]">
            <tr><th scope="col" className="px-3 py-2">Name</th><th scope="col" className="px-3 py-2">Role</th><th scope="col" className="px-3 py-2">Status</th><th scope="col" className="px-3 py-2">Last sign-in</th><th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody>
            {loading && Array.from({ length: 3 }).map((_, i) => <tr key={i} className="border-b border-line"><td colSpan={5} className="px-3 py-3"><Skeleton className="h-5" /></td></tr>)}
            {!loading && rows.map((d) => (
              <tr key={d._id} className="border-b border-line last:border-0">
                <td className="px-3 py-2.5"><p className="font-semibold">{d.name}{isSelf(d) && <span className="ml-2 text-xs font-normal text-gray-mid">(you)</span>}</p><p className="text-xs text-gray-mid">{d.email}</p></td>
                <td className="px-3 py-2.5 capitalize">{d.role}</td>
                <td className="px-3 py-2.5"><Tag tone={d.active === false ? 'warn' : 'neutral'}>{d.active === false ? 'Deactivated' : 'Active'}</Tag></td>
                <td className="whitespace-nowrap px-3 py-2.5 text-gray-mid">{d.lastLoginAt ? formatDateTime(d.lastLoginAt) : 'Never'}</td>
                <td className="px-3 py-2.5 text-right"><span className="inline-flex gap-1"><Button size="sm" onClick={() => open(d)} aria-label={`Edit ${d.name}`}>Edit</Button>{!isSelf(d) && <Button size="sm" variant="danger" onClick={() => remove(d)} aria-label={`Delete ${d.name}`}>Delete</Button>}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && rows.length === 0 && !error && <div className="p-4"><EmptyState title="No users" /></div>}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'New user' : 'Edit user'}
        footer={<><Button onClick={() => setEditing(null)}>Cancel</Button><Button variant="primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button></>}>
        <div className="space-y-4">
          <FieldShell id="u-name" label="Name" required error={errors.name}><input id="u-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={cx(inputCls, errors.name ? 'border-error' : 'border-line')} /></FieldShell>
          <FieldShell id="u-email" label="Email" required={editing === 'new'} error={errors.email} hint={editing !== 'new' ? 'The email cannot be changed.' : undefined}>
            <input id="u-email" type="email" value={form.email} disabled={editing !== 'new'} onChange={(e) => setForm({ ...form, email: e.target.value })} className={cx(inputCls, errors.email ? 'border-error' : 'border-line')} />
          </FieldShell>
          <FieldShell id="u-role" label="Role">
            <select id="u-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as FormState['role'] })} className="rounded border border-line bg-white px-3 py-2 text-sm">
              <option value="editor">Editor</option><option value="admin">Administrator</option>
            </select>
          </FieldShell>
          {editing !== 'new' && (
            <label className="inline-flex cursor-pointer items-center gap-2"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-[#aa1f29]" /><span className="text-[13px] font-semibold">Account is active</span></label>
          )}
          <FieldShell id="u-pass" label={editing === 'new' ? 'Password' : 'Reset password'} required={editing === 'new'} error={errors.password} hint={editing === 'new' ? 'At least 10 characters. Share it securely and ask them to change it.' : 'Leave empty to keep the current password.'}>
            <input id="u-pass" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={cx(inputCls, errors.password ? 'border-error' : 'border-line')} />
          </FieldShell>
        </div>
      </Modal>
    </div>
  );
}
