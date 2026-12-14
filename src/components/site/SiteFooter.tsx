import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../ui/Logo';

const columns = [
  {
    title: 'Platform',
    links: [
      { label: 'How it works', to: '/how-it-works' },
      { label: 'Explore strands', to: '/strands' },
      { label: 'Methodology', to: '/methodology' },
      { label: 'About', to: '/about' }
    ]
  },
  {
    title: 'Account',
    links: [
      { label: 'Sign in', to: '/login' },
      { label: 'Create an account', to: '/register' },
      { label: 'Get started', to: '/get-started' }
    ]
  }
];

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-line bg-surface">
      <div className="mx-auto max-w-content px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-3.5 text-[13px] leading-relaxed text-muted">
              A guidance system for Grades 6 to 9 exploring Senior High School: self-assessment, strand guidance, and the pathways
              that follow.
            </p>
            <p className="mt-3.5 text-[11.5px] font-medium text-brand-dark">Guidance, not decisions.</p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">{col.title}</h2>
              <ul className="mt-3 space-y-2">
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

        <div className="mt-8 flex flex-col gap-2 border-t border-line pt-5 text-[12px] text-faint md:flex-row md:items-center md:justify-between">
          <p>© 2026 STRANDPATH. Guidance for Grades 6 to 9 students and their families.</p>
          <p>Recommendations guide students; they do not decide for them.</p>
        </div>
      </div>
    </footer>
  );
}
