'use client';

import type { Section } from '@/lib/forms';
import { FieldRenderer } from './fields';
import { cx } from '../ui/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

const WIDE = new Set(['textarea', 'textlist', 'group', 'object', 'image', 'images', 'file', 'refs', 'ref', 'tags', 'json']);

export function FormEngine({
  sections, values, onChange, errors, disabled,
}: {
  sections: Section[]; values: Record<string, any>; onChange: (v: Record<string, any>) => void; errors: Record<string, string>; disabled?: boolean;
}) {
  return (
    <div className="space-y-5">
      {sections.filter((s) => !s.when || s.when(values)).map((s) => (
        <section key={s.title} aria-labelledby={`sec-${s.title.replace(/\s+/g, '-')}`} className="card p-4 sm:p-5">
          <h2 id={`sec-${s.title.replace(/\s+/g, '-')}`} className="text-base font-bold">{s.title}</h2>
          {s.description && <p className="mt-0.5 text-gray-mid">{s.description}</p>}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {s.fields.map((f) => (
              <div key={f.name} className={cx(WIDE.has(f.kind) || ['title', 'name', 'summary'].includes(f.name) ? 'md:col-span-2' : '')}>
                <FieldRenderer field={f} value={values[f.name]} path={f.name} errors={errors} disabled={disabled}
                  onChange={(v) => onChange({ ...values, [f.name]: v })} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Lists API/validation errors that could not be attached to a visible field. */
export function ErrorSummary({ errors, labels }: { errors: Record<string, string>; labels?: Record<string, string> }) {
  const entries = Object.entries(errors);
  if (!entries.length) return null;
  return (
    <div role="alert" className="mb-4 rounded border-l-4 border-error bg-red-tint px-4 py-3 text-error">
      <p className="font-semibold">Fix {entries.length === 1 ? 'this' : 'these'} before saving:</p>
      <ul className="mt-1 list-disc pl-5">
        {entries.map(([k, m]) => <li key={k}>{labels?.[k] ? `${labels[k]}: ` : k ? `${k.split('.').join(' › ')}: ` : ''}{m}</li>)}
      </ul>
    </div>
  );
}
