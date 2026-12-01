import React from 'react';
import { ArrowRightIcon, ClipboardListIcon, CompassIcon, SparklesIcon, TrendingUpIcon } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { PathPreview } from '../components/site/PathPreview';

const capabilities = [
  {
    icon: ClipboardListIcon,
    title: 'Pre-assessment',
    body: 'A short, untimed reflection on how you learn, what you enjoy, and the skills you already use — before any strand is mentioned.'
  },
  {
    icon: CompassIcon,
    title: 'Strand recommendations',
    body: 'See which strands connect to your answers, how strong each match is, and the reasoning behind it.'
  },
  {
    icon: SparklesIcon,
    title: 'Personalized strand assistance',
    body: 'Understand what a strand actually involves, where it can lead, and which questions are worth asking your guidance counsellor.'
  },
  {
    icon: TrendingUpIcon,
    title: 'Post-assessment guidance',
    body: 'After your results, see what is worth strengthening next and how each strand opens a different set of pathways.'
  }
];

export function Landing() {
  return (
    <div className="mx-auto max-w-content px-4 pb-14 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="sp-hero mt-6 p-6 sm:p-10 lg:p-12">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11.5px] font-medium text-panel-ink">
              <SparklesIcon className="h-3.5 w-3.5" aria-hidden />
              For Grade 6 to Grade 9 students
            </span>

            <h1 className="mt-5 text-[36px] font-semibold leading-[1.06] tracking-[-0.035em] text-panel-ink sm:text-[44px] xl:text-[50px]">
              Discover Your Strengths.
              <br />
              <span className="text-[color:var(--hero-accent)]">Explore Your Future.</span>
            </h1>

            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-panel-muted sm:text-[17px]">
              STRANDPATH is a student guidance system. It helps Senior High School students understand their strengths,
              interests, and skills, then connects that picture to the strands and educational pathways worth
              exploring.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button to="/register" size="lg">
                Get started
                <ArrowRightIcon className="h-[18px] w-[18px]" aria-hidden="true" />
              </Button>
              <Button to="/login" variant="secondary" size="lg">
                Sign in
              </Button>
            </div>

            <p className="mt-6 text-[12.5px] text-panel-muted">
              Free to use. No score, no ranking, and no answer is treated as final.
            </p>
          </div>

          <div className="sp-card p-5 sm:p-6">
            <PathPreview />
          </div>
        </div>
      </section>

      {/* About */}
      <section className="mt-6 grid gap-8 lg:mt-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
        <div>
          <p className="sp-eyebrow">About STRANDPATH</p>
          <h2 className="mt-2.5 text-[27px] font-semibold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[32px]">
            A clearer picture before a big decision.
          </h2>
        </div>
        <div className="space-y-4 text-[14.5px] leading-relaxed text-muted">
          <p>
            Choosing a Senior High School strand is usually the first major educational decision a student makes. Too
            often it is made quickly: a strand is picked because a friend picked it, because a parent suggested it, or
            because one subject felt easier than another.
          </p>
          <p>
            STRANDPATH gives that decision a structure. It starts with self-reflection, turns your answers into strand
            matches with visible reasoning, and then shows where each of those strands can lead.
          </p>
          <p className="rounded-lg border border-line bg-surface2/40 px-4 py-3 text-[13.5px] text-ink">
            It does not measure intelligence, rank students, or predict a career. It helps you describe what you are
            like, so a choice can be discussed rather than guessed.
          </p>
        </div>
      </section>

      {/* How STRANDPATH helps */}
      <section className="mt-10 lg:mt-14">
        <div className="max-w-2xl">
          <p className="sp-eyebrow">How STRANDPATH helps</p>
          <h2 className="mt-2.5 text-[27px] font-semibold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[32px]">
            Four parts, one continuous process.
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
            Each part builds on the one before it, from first reflection to the options you can act on.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {capabilities.map(({ icon: Icon, title, body }) => (
            <article key={title} className="sp-card p-6">
              <span
                aria-hidden
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-brand-edge bg-brand-soft text-brand-dark"
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <h3 className="mt-4 text-[15.5px] font-semibold tracking-[-0.01em] text-ink">{title}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Our purpose */}
      <section className="sp-card mt-10 p-6 sm:p-9 lg:mt-14">
        <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-12">
          <div>
            <p className="sp-eyebrow">Our purpose</p>
            <h2 className="mt-2.5 text-[27px] font-semibold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[32px]">
              Guidance, not a verdict.
            </h2>
          </div>
          <div className="space-y-4 text-[14.5px] leading-relaxed text-muted">
            <p>
              STRANDPATH exists to help students make informed educational decisions through self-assessment and
              guidance. Everything it shows is an explanation you can question, not an instruction to follow.
            </p>
            <p className="border-l-2 border-brand pl-4 text-[14px] text-ink">
              Recommendations guide students; they do not decide for them. The choice stays with the student, their
              family, and their school.
            </p>
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section className="sp-hero mt-10 p-6 sm:p-9 lg:mt-14">
        <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h2 className="text-[27px] font-semibold leading-tight tracking-[-0.03em] text-panel-ink sm:text-[32px]">
              Start with a clearer picture of yourself.
            </h2>
            <p className="mt-2.5 text-[14.5px] leading-relaxed text-panel-muted">
              About twenty questions, and a set of matches you can talk through with someone you trust.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button to="/register" size="lg">
              Get started
              <ArrowRightIcon className="h-[18px] w-[18px]" aria-hidden="true" />
            </Button>
            <Button to="/login" variant="secondary" size="lg">
              Sign in
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
