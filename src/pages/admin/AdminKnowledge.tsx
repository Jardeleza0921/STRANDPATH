import React, { useMemo, useState } from 'react';
import { ExternalLinkIcon, SearchIcon } from 'lucide-react';
import { AGENT_INDEX_STATS, AGENT_INFO } from '../../../shared/agent/agent.js';
import { knowledgeStats } from '../../../shared/agent/knowledge.js';
import { CAREERS, CAREER_CATEGORIES, DIRECTORY_COUNTS, DIRECTORY_UPDATED } from '../../../shared/careers/directory.js';
import { LEGACY_STRANDS, listClusters } from '../../../shared/curriculum/philippines.js';
import { Badge } from '../../components/ui/Badge';
import { Alert, Card, PageHeader } from '../../components/ui/Primitives';

const stats = knowledgeStats();

const cards = [
  { label: 'Knowledge-base documents', value: stats.documents },
  { label: 'Career records', value: DIRECTORY_COUNTS.careers },
  { label: 'Career categories', value: DIRECTORY_COUNTS.categories },
  { label: 'SHS elective clusters', value: listClusters().length }
];

export function AdminKnowledge() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');

  const rows = useMemo(
    () =>
      CAREERS.filter((career) => {
        if (category && career.category !== category) return false;
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return `${career.title} ${career.description}`.toLowerCase().includes(q);
      }),
    [query, category]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Management"
        title="Knowledge base and model status"
        description="The curriculum records, career directory and guidance model that STRANDPATH uses. This page reports status. Editing and reviewer approval are not enabled yet."
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label} className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">{card.label}</p>
            <p className="mt-1 text-[24px] font-semibold tabular-nums text-ink">{card.value}</p>
          </Card>
        ))}
      </div>

      <Alert tone="info" title="What this page can and cannot do">
        Records are curated from official agency documents and marked <strong>curated</strong>, not reviewer-approved. Create, edit and archive
        actions are not built yet. A curriculum change must keep its source and its previous version, so do not publish unsupported information as
        official.
      </Alert>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Guidance model</h2>
          <dl className="mt-3 space-y-2 text-[13px]">
            {[
              ['Name', AGENT_INFO.name],
              ['Version', AGENT_INFO.version],
              ['Method', AGENT_INFO.method],
              ['Inference', 'Local process only — no external AI service'],
              ['Intent labels', String(AGENT_INDEX_STATS.intents)],
              ['Indexed documents', String(AGENT_INDEX_STATS.documents)],
              ['Vocabulary', `${AGENT_INDEX_STATS.vocabulary} terms`],
              ['External requests', String(AGENT_INFO.externalRequests)]
            ].map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-2 border-b border-line pb-2 last:border-0 last:pb-0">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[12px] leading-relaxed text-muted">
            Intent accuracy is measured on a project-authored held-out set with <code className="rounded bg-canvas px-1">npm run test:agent</code>.
            Those examples are not yet reviewed by teachers or counselors, so the figure is a development check, not an external benchmark.
          </p>
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-ink">Curriculum coverage</h2>
          <ul className="mt-3 space-y-1.5 text-[13px] text-muted">
            <li>• {LEGACY_STRANDS.length} legacy exploration categories, marked historical.</li>
            <li>• {listClusters({ trackId: 'academic' }).length} Academic clusters and {listClusters({ trackId: 'techpro' }).length} Tech-Pro clusters.</li>
            <li>• SY 2026–2027 transition rules for Grade 11 and Grade 12, including pilot schools.</li>
            <li>• {DIRECTORY_COUNTS.withTesda} career records list a TESDA qualification; {DIRECTORY_COUNTS.withLicence} mention a licence.</li>
          </ul>
          <h3 className="mt-4 text-[12px] font-semibold uppercase tracking-[0.06em] text-faint">Official sources</h3>
          <ul className="mt-1.5 space-y-1.5">
            {stats.curriculumSources.map((source: { id: string; title: string; agency: string; url: string; verified: string }) => (
              <li key={source.id} className="text-[12.5px]">
                <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1 text-brand hover:underline">
                  {source.title}
                  <ExternalLinkIcon className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
                </a>
                <span className="block text-[11px] text-faint">{source.agency} · verified {source.verified}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">Career records</h2>
            <p className="mt-0.5 text-[12px] text-muted">Directory version {DIRECTORY_UPDATED}. Showing {rows.length} of {CAREERS.length}.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <label htmlFor="admin-career-search" className="sr-only">Search career records</label>
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
              <input
                id="admin-career-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search records"
                className="sp-input rounded-lg py-2 pl-9 pr-3 text-[13px] text-ink"
              />
            </div>
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="sp-input rounded-lg px-3 py-2 text-[13px] text-ink"
            >
              <option value="">All categories</option>
              {CAREER_CATEGORIES.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-line text-[11px] uppercase tracking-[0.05em] text-faint">
                <th className="py-2 pr-3 font-semibold">Record</th>
                <th className="py-2 pr-3 font-semibold">Category</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 pr-3 font-semibold">Checked</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((career) => (
                <tr key={career.id} className="border-b border-line/70">
                  <td className="py-2 pr-3">
                    <span className="font-medium text-ink">{career.title}</span>
                    <span className="block text-[11px] text-faint">{career.id}</span>
                  </td>
                  <td className="py-2 pr-3 text-muted">{CAREER_CATEGORIES.find((item) => item.id === career.category)?.label}</td>
                  <td className="py-2 pr-3"><Badge tone="neutral">{career.verification}</Badge></td>
                  <td className="py-2 pr-3 text-muted">{career.lastVerified}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
