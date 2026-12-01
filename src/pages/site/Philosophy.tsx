import React from 'react';
import { ArrowRightIcon } from 'lucide-react';
import { Button } from '../../components/ui/Button';

const principles = [
  {
    title: 'Guidance over prediction',
    body: 'StrandPath describes connections between what a student selected and what a strand involves. It does not forecast success, aptitude, or income.'
  },
  {
    title: 'Explanation over scoring',
    body: 'Every match is accompanied by the reasoning behind it, so a student can judge whether it actually reflects them.'
  },
  {
    title: 'Language over labels',
    body: 'The goal is to give students words for their own strengths and interests — words they can use in a real conversation.'
  },
  {
    title: 'Context over certainty',
    body: 'Results include things to consider: school offerings, costs, requirements, and the people whose advice matters.'
  }
];

export function Philosophy() {
  return (
    <div className="mx-auto max-w-content px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      <section className="sp-hero p-7 sm:p-10">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--hero-accent)]">
          How guidance works here
        </p>
        <h1 className="mt-3 max-w-2xl text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-panel-ink sm:text-[42px]">
          StrandPath doesn’t choose a student’s future for them.
        </h1>
        <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-panel-muted">
          It helps them understand their options and find a direction worth exploring. Results are always phrased as
          guidance, never as instruction.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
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
      </section>

      <section className="mt-8">
        <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-ink">Our guidance principles</h2>
        <dl className="mt-5 grid gap-4 md:grid-cols-2">
          {principles.map((principle) => (
            <div key={principle.title} className="sp-card p-6">
              <dt className="text-[16px] font-semibold tracking-[-0.01em] text-ink">{principle.title}</dt>
              <dd className="mt-2 text-[13.5px] leading-relaxed text-muted">{principle.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="sp-card mt-8 p-6">
        <h2 className="text-[16px] font-semibold text-ink">Where guidance stops</h2>
        <p className="mt-2 max-w-3xl text-[13.5px] leading-relaxed text-muted">
          StrandPath cannot tell you what your school will offer next year, what a college will require, or which
          strand will make you happy. It gives you a starting point and the vocabulary to ask better questions of the
          people who can answer them.
        </p>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button to="/methodology" size="lg">
          Read the methodology
          <ArrowRightIcon className="h-[18px] w-[18px]" aria-hidden />
        </Button>
        <Button to="/strands" variant="secondary" size="lg">
          Browse the strands
        </Button>
      </div>
    </div>
  );
}
