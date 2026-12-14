import React, { useState } from 'react';
import { ExternalLinkIcon } from 'lucide-react';
import {
  CURRICULUM_NOTES,
  JUNIOR_HIGH,
  LEGACY_STRANDS,
  SOURCES,
  TRACKS,
  TRANSITION,
  getCluster,
  getTrack,
  resolveShsCurriculum
} from '../../../shared/curriculum/philippines.js';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Primitives';

type Tab = 'academic' | 'techpro' | 'legacy' | 'transition' | 'sources';

const TABS: { id: Tab; label: string }[] = [
  { id: 'academic', label: 'Academic Track' },
  { id: 'techpro', label: 'Tech-Pro Track' },
  { id: 'legacy', label: 'Legacy strands' },
  { id: 'transition', label: 'SY 2026–2027 rules' },
  { id: 'sources', label: 'Official sources' }
];

function ClusterList({ trackId }: { trackId: string }) {
  const track = getTrack(trackId);
  if (!track) return null;
  return (
    <div className="mt-5 space-y-2.5">
      {track.clusters.map((cluster) => (
        <details key={cluster.id} className="group rounded-lg border border-line bg-surface">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0">
              <span className="block text-[14px] font-semibold text-ink">{cluster.name}</span>
              <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted">{cluster.focus}</span>
            </span>
            <span className="shrink-0 text-[11.5px] font-medium text-faint">{cluster.electives.length} electives</span>
          </summary>
          <div className="border-t border-line px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">Official electives</p>
            <ul className="mt-2 grid gap-1 text-[13px] leading-relaxed text-ink/90 sm:grid-cols-2">
              {cluster.electives.map((elective) => (
                <li key={elective} className="flex gap-1.5"><span aria-hidden className="text-faint">•</span>{elective}</li>
              ))}
            </ul>
          </div>
        </details>
      ))}
    </div>
  );
}

function LegacyTable() {
  return (
    <div className="mt-5 space-y-3">
      <p className="text-[13px] leading-relaxed text-muted">
        The seven STRANDPATH strands remain as familiar exploration categories and as historical references. Each one maps to related
        clusters. None is an official equivalent of a track or a cluster.
      </p>
      {LEGACY_STRANDS.map((strand) => {
        const academic = strand.relatedAcademicClusters.map((id) => getCluster(id)?.name).filter(Boolean);
        const techpro = strand.relatedTechProClusters.map((id) => getCluster(id)?.name).filter(Boolean);
        return (
          <Card key={strand.slug} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[14px] font-semibold text-ink">{strand.name}</h3>
              <Badge tone="neutral">Legacy · {strand.legacyTrack}</Badge>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">{strand.relationship}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[...academic, ...techpro].map((name) => (
                <Badge key={name as string} tone="brand">{name}</Badge>
              ))}
              {!academic.length && !techpro.length && <Badge tone="neutral">No cluster equivalent</Badge>}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function TransitionPanel() {
  const [gradeLevel, setGradeLevel] = useState('Grade 12');
  const [pilotSchool, setPilotSchool] = useState(false);
  const [schoolYear, setSchoolYear] = useState('2026-2027');
  const resolved = resolveShsCurriculum({ gradeLevel, schoolYear, pilotSchool });

  return (
    <div className="mt-5 space-y-4">
      <Card className="p-4">
        <h3 className="text-[14px] font-semibold text-ink">Which curriculum applies?</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="transition-grade" className="mb-1.5 block text-[12.5px] font-medium text-ink">Grade level</label>
            <select id="transition-grade" value={gradeLevel} onChange={(event) => setGradeLevel(event.target.value)} className="sp-input w-full rounded-lg px-3 py-2.5 text-[14px] text-ink">
              {['Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'].map((grade) => (
                <option key={grade} value={grade}>{grade}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="transition-year" className="mb-1.5 block text-[12.5px] font-medium text-ink">School year</label>
            <select id="transition-year" value={schoolYear} onChange={(event) => setSchoolYear(event.target.value)} className="sp-input w-full rounded-lg px-3 py-2.5 text-[14px] text-ink">
              {['2026-2027', '2027-2028'].map((year) => (
                <option key={year} value={year}>SY {year}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 pb-2.5 text-[12.5px] text-ink">
              <input type="checkbox" checked={pilotSchool} onChange={(event) => setPilotSchool(event.target.checked)} className="h-4 w-4 rounded border-line" />
              My school piloted Strengthened SHS
            </label>
          </div>
        </div>
        <div className="mt-4 rounded-lg border border-brand-edge bg-brand-soft px-4 py-3">
          <p className="text-[13.5px] font-semibold text-brand-dark">{resolved.label}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-brand-dark/90">{resolved.reason}</p>
          <p className="mt-1 text-[12px] text-brand-dark/80">Source: {resolved.source.title}.</p>
        </div>
      </Card>

      <div className="space-y-2.5">
        {TRANSITION.rules.map((rule) => (
          <Card key={rule.id} className="p-4">
            <p className="text-[13.5px] font-semibold text-ink">{rule.gradeLevel} · {rule.curriculum}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">{rule.detail}</p>
            <p className="mt-1 text-[12px] text-faint">Applies to: {rule.appliesTo}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <h3 className="text-[14px] font-semibold text-ink">Junior high school</h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{JUNIOR_HIGH.summary}</p>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">{JUNIOR_HIGH.strandsNote}</p>
      </Card>
    </div>
  );
}

export function CurriculumView() {
  const [tab, setTab] = useState<Tab>('academic');
  const track = tab === 'techpro' ? TRACKS.find((item) => item.id === 'techpro') : TRACKS.find((item) => item.id === 'academic');

  return (
    <div>
      <div role="tablist" aria-label="Curriculum sections" className="flex flex-wrap gap-1.5 border-b border-line pb-3">
        {TABS.map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-3 py-2 text-[12.5px] font-medium transition-colors ${
              tab === item.id ? 'bg-brand text-white' : 'text-muted hover:bg-canvas hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-5" role="tabpanel">
        {(tab === 'academic' || tab === 'techpro') && track && (
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-2xl">
                <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">{track.name}</h2>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{track.summary}</p>
              </div>
              <Badge tone="brand">{track.clusters.length} clusters</Badge>
            </div>
            <p className="mt-3 text-[12.5px] text-faint">Effective from {track.effectiveFrom}. Electives follow DepEd Order No. 017, s. 2026.</p>
            <ClusterList trackId={track.id} />
          </div>
        )}
        {tab === 'legacy' && <LegacyTable />}
        {tab === 'transition' && <TransitionPanel />}
        {tab === 'sources' && (
          <div className="space-y-3">
            <p className="text-[13px] leading-relaxed text-muted">
              STRANDPATH records the issuance behind every curriculum statement. A record is never replaced silently: a superseded record keeps
              its status and its source.
            </p>
            {Object.values(SOURCES).map((source) => (
              <Card key={source.id} className="p-4">
                <p className="text-[13.5px] font-semibold text-ink">{source.title}</p>
                <p className="mt-1 text-[12.5px] text-muted">{source.agency}{source.issued ? ` · issued ${source.issued}` : ''} · verified {source.verified}</p>
                <a href={source.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline">
                  Official document <ExternalLinkIcon className="h-3.5 w-3.5" aria-hidden />
                </a>
              </Card>
            ))}
            <div className="rounded-lg border border-line bg-surface px-4 py-3 text-[12.5px] leading-relaxed text-muted">
              {CURRICULUM_NOTES.map((note) => <p key={note} className="mt-1 first:mt-0">• {note}</p>)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
