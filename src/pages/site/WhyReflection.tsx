import React from 'react';
import { ArrowRightIcon } from 'lucide-react';
import { Button } from '../../components/ui/Button';

const questions = [
  { q: 'Who am I?', a: 'How you learn, work, and handle difficulty.' },
  { q: 'What am I good at?', a: 'Skills you already use, in and out of class.' },
  { q: 'What interests me?', a: 'Subjects and activities you return to.' },
  { q: 'Which strands may fit me?', a: 'Matches, with the reasoning shown.' },
  { q: 'What pathways can I explore?', a: 'College fields and career areas to look into.' }
];

export function WhyReflection() {
  return (
    <div className="mx-auto max-w-content px-4 pb-16 pt-10 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="sp-eyebrow">Why self-reflection matters</p>
          <h1 className="mt-3 max-w-xl text-[34px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[42px]">
            Most students are asked to choose before they are asked to reflect.
          </h1>
          <p className="mt-5 text-[16.5px] leading-relaxed text-muted">
            Strands are often picked based on what friends chose, what parents suggest, or what seems safest. Those
            inputs matter — but they work better once a student can describe what they enjoy and what they are good at
            in their own words.
          </p>
          <p className="mt-4 text-[16.5px] leading-relaxed text-muted">
            StrandPath is built around that reflection. The result is not a verdict; it is vocabulary a student can
            bring into a conversation with a teacher, counsellor, or parent.
          </p>
        </div>

        <div className="divide-y divide-line self-start overflow-hidden rounded-xl border border-line bg-surface">
          {questions.map((row, index) => (
            <div key={row.q} className="px-5 py-4">
              <div className="flex items-baseline gap-3">
                <span className="text-[11px] font-semibold tabular-nums text-faint">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">{row.q}</p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{row.a}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <section className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          {
            title: 'Reflection before selection',
            body: 'A structured fifteen-minute reflection gives a student language for a decision they are already being asked to make.'
          },
          {
            title: 'Evidence you can discuss',
            body: 'Ranked strands come with the answers behind them, so the result can be questioned rather than simply accepted.'
          },
          {
            title: 'Pressure stays human',
            body: 'Family, cost, and school offerings are real constraints. StrandPath names them instead of pretending the decision is purely personal.'
          }
        ].map((card) => (
          <div key={card.title} className="sp-card p-5">
            <h2 className="text-[14.5px] font-semibold text-ink">{card.title}</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{card.body}</p>
          </div>
        ))}
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button to="/philosophy" size="lg">
          Read the guidance philosophy
          <ArrowRightIcon className="h-[18px] w-[18px]" aria-hidden />
        </Button>
        <Button to="/register" variant="secondary" size="lg">
          Start reflecting
        </Button>
      </div>
    </div>
  );
}
