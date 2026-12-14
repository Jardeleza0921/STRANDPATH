import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRightIcon } from 'lucide-react';
import { Strand } from '../../types';
import { Photo } from '../ui/Photo';
import { strandVisual } from '../../assets/images';

export function StrandCard({ strand, base = '/strands' }: { strand: Strand; base?: string }) {
  const visual = strandVisual(strand.slug);
  return (
    <article className="sp-card sp-card-interactive group flex h-full flex-col overflow-hidden">
      <div className="relative">
        <Photo
          src={visual.src}
          alt={visual.alt}
          decorative
          className="aspect-[16/9] w-full"
          imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/45 via-ink/5 to-transparent"
        />
      </div>

      <div className="flex h-full flex-col p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center rounded-full border border-brand-edge bg-brand-soft px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-wide text-brand-dark">
          {strand.code}
        </span>
        <span className="text-[11.5px] text-faint">{strand.track}</span>
      </div>

      <h3 className="mt-3 text-[16.5px] font-semibold leading-snug tracking-[-0.015em] text-ink">{strand.name}</h3>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">{strand.tagline}</p>

      <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-[12.5px]">
        <div>
          <dt className="text-[11px] uppercase tracking-[0.06em] text-faint">Areas of interest</dt>
          <dd className="mt-1 leading-relaxed text-ink">{strand.interests.slice(0, 3).join(' · ')}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.06em] text-faint">Example skills</dt>
          <dd className="mt-1 leading-relaxed text-ink">{strand.skills.slice(0, 3).join(' · ')}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.06em] text-faint">Possible pathways</dt>
          <dd className="mt-1 leading-relaxed text-ink">{strand.collegeFields.slice(0, 3).join(' · ')}</dd>
        </div>
      </dl>

      <Link
        to={`${base}/${strand.slug}`}
        className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[13px] font-semibold text-brand transition-colors duration-150 ease-out hover:text-brand-dark"
      >
        View {strand.code} details
        <ArrowUpRightIcon
          className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </Link>
      </div>
    </article>
  );
}
