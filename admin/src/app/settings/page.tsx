'use client';

import { useEffect, useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { deepEqual, toFormValues, toPayload, validate, type Field, type Section } from '@/lib/forms';
import type { Doc } from '@/lib/types';
import { FormEngine, ErrorSummary } from '@/components/form/FormEngine';
import { Button, ErrorNote, PageHeader, Skeleton, useDirtyFlag, useToast } from '@/components/ui/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

const SECTIONS: Section[] = [
  { title: 'Identity', fields: [
    { kind: 'text', name: 'siteName', label: 'Organisation name' },
    { kind: 'text', name: 'tagline', label: 'Tagline', hint: 'Shown in capitals, for example Value :: Impact :: Possibilities.' },
    { kind: 'image', name: 'logo', label: 'Logo (full colour)', hint: 'Use the highest resolution file you have. A vector or large PNG avoids blurry edges.' },
    { kind: 'image', name: 'logoWhite', label: 'Logo (white, for dark backgrounds)' },
  ] },
  { title: 'Contact', fields: [
    { kind: 'email', name: 'email', label: 'General email' },
    { kind: 'email', name: 'businessEmail', label: 'Business email' },
    { kind: 'tags', name: 'phones', label: 'Phone numbers' },
    { kind: 'url', name: 'website', label: 'Website' },
  ] },
  { title: 'Offices', fields: [
    { kind: 'group', name: 'offices', label: 'Offices', itemName: 'Office', addLabel: 'Add an office', sub: [
      { kind: 'text', name: 'city', label: 'City', required: true },
      { kind: 'text', name: 'country', label: 'Country' },
      { kind: 'textarea', name: 'address', label: 'Address', rows: 2 },
      { kind: 'boolean', name: 'headquarters', label: 'Head office' },
    ] },
  ] },
  { title: 'Social links', fields: [
    { kind: 'object', name: 'social', label: 'Profiles', sub: [
      { kind: 'url', name: 'linkedin', label: 'LinkedIn' },
      { kind: 'url', name: 'x', label: 'X' },
      { kind: 'url', name: 'youtube', label: 'YouTube' },
      { kind: 'url', name: 'instagram', label: 'Instagram' },
      { kind: 'url', name: 'facebook', label: 'Facebook' },
    ] },
  ] },
  { title: 'Headline figures', description: 'Only figures marked as verified are shown on the public site. Verify a figure only when it is backed by AHFID records.', fields: [
    { kind: 'group', name: 'stats', label: 'Figures', itemName: 'Figure', addLabel: 'Add a figure', sub: [
      { kind: 'text', name: 'value', label: 'Figure', required: true },
      { kind: 'text', name: 'label', label: 'What it measures', required: true },
      { kind: 'boolean', name: 'verified', label: 'Verified and safe to publish' },
    ] },
  ] },
  { title: 'Mission, vision and values', fields: [
    { kind: 'textarea', name: 'mission', label: 'Mission', rows: 4 },
    { kind: 'textarea', name: 'vision', label: 'Vision', rows: 3, hint: 'Replace the bracketed placeholder once AHFID confirms the statement.' },
    { kind: 'group', name: 'coreValues', label: 'Core values', itemName: 'Value', addLabel: 'Add a value', sub: [
      { kind: 'text', name: 'title', label: 'Name', required: true },
      { kind: 'text', name: 'icon', label: 'Icon name' },
      { kind: 'textarea', name: 'body', label: 'Description', rows: 3 },
    ] },
  ] },
];
const FIELDS: Field[] = SECTIONS.flatMap((s) => s.fields);

export default function SettingsPage() {
  const toast = useToast();
  const { setDirty } = useDirtyFlag();
  const [values, setValues] = useState<Record<string, any> | null>(null);
  const [initial, setInitial] = useState<Record<string, any> | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);

  const apply = (d: Doc) => { const v = toFormValues(d, FIELDS); setValues(v); setInitial(v); };
  useEffect(() => {
    api.get<Doc>('/settings').then((r) => apply(r.data)).catch((e) => setLoadError((e as Error).message));
  }, []);

  const dirty = !!values && !!initial && !deepEqual(values, initial);
  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);

  const labels = useMemo(() => Object.fromEntries(FIELDS.map((f) => [f.name, f.label])), []);

  async function save() {
    if (!values) return;
    const errs = validate(values, FIELDS);
    if (Object.keys(errs).length) { setErrors(errs); toast('error', 'Some fields need attention'); return; }
    setSaving(true);
    setErrors({});
    try {
      await api.put('/settings', toPayload(values, FIELDS));
      const fresh = await api.get<Doc>('/settings');
      apply(fresh.data);
      toast('success', 'Settings saved');
    } catch (e) {
      if (e instanceof ApiError && e.issues.length) setErrors(Object.fromEntries(e.issues.map((i) => [i.path, i.message])));
      toast('error', (e as Error).message);
    } finally { setSaving(false); }
  }

  const known = new Set(FIELDS.map((f) => f.name));
  const summary = Object.fromEntries(Object.entries(errors).filter(([k]) => !known.has(k.split('.')[0])));

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Site settings" description="Contact details, offices, social links, headline figures, mission and core values used across the site."
        actions={<Button variant="primary" onClick={save} disabled={saving || !dirty}><Save className="h-4 w-4" aria-hidden /> {saving ? 'Saving…' : 'Save changes'}</Button>} />
      {loadError ? <ErrorNote message={loadError} /> : !values ? <div className="space-y-4"><Skeleton className="h-40" /><Skeleton className="h-64" /></div> : (
        <>
          <ErrorSummary errors={summary} labels={labels} />
          <FormEngine sections={SECTIONS} values={values} onChange={setValues} errors={errors} />
        </>
      )}
    </div>
  );
}
