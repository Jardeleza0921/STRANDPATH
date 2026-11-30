import React from 'react';
import { ArrowDownIcon } from 'lucide-react';

const rows = [
  { label: 'ICT', note: 'Strong match', tone: 'brand' as const },
  { label: 'STEM', note: 'Good match', tone: 'success' as const },
  { label: 'ABM', note: 'Possible match', tone: 'neutral' as const }
];

export function PathPreview() {
  return (
    <div aria-hidden="true">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-faint">Sample guidance</p>
        <span className="rounded-full border border-line bg-canvas px-2 py-0.5 text-[10.5px] text-muted">
          Preview
        </span>
      </div>

      <div className="mt-3.5 space-y-2">
        {rows.map((r) => (
          <div
            key={r.label}
            className={[
              'flex items-center justify-between rounded-lg border px-3.5 py-3',
              r.tone === 'brand'
                ? 'border-brand bg-brand-soft'
                : r.tone === 'success'
                  ? 'border-success/25 bg-success-soft'
                  : 'border-line bg-canvas'
            ].join(' ')}
          >
            <span
              className={`text-[14px] font-semibold tracking-[-0.01em] ${
                r.tone === 'brand' ? 'text-brand-dark' : 'text-ink'
              }`}
            >
              {r.label}
            </span>
            <span
              className={`text-[12px] ${
                r.tone === 'brand' ? 'text-brand' : r.tone === 'success' ? 'text-success' : 'text-muted'
              }`}
            >
              {r.note}
            </span>
          </div>
        ))}
      </div>

      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <ArrowDownIcon className="h-3.5 w-3.5 text-faint" />
        <span className="h-px flex-1 bg-line" />
      </div>

      <p className="text-[12px] text-muted">Pathways to explore from ICT</p>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {['Information Technology', 'Computer Science', 'Multimedia Arts', 'UI/UX Design'].map((t) => (
          <span key={t} className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[12px] text-ink">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
