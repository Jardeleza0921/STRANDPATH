import React from 'react';
import { ArrowRightIcon } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { GuidanceNote } from '../components/ui/GuidanceNote';
import { SystemInfo } from '../components/site/SystemInfo';
import { steps } from '../data/steps';

export function HowItWorks() {
  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto max-w-content px-6 py-20">
          <p className="text-[13px] font-medium text-brand">How it works</p>
          <h1 className="mt-3 max-w-2xl text-[44px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
            From self-reflection to a direction worth exploring.
          </h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-muted">
            StrandPath moves in one direction, step by step. Your answers are scored descriptively — never graded —
            and saved so you can revisit them, compare attempts, and build a development plan.
          </p>
        </div>
      </section>

      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-content px-6 py-20">
          <ol className="space-y-px overflow-hidden rounded-lg border border-line bg-line">
            {steps.map((s) =>
            <li key={s.number} className="grid gap-6 bg-surface p-8 md:grid-cols-[80px_1fr_1.2fr] md:items-start">
                <span
                className="flex h-12 w-12 items-center justify-center rounded-md bg-brand-soft text-[15px] font-semibold tabular-nums text-brand"
                aria-hidden="true">
                
                  {s.number}
                </span>
                <div>
                  <h2 className="text-[19px] font-semibold leading-snug tracking-[-0.015em] text-ink">{s.title}</h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.description}</p>
                </div>
                <p className="text-[15px] leading-relaxed text-muted md:border-l md:border-line md:pl-8">
                  {s.detail}
                </p>
              </li>
            )}
          </ol>
        </div>
      </section>

      <section className="border-b border-line">
        <div className="mx-auto grid max-w-content gap-12 px-6 py-20 lg:grid-cols-2">
          <div>
            <h2 className="text-[30px] font-semibold leading-tight tracking-[-0.025em] text-ink">
              What the assessment asks
            </h2>
            <p className="mt-4 text-[16px] leading-relaxed text-muted">
              About twenty questions across six areas. Most are simple selections; a few ask how much a statement
              sounds like you. There are no right answers and nothing is timed.
            </p>
            <div className="mt-8">
              <GuidanceNote />
            </div>
          </div>

          <dl className="grid gap-px self-start overflow-hidden rounded-lg border border-line bg-line">
            {[
            { t: 'Interests', d: 'Activities, subjects, and topics you are drawn to.' },
            { t: 'Strengths', d: 'Skills you already use, including outside the classroom.' },
            { t: 'Work style', d: 'How you learn, handle difficulty, and prefer to work.' },
            { t: 'Talents', d: 'Things you have already done outside class.' },
            { t: 'Preferences', d: 'What you want from the next few years.' },
            { t: 'Readiness', d: 'How ready you feel to choose, and where you want support.' }].
            map((row) =>
            <div key={row.t} className="bg-surface px-6 py-5">
                <dt className="text-[15px] font-semibold text-ink">{row.t}</dt>
                <dd className="mt-1 text-[14px] text-muted">{row.d}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-content px-6 py-20">
          <div className="max-w-2xl">
            <p className="sp-eyebrow">System information</p>
            <h2 className="mt-2.5 text-[30px] font-semibold leading-tight tracking-[-0.025em] text-ink">
              Validation, algorithm and assessment — in plain language.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              Three short explanations of how STRANDPATH checks answers, turns them into strand matches, and reports
              the result. Open a card to read the detail.
            </p>
          </div>
          <div className="mt-6">
            <SystemInfo />
          </div>
        </div>
      </section>

      <section className="bg-surface">
        <div className="mx-auto flex max-w-content flex-col items-start gap-6 px-6 py-16 md:flex-row md:items-center md:justify-between">
          <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-ink">Start when you are ready.</h2>
          <Button to="/register" size="lg">
            Create a student account
            <ArrowRightIcon className="h-[18px] w-[18px]" aria-hidden="true" />
          </Button>
        </div>
      </section>
    </>);

}