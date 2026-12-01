import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, SparklesIcon } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { PathPreview } from '../components/site/PathPreview';
import { StrandCard } from '../components/site/StrandCard';
import { steps } from '../data/steps';
import { api } from '../lib/api';
import { Strand } from '../types/api';

const pageLinks = [
  { to: '/what-is-strandpath', label: 'What is STRANDPATH?' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/why-reflection', label: 'Why reflection matters' },
  { to: '/philosophy', label: 'Guidance philosophy' },
  { to: '/strands', label: 'Explore strands' },
  { to: '/careers', label: 'Career pathways' },
  { to: '/methodology', label: 'Methodology' },
  { to: '/about', label: 'About' },
  { to: '/get-started', label: 'Get started' }
];

export function Landing() {
  const [teasers, setTeasers] = useState<Strand[]>([]);

  useEffect(() => {
    api
      .get<{ strands: Strand[] }>('/strands')
      .then((data) => setTeasers(data.strands.slice(0, 3)))
      .catch(() => undefined);
  }, []);

  return (
    <div className="mx-auto max-w-content px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-10">
      <div className="lg:grid lg:grid-cols-[236px_minmax(0,1fr)] lg:gap-10">
        {/* Left-side navigation panel (desktop). */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5">
            <div className="sp-card p-4">
              <p className="px-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-faint">Explore</p>
              <ul className="mt-2 space-y-0.5">
                {pageLinks.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="block rounded-md px-2.5 py-2 text-[12.5px] text-muted transition-colors hover:bg-surface2/70 hover:text-ink"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-brand-edge bg-brand-soft p-4">
              <p className="text-[13px] font-semibold text-ink">Ready to begin?</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                About twenty questions, then a set of matches you can talk through with someone you trust.
              </p>
              <div className="mt-3">
                <Button to="/register" size="sm" full>
                  Start exploring
                  <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          {/* Hero */}
          <section className="sp-hero p-6 sm:p-10 lg:p-12">
            <div className="grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr]">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11.5px] font-medium text-panel-ink">
                  <SparklesIcon className="h-3.5 w-3.5" aria-hidden />
                  For Grade 6 to Grade 9 students
                </span>

                <h1 className="mt-5 text-[38px] font-semibold leading-[1.05] tracking-[-0.035em] text-panel-ink sm:text-[44px] xl:text-[50px]">
                  Find a direction
                  <br />
                  <span className="text-[color:var(--hero-accent)]">that fits you.</span>
                </h1>

                <p className="mt-5 max-w-xl text-[16.5px] leading-relaxed text-panel-muted sm:text-[17.5px]">
                  Explore your strengths, interests, and possible pathways before choosing your next step. StrandPath
                  helps students understand which strands may suit them — and where those strands can lead.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Button to="/register" size="lg">
                    Start exploring
                    <ArrowRightIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </Button>
                  <Link
                    to="/what-is-strandpath"
                    className="inline-flex h-[52px] items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-6 text-[15px] font-medium text-panel-ink transition-colors hover:bg-white/15"
                  >
                    What is STRANDPATH?
                  </Link>
                </div>

                <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-panel-muted">
                  <li className="flex items-center gap-1.5">
                    <span aria-hidden className="h-1 w-1 rounded-full bg-[color:var(--hero-accent)]" />
                    Free for students
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span aria-hidden className="h-1 w-1 rounded-full bg-[color:var(--hero-accent)]" />
                    No score, no ranking
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span aria-hidden className="h-1 w-1 rounded-full bg-[color:var(--hero-accent)]" />
                    Saved in your browser
                  </li>
                </ul>
              </div>

              <div className="sp-card p-5 sm:p-6">
                <PathPreview />
              </div>
            </div>
          </section>

          {/* Where to start: dedicated pages instead of one long scroll. */}
          <section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[
              {
                to: '/what-is-strandpath',
                title: 'What is STRANDPATH?',
                body: 'What the system does, what it refuses to do, and who it is for.'
              },
              {
                to: '/how-it-works',
                title: 'How it works',
                body: 'The five steps from self-reflection to a direction worth exploring.'
              },
              {
                to: '/why-reflection',
                title: 'Why self-reflection matters',
                body: 'Most students are asked to choose before they are asked to reflect.'
              },
              {
                to: '/philosophy',
                title: 'Guidance philosophy',
                body: 'Guidance, explanation, language and context — never a verdict.'
              },
              {
                to: '/strands',
                title: 'Explore strands',
                body: 'Seven strands, described plainly, with the pathways they open.'
              },
              {
                to: '/get-started',
                title: 'Get started',
                body: 'Three steps to your first set of matches, and what the questions ask.'
              }
            ].map((card) => (
              <Link
                key={card.to}
                to={card.to}
                className="sp-card sp-card-interactive group flex flex-col p-5"
              >
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.11em] text-faint">Home</p>
                <p className="mt-1.5 text-[15px] font-semibold text-ink">{card.title}</p>
                <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-muted">{card.body}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand group-hover:text-brand-dark">
                  Open page
                  <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden />
                </span>
              </Link>
            ))}
          </section>

          {/* How it works, condensed */}
          <section className="sp-card mt-5 p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="sp-eyebrow">How STRANDPATH works</p>
                <h2 className="mt-2.5 text-[26px] font-semibold tracking-[-0.025em] text-ink sm:text-[30px]">
                  Five steps, in order.
                </h2>
              </div>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand hover:text-brand-dark"
              >
                See the full process
                <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <ol className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {steps.map((s) => (
                <li key={s.number} className="flex flex-col rounded-lg border border-line bg-surface2/40 p-4">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-[12px] font-semibold tabular-nums text-brand-dark">
                    {s.number}
                  </span>
                  <h3 className="mt-3 text-[13.5px] font-semibold leading-snug text-ink">{s.title}</h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{s.description}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Strand teasers */}
          <section className="sp-card mt-5 p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-xl">
                <p className="sp-eyebrow">Explore SHS strands</p>
                <h2 className="mt-2.5 text-[26px] font-semibold tracking-[-0.025em] text-ink sm:text-[30px]">
                  Seven strands, described plainly.
                </h2>
                <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
                  Read what each strand involves before you take the assessment — or after, to compare it with your
                  matches.
                </p>
              </div>
              <Button to="/strands" variant="secondary">
                View all strands
              </Button>
            </div>

            <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {teasers.map((s) => (
                <StrandCard key={s.slug} strand={s} />
              ))}
            </div>
          </section>

          {/* CTA */}
          <section className="sp-card mt-5 p-6 sm:p-8">
            <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl">
                <h2 className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[30px]">
                  Ready to see what may fit you?
                </h2>
                <p className="mt-2.5 text-[15px] leading-relaxed text-muted">
                  About twenty questions, and a set of matches you can talk through with someone you trust.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button to="/register" size="lg">
                  Start exploring
                  <ArrowRightIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                </Button>
                <Button to="/get-started" variant="secondary" size="lg">
                  See how to begin
                </Button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
