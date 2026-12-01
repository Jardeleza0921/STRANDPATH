import React from 'react';
import { ArrowRightIcon, BookOpenIcon, CompassIcon, LayersIcon, RouteIcon } from 'lucide-react';
import { Button } from '../../components/ui/Button';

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

export function WhatIsStrandPath() {
  return (
    <div className="mx-auto max-w-content px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="sp-eyebrow">What is StrandPath?</p>
        <h1 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[42px]">
          A guided way to think through the strand decision.
        </h1>
        <p className="mt-5 text-[17px] leading-relaxed text-ink">
          Preparing for a Senior High School strand is one of the first big decisions a student makes about their
          future, and it is often made quickly, with limited information. StrandPath slows that moment down.
        </p>
        <p className="mt-4 text-[15.5px] leading-relaxed text-muted">
          Students answer a short set of questions about what they enjoy, what they are good at, and how they prefer to
          work. StrandPath then shows which strands connect to those answers, explains why, and opens up the college
          fields and career areas each one can lead toward.
        </p>
      </div>

      <div className="mt-8 rounded-lg border border-brand-edge bg-brand-soft px-5 py-4">
        <div className="flex items-start gap-2.5">
          <BookOpenIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-dark" aria-hidden />
          <p className="text-[13px] leading-relaxed text-ink">
            StrandPath offers guidance, not decisions. You always make the final choice.
          </p>
        </div>
      </div>

      <dl className="mt-8 grid gap-4 md:grid-cols-3">
        {pillars.map(({ icon: Icon, title, body }) => (
          <div key={title} className="sp-card p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-soft text-brand-dark">
              <Icon className="h-4.5 w-4.5" aria-hidden />
            </span>
            <dt className="mt-3 text-[15px] font-semibold text-ink">{title}</dt>
            <dd className="mt-1.5 text-[13px] leading-relaxed text-muted">{body}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <section className="sp-card p-6">
          <h2 className="text-[17px] font-semibold text-ink">What StrandPath does</h2>
          <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-muted">
            <li>Asks about interests, strengths, work style, and readiness.</li>
            <li>Ranks the strands that connect to your answers, and explains the reasoning.</li>
            <li>Shows college fields and career areas each strand can lead toward.</li>
            <li>Turns a chosen strand into an improvement programme with short activities.</li>
          </ul>
        </section>
        <section className="sp-card p-6">
          <h2 className="text-[17px] font-semibold text-ink">What StrandPath does not do</h2>
          <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-muted">
            <li>It does not grade, rank, or predict your success.</li>
            <li>It does not decide your strand for you.</li>
            <li>It does not replace a conversation with a teacher or counsellor.</li>
            <li>It does not claim to be a validated psychological test.</li>
          </ul>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button to="/how-it-works" size="lg">
          See how it works
          <ArrowRightIcon className="h-[18px] w-[18px]" aria-hidden />
        </Button>
        <Button to="/register" variant="secondary" size="lg">
          Create a student account
        </Button>
      </div>
    </div>
  );
}
