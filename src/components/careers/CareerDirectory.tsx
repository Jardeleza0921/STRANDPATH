import React, { useMemo, useState } from 'react';
import { ChevronDownIcon, ExternalLinkIcon, SearchIcon } from 'lucide-react';
import {
  CAREERS,
  CAREER_CATEGORIES,
  DIRECTORY_COUNTS,
  DIRECTORY_DISCLAIMER,
  searchCareers,
  type CareerRecord
} from '../../../shared/careers/directory.js';
import { LEGACY_STRANDS, listClusters } from '../../../shared/curriculum/philippines.js';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Primitives';

const clusters = listClusters();

function Tags({ items, tone = 'neutral' }: { items: string[]; tone?: 'neutral' | 'brand' | 'success' | 'warn' }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <Badge key={item} tone={tone}>
          {item}
        </Badge>
      ))}
    </div>
  );
}

function CareerDetail({ career }: { career: CareerRecord }) {
  const clusterLabels = [...career.academicClusters, ...career.techProClusters]
    .map((id) => clusters.find((cluster) => cluster.id === id))
    .filter(Boolean)
    .map((cluster) => `${cluster!.name} (${cluster!.trackName})`);

  const sections: { heading: string; body: React.ReactNode }[] = [
    { heading: 'What the work involves', body: <ul className="mt-1 space-y-1">{career.responsibilities.map((item) => <li key={item}>{item}</li>)}</ul> },
    { heading: 'Skills that help', body: <p className="mt-1">{career.skills.join(' · ')}</p> },
    {
      heading: 'Senior high school routes',
      body: (
        <div className="mt-1 space-y-1">
          {clusterLabels.length ? <p>Related clusters: {clusterLabels.join('; ')}.</p> : <p>No specific cluster is required for this work.</p>}
          {career.legacyStrands.length > 0 && (
            <p className="text-muted">Exploration categories: {career.legacyStrands.map((slug) => LEGACY_STRANDS.find((s) => s.slug === slug)?.name ?? slug).join('; ')}.</p>
          )}
        </div>
      )
    },
    {
      heading: 'College programmes',
      body: <p className="mt-1">{career.collegePrograms.length ? career.collegePrograms.join('; ') : 'Not required for every route into this work.'}</p>
    },
    {
      heading: 'TESDA qualifications and licences',
      body: (
        <div className="mt-1 space-y-1">
          <p>TESDA: {career.tesda.length ? career.tesda.join('; ') : 'no specific qualification listed in this directory.'}</p>
          <p>Licence: {career.licenses.length ? career.licenses.join('; ') : 'none listed for this record.'}</p>
        </div>
      )
    },
    { heading: 'Entry and alternative routes', body: <div className="mt-1 space-y-1">{career.entryRoutes.map((route) => <p key={route}>• {route}</p>)}{career.alternatives.length > 0 && <p className="text-muted">Also consider: {career.alternatives.join('; ')}.</p>}</div> },
    { heading: 'Work settings', body: <p className="mt-1">{career.settings.join('; ')}.</p> },
    ...(career.entrepreneurship ? [{ heading: 'Self-employment', body: <p className="mt-1">{career.entrepreneurship}</p> }] : [])
  ];

  return (
    <div className="mt-4 space-y-4 border-t border-line pt-4 text-[13px] leading-relaxed text-muted">
      {sections.map((section) => (
        <div key={section.heading}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">{section.heading}</p>
          <div className="text-ink/90">{section.body}</div>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3 text-[12px]">
        <span className="text-faint">Official sources:</span>
        {career.sources.map((source) => (
          <a key={source.id} href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand hover:underline">
            {source.agency}
            <ExternalLinkIcon className="h-3 w-3" aria-hidden />
          </a>
        ))}
        <span className="text-faint">Record checked {career.lastVerified}. Curated, not yet reviewer-approved.</span>
      </div>
    </div>
  );
}

export function CareerDirectory({ compact = false }: { compact?: boolean }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [cluster, setCluster] = useState('');
  const [strand, setStrand] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const results = useMemo(
    () =>
      searchCareers({
        query,
        category: category || null,
        cluster: cluster || null,
        legacyStrand: strand || null
      }),
    [query, category, cluster, strand]
  );

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="career-search" className="mb-1.5 block text-[12.5px] font-medium text-ink">
            Search careers
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
            <input
              id="career-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="nurse, welding, design…"
              className="sp-input w-full rounded-lg py-2.5 pl-9 pr-3 text-[14px] text-ink placeholder:text-faint"
            />
          </div>
        </div>
        <div>
          <label htmlFor="career-category" className="mb-1.5 block text-[12.5px] font-medium text-ink">Career category</label>
          <select id="career-category" value={category} onChange={(event) => setCategory(event.target.value)} className="sp-input w-full rounded-lg px-3 py-2.5 text-[14px] text-ink">
            <option value="">All categories</option>
            {CAREER_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="career-cluster" className="mb-1.5 block text-[12.5px] font-medium text-ink">SHS cluster</label>
          <select id="career-cluster" value={cluster} onChange={(event) => setCluster(event.target.value)} className="sp-input w-full rounded-lg px-3 py-2.5 text-[14px] text-ink">
            <option value="">All clusters</option>
            {clusters.map((item) => (
              <option key={item.id} value={item.id}>{item.name} — {item.trackName.replace(' Track', '')}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="career-strand" className="mb-1.5 block text-[12.5px] font-medium text-ink">Exploration category</label>
          <select id="career-strand" value={strand} onChange={(event) => setStrand(event.target.value)} className="sp-input w-full rounded-lg px-3 py-2.5 text-[14px] text-ink">
            <option value="">All seven categories</option>
            {LEGACY_STRANDS.map((item) => (
              <option key={item.slug} value={item.slug}>{item.name}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-4 text-[12.5px] text-muted" role="status">
        {results.length} of {CAREERS.length} career records. {DIRECTORY_COUNTS.withTesda} list a TESDA qualification and{' '}
        {DIRECTORY_COUNTS.withLicence} mention a professional licence.
      </p>

      {results.length === 0 ? (
        <Card className="mt-4 p-6 text-[13.5px] text-muted">
          No record matches those filters. Clear the search, or ask the guidance agent about a different subject.
        </Card>
      ) : (
        <ul className={`mt-4 grid gap-3 ${compact ? '' : 'md:grid-cols-2'}`}>
          {results.map((career) => {
            const open = openId === career.id;
            const categoryName = CAREER_CATEGORIES.find((item) => item.id === career.category)?.label ?? career.category;
            return (
              <Card key={career.id} as="li" className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-[15px] font-semibold text-ink">{career.title}</h3>
                  <Badge tone="brand">{categoryName}</Badge>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">{career.description}</p>
                <div className="mt-3 space-y-1.5">
                  <Tags items={career.tesda.slice(0, 2)} tone="success" />
                  <Tags items={career.licenses.length ? ['Licence required for some roles'] : []} tone="warn" />
                </div>
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : career.id)}
                  aria-expanded={open}
                  className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand hover:text-brand-dark"
                >
                  {open ? 'Hide details' : 'Open record'}
                  <ChevronDownIcon className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
                </button>
                {open && <CareerDetail career={career} />}
              </Card>
            );
          })}
        </ul>
      )}

      <p className="mt-5 rounded-lg border border-line bg-surface px-4 py-3 text-[12.5px] leading-relaxed text-muted">
        {DIRECTORY_DISCLAIMER}
      </p>
    </div>
  );
}
