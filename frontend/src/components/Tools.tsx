import Link from 'next/link';
import type { Tool } from '@/lib/types';
import { cx } from '@/lib/utils';
import { Picture, Tag } from './ui';

const STAGE_LABEL: Record<string, string> = {
  'in-use': 'In use', testing: 'In testing', mvp: 'MVP', prototype: 'Prototype', 'proof-of-concept': 'Proof of concept',
};

export interface ToolGroup { id: string; title: string; note: string; tools: Tool[] }

/** Groups tools for the Digital Solutions page: in use, in testing, in development, dashboards. */
export function groupTools(tools: Tool[]): ToolGroup[] {
  const isDash = (t: Tool) => (t.category || '').toLowerCase() === 'dashboard' && !t.stage;
  const groups: ToolGroup[] = [
    { id: 'in-use', title: 'In use', note: 'Working tools used in our assignments and programmes.', tools: tools.filter((t) => t.stage === 'in-use') },
    { id: 'testing', title: 'In testing', note: 'Being tested before wider use.', tools: tools.filter((t) => t.stage === 'testing') },
    { id: 'development', title: 'In development', note: 'Earlier stage tools: prototypes, proofs of concept and minimum viable products.', tools: tools.filter((t) => ['mvp', 'prototype', 'proof-of-concept'].includes(t.stage || '')) },
    { id: 'dashboards', title: 'Dashboards', note: 'Decision support dashboards built from programme data.', tools: tools.filter(isDash) },
  ];
  return groups.filter((g) => g.tools.length);
}

function ToolItem({ tool, showStage }: { tool: Tool; showStage: boolean }) {
  const stage = tool.stage ? STAGE_LABEL[tool.stage] : undefined;
  const linked = !!tool.featured && !!tool.slug;
  return (
    <article className={cx('relative flex h-full flex-col rounded-lg bg-white p-5 shadow-soft', linked && 'lift')}>
      {tool.coverImage?.url && <div className="mb-4 aspect-[3/2] overflow-hidden rounded bg-surface"><Picture img={tool.coverImage} widths={[400, 700]} sizes="400px" /></div>}
      <div className="mb-3 flex flex-wrap gap-2">
        {tool.category && <Tag>{tool.category}</Tag>}
        {showStage && stage && <Tag tone="brand">{stage}</Tag>}
      </div>
      <h4 className="t-sub mb-2">
        {linked ? (
          <Link href={`/tools/${tool.slug}/`} className="hover:text-brand after:absolute after:inset-0 after:content-[''] focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-brand">{tool.name}</Link>
        ) : tool.name}
      </h4>
      {tool.summary && <p className="text-[15px] text-muted">{tool.summary}</p>}
      {linked && <p className="mt-4 text-[15px] font-semibold text-brand" aria-hidden="true">How it works</p>}
      {!linked && tool.stats && tool.stats.length > 0 && (
        <p className="mt-auto pt-4 text-[14px] text-muted">{tool.stats.map((s) => `${s.value} ${s.label}`).join(' · ')}</p>
      )}
    </article>
  );
}

export function ToolsSection({ tools }: { tools: Tool[] }) {
  const groups = groupTools(tools);
  if (!groups.length) return null;
  return (
    <div className="space-y-14">
      {groups.map((g) => (
        <section key={g.id} aria-labelledby={`tools-${g.id}`}>
          <div className="mb-6 border-b border-line pb-3">
            <h3 id={`tools-${g.id}`} className="t-section">{g.title}</h3>
            <p className="t-small mt-1 text-muted">{g.note}</p>
          </div>
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {g.tools.map((t) => <li key={t._id}><ToolItem tool={t} showStage={g.id === 'development'} /></li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}

