'use client';

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { STATUSES, STATUS_LABEL, formatDateTime, type Doc, type Status } from '@/lib/types';
import { Button, StatusBadge, useToast } from './ui/ui';

/** Draft -> In review -> Published -> Archived. Editors cannot publish. */
export function StatusPanel({
  endpoint, doc, onChanged, disabled,
}: {
  endpoint: string; doc: Doc; onChanged: (d: Doc) => void; disabled?: boolean;
}) {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState<Status | null>(null);
  const current = (doc.status || 'draft') as Status;

  async function set(status: Status) {
    setBusy(status);
    try {
      const { data } = await api.patch<Doc>(`/${endpoint}/${doc._id}/status`, { status });
      onChanged(data);
      toast('success', `Status changed to ${STATUS_LABEL[status].toLowerCase()}`);
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold">Status</span>
          <StatusBadge status={current} />
        </div>
        {doc.publishedAt && <span className="text-xs text-gray-mid">First published {formatDateTime(doc.publishedAt)}</span>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Change status">
        {STATUSES.filter((s) => s !== current).map((s) => {
          const locked = s === 'published' && !isAdmin;
          return (
            <Button key={s} net size="sm" variant={s === 'published' ? 'primary' : 'secondary'} disabled={disabled || !!busy || locked}
              aria-describedby={locked ? 'publish-note' : undefined} onClick={() => set(s)}>
              {locked && <Lock className="h-3.5 w-3.5" aria-hidden />}
              {busy === s ? 'Saving…' : s === 'published' ? 'Publish' : s === 'draft' ? 'Move to draft' : s === 'review' ? 'Send for review' : 'Archive'}
            </Button>
          );
        })}
      </div>
      {!isAdmin && <p id="publish-note" className="mt-2 text-xs text-gray-mid">Only administrators can publish. Send this for review and an administrator will publish it.</p>}
      {disabled && <p className="mt-2 text-xs text-gray-mid">Save your changes before changing status.</p>}
    </div>
  );
}

export function PlaceholderBanner({ onConfirm, busy }: { onConfirm: () => void; busy?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded border-l-4 border-warning bg-[#fbf1e0] px-4 py-3">
      <p><strong>Not yet confirmed.</strong> This record is marked as sample or unverified content. Check it against AHFID&apos;s own records before publishing.</p>
      <Button net size="sm" onClick={onConfirm} disabled={busy}>Mark as confirmed</Button>
    </div>
  );
}
