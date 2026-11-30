import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  BookOpenIcon,
  CompassIcon,
  LayersIcon,
  RouteIcon,
  SparklesIcon
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { PathPreview } from '../components/site/PathPreview';
import { StrandCard } from '../components/site/StrandCard';
import { steps } from '../data/steps';
import { api } from '../lib/api';
import { Strand } from '../types/api';

const pillars = [
  {
    icon: CompassIcon,
    title: 'It starts with you',
    body: 'The questions are about your interests, strengths, and how you like to work — not about test scores or grades.'
  },
  {
    icon: LayersIcon,
    title: 'Every strand explained plainly',
    body: 'What you would study, the skills involved, who tends to enjoy it, and what to consider before choosing.'
  },
  {
    icon: RouteIcon,
    title: 'Pathways, not promises',
    body: 'See how a strand connects to college fields and career areas, described as possibilities you can explore.'
  }
];

const sectionLinks = [
  { id: 'overview', label: 'Overview' },
  { id: 'what-is', label: 'What is StrandPath' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'why', label: 'Why reflection matters' },
  { id: 'strands', label: 'Explore strands' },
  { id: 'philosophy', label: 'Guidance philosophy' },
  { id: 'get-started', label: 'Get started' }
];

const pageLinks = [
  { to: '/how-it-works', label: 'The full process' },
  { to: '/strands', label: 'All seven strands' },
  { to: '/careers', label: 'Career pathways' },
  { to: '/methodology', label: 'Methodology' },
  { to: '/about', label: 'About StrandPath' }
];

export function Landing() {
  const [teasers, setTeasers] = useState<Strand[]>([]);
  const [active, setActive] = useState('overview');

  useEffect(() => {
    api
      .get<{ strands: Strand[] }>('/strands')
      .then((data) => setTeasers(data.strands.slice(0, 3)))
      .catch(() => undefined);
  }, []);

  // Highlight the section currently in view in the left-hand navigation.
  useEffect(() => {
    const sections = sectionLinks
      .map((link) => document.getElementById(link.id))
      .filter((node): node is HTMLElement => Boolean(node));
    if (!sections.length || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: '-96px 0px -60% 0px', threshold: [0, 0.2] }
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const goTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const sideNav = (
    <nav aria-label="Landing page sections" className="space-y-0.5">
      {sectionLinks.map((link) => {
        const selected = active === link.id;
        return (
          <button
            key={link.id}
            type="button"
            onClick={() => goTo(link.id)}
            aria-current={selected ? 'true' : undefined}
            className={[
              'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[12.5px] transition-colors',
              selected
                ? 'bg-brand-soft font-semibold text-brand-dark'
                : 'text-muted hover:bg-surface2/70 hover:text-ink'
            ].join(' ')}
          >
            <span
              aria-hidden
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${selected ? 'bg-brand' : 'bg-line'}`}
            />
            {link.label}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="mx-auto max-w-content px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-10">
      <div className="lg:grid lg:grid-cols-[236px_minmax(0,1fr)] lg:gap-10">
        {/* Left-side navigation panel (desktop). */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5">
            <div className="sp-card p-4">
              <p className="px-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-faint">
                On this page
              </p>
              <div className="mt-2">{sideNav}</div>
            </div>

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
          {/* Mobile section index — one row, horizontally scrollable. */}
          <div className="no-scrollbar -mx-1 mb-5 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:hidden">
            {sectionLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => goTo(link.id)}
                className={[
                  'shrink-0 rounded-full border px-3 py-1.5 text-[12px] transition-colors',
                  active === link.id
                    ? 'border-brand-edge bg-brand-soft font-medium text-brand-dark'
                    : 'border-line bg-surface text-muted'
                ].join(' ')}
              >
                {link.label}
              </button>
            ))}
          </div>

          {/* Hero */}
          <section id="overview" className="sp-anchor sp-hero p-6 sm:p-10 lg:p-12">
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
                  Explore your strengths, interests, and possible pathways before choosing your next step.
                  StrandPath helps students understand which strands may suit them — and where those strands can
                  lead.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Button to="/register" size="lg">
                    Start exploring
                    <ArrowRightIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </Button>
                  <Link
                    to="/how-it-works"
                    className="inline-flex h-[52px] items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-6 text-[15px] font-medium text-panel-ink transition-colors hover:bg-white/15"
                  >
                    Learn more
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

          {/* What is StrandPath */}
          <section id="what-is" className="sp-anchor sp-card mt-5 p-6 sm:p-8">
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
              <div>
                <p className="sp-eyebrow">What is StrandPath?</p>
                <h2 className="mt-2.5 max-w-sm text-[28px] font-semibold leading-[1.14] tracking-[-0.025em] text-ink sm:text-[32px]">
                  A guided way to think through the strand decision.
                </h2>
                <div className="mt-6 rounded-lg border border-brand-edge bg-brand-soft px-4 py-3.5">
                  <div className="flex items-start gap-2.5">
                    <BookOpenIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-dark" aria-hidden />
                    <p className="text-[12.5px] leading-relaxed text-ink">
                      StrandPath offers guidance, not decisions. You always make the final choice.
                    </p>
                  </div>
                </div>
              </div>
              <div>
                <p className="max-w-2xl text-[16.5px] leading-relaxed text-ink">
                  Preparing for a Senior High School strand is one of the first big decisions a student makes about
                  their future, and it is often made quickly, with limited information. StrandPath slows that moment
                  down.
                </p>
                <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-muted">
                  Students answer a short set of questions about what they enjoy, what they are good at, and how they
                  prefer to work. StrandPath then shows which strands connect to those answers, explains why, and
                  opens up the college fields and career areas each one can lead toward.
                </p>

                <dl className="mt-8 grid gap-5 sm:grid-cols-3">
                  {pillars.map(({ icon: Icon, title, body }) => (
                    <div key={title} className="rounded-lg border border-line bg-surface2/40 p-4">
                      <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
                      <dt className="mt-2.5 text-[14px] font-semibold text-ink">{title}</dt>
                      <dd className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{body}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>

          {/* How it works */}
          <section id="how-it-works" className="sp-anchor sp-card mt-5 p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="sp-eyebrow">How StrandPath works</p>
                <h2 className="mt-2.5 text-[28px] font-semibold tracking-[-0.025em] text-ink sm:text-[32px]">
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

            <ol className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {steps.map((s) => (
                <li key={s.number} className="flex flex-col rounded-lg border border-line bg-surface2/40 p-4">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-[12px] font-semibold tabular-nums text-brand-dark">
                    {s.number}
                  </span>
                  <h3 className="mt-3 text-[14px] font-semibold leading-snug text-ink">{s.title}</h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{s.description}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Why self-understanding matters */}
          <section id="why" className="sp-anchor sp-card mt-5 p-6 sm:p-8">
            <div className="grid gap-10 lg:grid-cols-2">
              <div>
                <p className="sp-eyebrow">Why self-understanding matters</p>
                <h2 className="mt-2.5 text-[26px] font-semibold leading-[1.16] tracking-[-0.025em] text-ink sm:text-[30px]">
                  Most students are asked to choose before they are asked to reflect.
                </h2>
                <p className="mt-4 text-[15.5px] leading-relaxed text-muted">
                  Strands are often picked based on what friends chose, what parents suggest, or what seems safest.
                  Those inputs matter — but they work better once a student can describe what they enjoy and what
                  they are good at in their own words.
                </p>
                <p className="mt-3.5 text-[15.5px] leading-relaxed text-muted">
                  StrandPath is built around that reflection. The result is not a verdict; it is vocabulary a student
                  can bring into a conversation with a teacher, counsellor, or parent.
                </p>
              </div>

              <div className="divide-y divide-line self-start overflow-hidden rounded-lg border border-line">
                {[
                  { q: 'Who am I?', a: 'How you learn, work, and handle difficulty.' },
                  { q: 'What am I good at?', a: 'Skills you already use, in and out of class.' },
                  { q: 'What interests me?', a: 'Subjects and activities you return to.' },
                  { q: 'Which strands may fit me?', a: 'Matches, with the reasoning shown.' },
                  { q: 'What pathways can I explore?', a: 'College fields and career areas to look into.' }
                ].map((row) => (
                  <div key={row.q} className="bg-surface px-5 py-4">
                    <p className="text-[13.5px] font-semibold text-ink">{row.q}</p>
                    <p className="mt-1 text-[12.5px] text-muted">{row.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Explore strands */}
          <section id="strands" className="sp-anchor sp-card mt-5 p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-xl">
                <p className="sp-eyebrow">Explore SHS strands</p>
                <h2 className="mt-2.5 text-[28px] font-semibold tracking-[-0.025em] text-ink sm:text-[32px]">
                  Seven strands, described plainly.
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">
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

          {/* Guidance philosophy */}
          <section id="philosophy" className="sp-anchor sp-hero mt-5 p-6 sm:p-10">
            <div className="grid gap-8 lg:grid-cols-[1fr_0.9fr]">
              <div>
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--hero-accent)]">
                  How guidance works here
                </p>
                <h2 className="mt-3 max-w-xl text-[28px] font-semibold leading-[1.14] tracking-[-0.03em] text-panel-ink sm:text-[34px]">
                  StrandPath doesn’t choose a student’s future for them.
                </h2>
                <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-panel-muted">
                  It helps them understand their options and find a direction worth exploring. Results are always
                  phrased as guidance, never as instruction.
                </p>
              </div>

              <div className="space-y-3 self-center">
                <div className="rounded-lg border border-white/15 bg-white/5 p-4">
                  <p className="text-[10.5px] font-medium uppercase tracking-[0.09em] text-panel-muted">
                    What StrandPath never says
                  </p>
                  <p className="mt-2 text-[15px] text-panel-muted line-through decoration-panel-muted/40">
                    You should choose ICT.
                  </p>
                </div>
                <div className="rounded-lg border border-white/25 bg-white/10 p-4">
                  <p className="text-[10.5px] font-medium uppercase tracking-[0.09em] text-[color:var(--hero-accent)]">
                    What StrandPath says instead
                  </p>
                  <p className="mt-2 text-[15px] leading-relaxed text-panel-ink">
                    ICT appears to be a strong match based on the interests and strengths you selected.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* CTA */}
          <section id="get-started" className="sp-anchor sp-card mt-5 p-6 sm:p-8">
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
                <Button to="/strands" variant="secondary" size="lg">
                  Browse strands first
                </Button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
