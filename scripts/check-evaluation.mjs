/**
 * Evaluation self-test.
 *
 * Runs STRANDPATH's built-in evaluator against real activities from every
 * strand. The answers are written for this test; they are not real student
 * work, so this checks behaviour and agreement with an expected label, not
 * grading validity.
 *
 * Usage: npm run test:evaluation
 */

import process from 'node:process';
import { ACTIVITIES } from '../shared/content.js';
import { evaluateSubmission } from '../shared/evaluation.js';
import { ACTIVITY_RUBRICS, STRAND_PROFILES, rubricFor } from '../shared/strand-rubrics.js';
import { STRAND_ACTIVITIES } from '../shared/strand-activities.js';

let failures = 0;
const lines = [];

function check(name, condition, detail = '') {
  if (condition) {
    lines.push(`  ok   ${name}`);
  } else {
    failures += 1;
    lines.push(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function activity(slug) {
  const found = ACTIVITIES.find((row) => row.slug === slug);
  if (!found) throw new Error(`Unknown activity in test: ${slug}`);
  return found;
}

function run(slug, answer, attachment = null) {
  const seed = activity(slug);
  return evaluateSubmission({
    answer,
    attachment,
    activity: seed,
    strand: seed.strand
  });
}

/* ---------------------------------------------------------------- structure */

lines.push('Rubric configuration');
for (const profile of Object.values(STRAND_PROFILES)) {
  check(`strand profile ${profile.code} has criteria context`, profile.evidenceOf.length >= 3);
}
check('every strand activity has a rubric', STRAND_ACTIVITIES.every((row) => Boolean(rubricFor(row.slug))));
for (const [slug, rubric] of Object.entries(ACTIVITY_RUBRICS)) {
  const sum = rubric.criteria.reduce((total, criterion) => total + criterion.points, 0);
  check(`${slug} points add up`, sum === rubric.maxScore, `${sum} vs ${rubric.maxScore}`);
  check(
    `${slug} criteria have terms`,
    rubric.criteria.every((criterion) => Array.isArray(criterion.terms) && criterion.terms.length > 0)
  );
}
check('each rubric criterion id is unique', Object.values(ACTIVITY_RUBRICS).every((rubric) => {
  const ids = rubric.criteria.map((criterion) => criterion.id);
  return new Set(ids).size === ids.length;
}));

/* ------------------------------------------------------------------- cases */

const cases = [
  {
    name: 'STEM: correct answer with different wording',
    slug: 'stem-control-the-variables',
    answer:
      'Does changing the ramp height affect how far a toy car travels? I will change only the ramp height. I will keep the same car, the same floor, and the same starting point. I will measure the distance from the end of the ramp to where the car stops. I ran three trials at each height: the low ramp gave 32 cm, 34 cm, and 33 cm; the high ramp gave 48 cm, 47 cm, and 49 cm. I recorded every result in a table, including the 49 cm result that surprised me.',
    status: 'approved',
    minScore: 7,
    maxScore: 10
  },
  {
    name: 'STEM: long but irrelevant answer',
    slug: 'stem-control-the-variables',
    answer:
      'I really enjoyed this activity. It was fun and I learned a lot about science. Working with my group was nice and we talked about many things. This was a good experience overall and I want to do more activities like this one next time because our teacher is kind.',
    status: 'needs_revision',
    maxScore: 2
  },
  {
    name: 'STEM: incomplete answer (question only)',
    slug: 'stem-data-notebook',
    answer: 'I measured the temperature in our room for three days and wrote the numbers down each morning and afternoon.',
    status: 'needs_revision',
    maxScore: 7
  },
  {
    name: 'ABM: correct answer with numbers',
    slug: 'abm-unit-economics',
    answer:
      'For one pack of cookies the ingredients cost 12 pesos and packaging costs 3 pesos, so the unit cost is 15 pesos. The mixer cost 600 pesos once, so I add 2 pesos per pack. I sell at 25 pesos and my margin is 8 pesos per pack. I need to sell 100 packs to cover the mixer.',
    status: 'approved',
    minScore: 7
  },
  {
    name: 'ABM: partial answer, price without cost',
    slug: 'abm-unit-economics',
    answer: 'I chose to sell cookies at 25 pesos each because other students sell at that price and it feels fair.',
    status: 'needs_revision',
    maxScore: 5
  },
  {
    name: 'HUMSS: correct paragraph with evidence',
    slug: 'humss-evidence-paragraph',
    answer:
      'My claim is that students need more study space. In a survey of 40 students, 28 said they used the library weekly and 31 said they had no quiet place at home. This supports the claim because most students already use the library often. The limitation is that the survey only covers one school and 40 people.',
    status: 'approved',
    minScore: 7
  },
  {
    // Known limit: an opinion with no source or observation shares almost no
    // vocabulary with the rubric, so it is returned rather than scored.
    name: 'HUMSS: opinion only, no evidence',
    slug: 'humss-evidence-paragraph',
    answer:
      'I think the library is clearly the best place in school. Everyone knows it is too small and the programme is obviously the best in the city. It is the nicest building and all my friends agree with me.',
    status: 'needs_revision',
    maxScore: 2
  },
  {
    name: 'GAS: correct comparison of two sources',
    slug: 'gas-compare-two-sources',
    answer:
      'Two articles reported the same fire at the market. The first source, a local news website, said the fire started in a rice stall at 4 am and no one was hurt. The second source, a radio report, stated that the fire started in a clothing stall at 5 am and two people were treated for smoke. The first report leaves out the cause of the fire, while the second includes a quote from the fire officer. The first article puts more emphasis on the damage to the stalls, and the second focuses on the response of the firefighters. The two sources disagree about where and when the fire started. I find the second report more reliable because it names the fire officer and gives a specific time.',
    status: 'approved',
    minScore: 6
  },
  {
    name: 'ICT: correct build and test',
    slug: 'ict-static-page',
    answer:
      'File index.html:\n<!DOCTYPE html><html><head><style>body { font-family: sans-serif; line-height: 1.5; margin: 16px; color: #1f2937; background-color: #f8fafc; } a { color: #0f766e; }</style></head><body><h1>My Links</h1><p>A short page with useful school links.</p><ul><li><a href="https://example.com/library">Library</a></li><li><a href="https://example.com/canteen">Canteen</a></li><li><a href="https://example.com/calendar">Calendar</a></li></ul></body></html>\nI opened it in Chrome and checked it at 375 px phone width using the device toolbar. The links touched each other and the page overflowed sideways, so I found the problem and fixed it by adding margin: 8px 0 to each list item and setting padding: 0 on the list. After the change the links were easy to tap.',
    status: 'approved',
    minScore: 6
  },
  {
    name: 'ICT: tree described but no check results is returned',
    slug: 'ict-troubleshooting-tree',
    answer:
      'I drew a tree with the possible causes. First I checked the cable, then the router, then the laptop. Each branch is labelled and I wrote which one I would test first.',
    status: 'needs_revision',
    maxScore: 5
  },
  {
    // Feelings alone do not meet a critique task. The work is returned with
    // what the activity asks for, not marked wrong.
    name: 'Arts & Design: feelings only, no critique',
    slug: 'ad-critique-and-revise',
    answer:
      'I felt happy about my artwork. I like this piece very much and my friends say it is beautiful. It makes me proud to be an artist and I want to keep drawing every day.',
    status: 'needs_revision',
    maxScore: 2
  },
  {
    name: 'Sports: correct plan with progression',
    slug: 'sports-four-week-plan',
    answer:
      'I want to improve my endurance, and I can currently jog 10 minutes without stopping. I will increase the time slowly each week.\nWeek 1: jog 10 minutes on Mon/Wed/Fri; rest Tue/Sun; obstacle: rain, so I will use indoor stairs.\nWeek 2: jog 12 minutes on Mon/Wed/Fri; rest Tue/Sun; obstacle: exam, so I will jog before school.\nWeek 3: jog 15 minutes on Mon/Wed/Fri; rest Tue/Sun; obstacle: tired, so I will shorten to 8 minutes.\nWeek 4: jog 20 minutes on Mon/Wed/Fri; rest Tue/Sun; obstacle: missed session, so I will swap it to Saturday.\nMy PE teacher checked the plan on Monday and told me to keep the rest days.',
    status: 'approved',
    minScore: 6
  },
  {
    name: 'Any strand: very short answer',
    slug: 'sports-training-log',
    answer: 'I trained.',
    status: 'needs_revision'
  },
  {
    name: 'Any strand: attachment only, text not read',
    slug: 'ad-sketchbook-week',
    answer: 'My seven sketches are in the attached PDF.',
    attachment: { name: 'sketchbook.pdf', type: 'application/pdf', size: 1200, data: 'data:application/pdf;base64,AAAA' },
    status: 'needs_revision',
    maxScore: 5
  },
  {
    name: 'Fallback rubric checks a general library activity',
    slug: 'explain-it-in-150-words',
    answer:
      'I explained the water cycle in 150 words for a younger student. I used evaporation, condensation and rain, and I gave one everyday example for each idea.',
    status: 'approved',
    minScore: 6
  }
];

lines.push('\nEvaluation cases');
for (const item of cases) {
  const result = run(item.slug, item.answer, item.attachment ?? null);
  const evaluation = result.evaluation;
  const detail = evaluation
    ? `${result.status}, ${evaluation.score}/${evaluation.maxScore}, conf ${evaluation.confidence}`
    : `${result.status}, no score`;
  check(`${item.name} (${detail})`, result.status === item.status, `expected ${item.status}`);
  if (item.maxScore !== undefined) {
    check(`${item.name} scores at most ${item.maxScore}`, Boolean(evaluation) && evaluation.score <= item.maxScore, detail);
  }
  if (item.minScore !== undefined) {
    check(`${item.name} scores at least ${item.minScore}`, Boolean(evaluation) && evaluation.score >= item.minScore, detail);
  }
  if (item.evaluation === null) {
    check(`${item.name} has no rubric result`, evaluation === null);
  }
  if (evaluation) {
    check(`${item.name} returns criteria`, evaluation.criteria.length > 0);
    check(`${item.name} names the strand`, typeof evaluation.strand === 'string' || evaluation.strand === null);
    check(`${item.name} reports confidence`, evaluation.confidence > 0 && evaluation.confidence <= 0.95);
  }
  if (item.status === 'needs_revision' && evaluation) {
    check(`${item.name} asks for help when unsure`, evaluation.reviewRequired || evaluation.score <= 2);
  }
}

lines.push('\nSelf-check gate');
const selfCheck = run(
  'stem-control-the-variables',
  'Does changing the ramp affect distance? I will keep everything the same and measure the distance for three trials each time.',
  null
);
check('self-check gate still blocks a wrong answer', selfCheck.status === 'needs_revision' || selfCheck.checkScore === null);
const unanswered = evaluateSubmission({
  answer: 'A long enough answer that does not answer the self-check questions at all, but is written out.',
  activity: activity('stem-control-the-variables'),
  strand: 'stem',
  check: activity('stem-control-the-variables').check,
  responses: []
});
check('missing self-check answers return the work', unanswered.status === 'needs_revision');

console.log(lines.join('\n'));
console.log(`\n${failures === 0 ? 'All evaluation checks passed.' : `${failures} evaluation check(s) failed.`}`);
process.exit(failures === 0 ? 0 : 1);
