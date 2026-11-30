import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../ui/Logo';

const columns = [
  {
    title: 'Platform',
    links: [
      { label: 'How it works', to: '/how-it-works' },
      { label: 'Explore strands', to: '/strands' },
      { label: 'Assessment methodology', to: '/methodology' },
      { label: 'Start exploring', to: '/app' }
    ]
  },
  {
    title: 'Strands',
    links: [
      { label: 'STEM', to: '/strands/stem' },
      { label: 'ABM', to: '/strands/abm' },
      { label: 'HUMSS', to: '/strands/humss' },
      { label: 'TVL – ICT', to: '/strands/ict' }
    ]
  },
  {
    title: 'About',
    links: [
      { label: 'About StrandPath', to: '/about' },
      { label: 'Guidance philosophy', to: '/about#philosophy' },
      { label: 'Assessment methodology', to: '/methodology' },
      { label: 'Prototype map', to: '/cover' }
    ]
  }
];

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-line bg-surface">
      <div className="mx-auto max-w-content px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              A guidance tool for Senior High School students exploring strands and possible pathways.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-brand-edge bg-brand-soft px-2.5 py-1 text-[11px] font-medium text-brand-dark">
              Guidance, not decisions
            </p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">{col.title}</h2>
              <ul className="mt-3.5 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      to={l.to}
                      className="rounded text-[13px] text-muted transition-colors duration-150 ease-out hover:text-brand-dark"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-line pt-6 text-[12px] text-faint md:flex-row md:items-center md:justify-between">
          <p>© 2026 StrandPath. Student guidance for Senior High School.</p>
          <p>StrandPath offers guidance, not decisions.</p>
        </div>
      </div>
    </footer>
  );
}
