import React from 'react';
import { ArrowRightIcon, ClipboardListIcon, CompassIcon, UserPlusIcon } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { steps } from '../../data/steps';

const areas = [
  { t: 'Interests', d: 'Activities, subjects, and topics you are drawn to.' },
  { t: 'Strengths', d: 'Skills you already use, including outside the classroom.' },
  { t: 'Work style', d: 'How you learn, handle difficulty, and prefer to work.' },
  { t: 'Talents', d: 'Things you have already done outside class.' },
  { t: 'Preferences', d: 'What you want from the next few years.' },
  { t: 'Readiness', d: 'How ready you feel to choose, and where you want support.' }
];

const firstSteps = [
  {
    icon: UserPlusIcon,
    title: 'Create a student account',
    body: 'Registration is open to Grade 6 to Grade 9 students. Results and progress are saved so you can return to them.',
    to: '/register',
    cta: 'Register'
  },
  {
    icon: ClipboardListIcon,
    title: 'Take the assessment',
    body: 'About twenty questions, nothing timed, no right answers. You can pause at any question and continue later.',
    to: '/how-it-works',
    cta: 'See the questions'
  },
  {
    icon: CompassIcon,
    title: 'Review your results',
    body: 'Read the ranked strands, the reasoning, and the college and career directions each one can lead toward.',
    to: '/strands',
    cta: 'Browse strands first'
  }
];

export function GetStarted() {
  return (
    <div className="mx-auto max-w-content px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="sp-eyebrow">Get started</p>
        <h1 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[42px]">
          Ready to see what may fit you?
        </h1>
        <p className="mt-5 text-[16.5px] leading-relaxed text-muted">
          About twenty questions, and a set of matches you can talk through with someone you trust. There is no score,
          no ranking, and nothing is timed.
        </p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {firstSteps.map(({ icon: Icon, title, body, to, cta }) => (
          <div key={title} className="sp-card sp-card-interactive flex flex-col p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-soft text-brand-dark">
              <Icon className="h-4.5 w-4.5" aria-hidden />
            </span>
            <h2 className="mt-3 text-[15px] font-semibold text-ink">{title}</h2>
            <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-muted">{body}</p>
            <div className="mt-4">
              <Button to={to} size="sm" variant="secondary">
                {cta}
                <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <section className="mt-10 grid gap-8 lg:grid-cols-[1fr_1fr]">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">Five steps, in order</h2>
          <ol className="mt-4 space-y-3">
            {steps.map((step) => (
              <li key={step.number} className="flex gap-3 rounded-lg border border-line bg-surface p-4">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[12px] font-semibold tabular-nums text-brand-dark">
                  {step.number}
                </span>
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">{step.title}</p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">What the assessment asks</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            About twenty questions across six areas. Most are simple selections; a few ask how much a statement sounds
            like you.
          </p>
          <dl className="mt-4 divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
            {areas.map((row) => (
              <div key={row.t} className="px-4 py-3">
                <dt className="text-[13.5px] font-semibold text-ink">{row.t}</dt>
                <dd className="mt-0.5 text-[12.5px] text-muted">{row.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mt-9 flex flex-wrap gap-3">
        <Button to="/register" size="lg">
          Create a student account
          <ArrowRightIcon className="h-[18px] w-[18px]" aria-hidden />
        </Button>
        <Button to="/login" variant="secondary" size="lg">
          Sign in
        </Button>
      </div>
    </div>
  );
}
