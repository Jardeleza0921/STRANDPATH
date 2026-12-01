import React from 'react';
import { ChevronDownIcon } from 'lucide-react';

const topics = [
  {
    id: 'validation',
    title: 'Validation — how answers are checked',
    lead: 'Every answer is checked before anything is scored.',
    points: [
      'Each answer must be a choice that belongs to its question. Unknown choices are rejected.',
      'Single-choice questions accept one answer; multiple-choice questions respect their stated maximum.',
      'A submission is blocked until every question has an answer, and the response names the questions still missing.',
      'Answers save as you go and stay attached to the questionnaire version and algorithm version they were scored with, so a past result can always be reproduced.'
    ]
  },
  {
    id: 'algorithm',
    title: 'Algorithm — how a strand match is calculated',
    lead: 'The recommendation is arithmetic, not a prediction.',
    points: [
      'Each answer choice contributes points (0–3) to one or more dimensions, such as interests or work style.',
      'A dimension score compares the points you selected with the highest total that questionnaire allows for that dimension, giving a percentage.',
      'Each strand has a published weight for those dimensions. Your strand score is the weighted average of your dimension percentages, shown on a 0–100 alignment index.',
      'Bands are fixed in advance: 60 and above is strong alignment, 48–59.9 good, 38–47.9 some, and below 38 is worth exploring. It is an alignment index, never a probability or a prediction of success.',
      'Only submitted answers are used. There is no randomness, no AI guesswork and no hard-coded outcome for any student.'
    ]
  },
  {
    id: 'assessment',
    title: 'Assessment — what you answer and what comes back',
    lead: 'Twenty untimed questions across six areas of self-description.',
    points: [
      'Questions cover interests, strengths, work style, talents, preferences, and readiness to choose.',
      'Results include a percentage for every scored dimension, every strand ranked with a written reason, your strengths (60% and above) and the areas still developing (45% and below).',
      'The post-assessment repeats the same questionnaire and compares dimension percentages with your baseline. Differences show how your answers changed; they do not prove that a programme caused the change.',
      'STRANDPATH does not grade, rank or diagnose students. Every result is guidance you can question with a teacher, counsellor or family member.'
    ]
  }
];

/** Plain-language explanation of validation, the algorithm and the assessment. */
export function SystemInfo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? 'space-y-3' : 'grid gap-4 lg:grid-cols-3 lg:items-start'}>
      {topics.map((topic) => (
        <details
          key={topic.id}
          className="group sp-card p-5 open:border-brand-edge"
          {...(topic.id === 'validation' ? { open: !compact } : {})}
        >
          <summary className="flex cursor-pointer list-none items-start justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0">
              <span className="block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-brand">
                {topic.id}
              </span>
              <span className="mt-1 block text-[14.5px] font-semibold leading-snug text-ink">{topic.title}</span>
              <span className="mt-1 block text-[12.5px] leading-relaxed text-muted">{topic.lead}</span>
            </span>
            <ChevronDownIcon
              className="mt-1 h-4 w-4 shrink-0 text-faint transition-transform duration-150 group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <ul className="mt-3 space-y-2 border-t border-line pt-3">
            {topic.points.map((point) => (
              <li key={point} className="flex gap-2 text-[12.5px] leading-relaxed text-muted">
                <span aria-hidden className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}
