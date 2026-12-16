/**
 * Complete evaluation audit for all 31 strand activities.
 *
 * Every activity is tested with its own realistic submissions:
 * random text, long irrelevant text, relevant but incorrect work, incomplete
 * work, partial work, two different correct wordings, ambiguous work and a
 * keyword-stuffing attack. The script checks the result and writes the coverage
 * report to docs/evaluation-coverage-report.md.
 *
 * Usage: npm run test:evaluation
 */

import process from 'node:process';
import { writeFileSync } from 'node:fs';
import { STRAND_ACTIVITIES } from '../shared/strand-activities.js';
import { ACTIVITY_RUBRICS, rubricFor } from '../shared/strand-rubrics.js';
import { evaluateSubmission } from '../shared/evaluation.js';
import { artifactReviewFor, criterionRuleFor } from '../shared/activity-rules.js';
import stem from './evaluation-fixtures/stem.mjs';
import abm from './evaluation-fixtures/abm.mjs';
import humss from './evaluation-fixtures/humss.mjs';
import gas from './evaluation-fixtures/gas.mjs';
import ict from './evaluation-fixtures/ict.mjs';
import arts from './evaluation-fixtures/arts-design.mjs';
import sports from './evaluation-fixtures/sports.mjs';

const FIXTURES = { ...stem, ...abm, ...humss, ...gas, ...ict, ...arts, ...sports };
const STRAND_ORDER = ['stem', 'abm', 'humss', 'gas', 'ict', 'arts-design', 'sports'];

const DEFECT_NOTES = {
  'stem-control-the-variables': 'Keyword list could earn full marks; now needs a question, changed/kept/measured variables, three trials and numeric results.',
  'stem-model-a-real-system': 'A drawn system diagram cannot be inspected from text; now needs labelled parts, labelled flows, a prediction and a limitation, and a diagram requires teacher review.',
  'stem-data-notebook': 'Any number could satisfy measurement checks; now needs 15 dated values with units, average/lowest/highest and a real limitation.',
  'stem-calibrate-and-check': 'Three readings and differences could be asserted without values; now needs a known reference, three readings and calculated gaps, with arithmetic errors rejected.',
  'abm-unit-economics': 'Price and margin terms could pass without numbers; now needs unit costs, a one-time cost share, price and margin, break-even and correct arithmetic.',
  'abm-bookkeeping-week': 'Balance and reason words could pass without a record; now needs five dated entries, running balances, cash reconciliation and a reason.',
  'abm-one-page-pitch': 'A generic problem statement could pass; now needs a named customer group, a concrete solution, numeric evidence and an opportunity number.',
  'abm-decision-criteria': 'Criteria names alone could pass; now needs four weighted criteria, two scored options and a justification against instinct.',
  'humss-community-listening': 'Mentioning three people could pass; now needs three distinct roles, open questions, no steering, separate summaries and one shared finding.',
  'humss-evidence-paragraph': 'Opinion with source words could pass; now needs a claim, numeric source evidence, an explanation of the link and a real limitation.',
  'humss-source-check': 'Trust and source terms could pass; now needs author, publisher, date, beneficiary, a checked claim and a reasoned trust judgement.',
  'humss-place-story': 'The old rubric rewarded telling the reader why the place matters; now needs sound, smell, a specific object, about 250 words, a reader response and a revision.',
  'humss-study-commitment': 'Days and reasons could be named without a log; now needs a timed habit, four dated log entries, a real reason and a concrete schedule change.',
  'gas-explain-a-system': 'Keyword mentions could pass as an explanation; now needs a real concept, a substantial Grade 6 explanation with examples, three replaced terms and a recorded question.',
  'gas-role-interviews': 'Role words could pass; now needs two distinct roles, separate accounts, multiple differences with an explanation and no steering.',
  'gas-compare-two-sources': 'Naming two sources could pass; now needs both accounts, omissions and emphasis, a factual disagreement and a reasoned reliability judgement.',
  'gas-four-week-experiment': 'Four weekly values could be claimed; now needs one habit, a weekly measure, four measured weeks including a bad week, and a review from the record.',
  'gas-field-observation': 'Observation and inference words could pass; now needs timestamped observations, a real system, three labelled inferences and a measurement plan.',
  'ict-static-page': 'A narrative description of a page could pass without a page; now needs actual HTML and CSS evidence, a phone-width check and a specific problem and fix.',
  'ict-troubleshooting-tree': 'Tree words could pass without checks; now needs a branch structure, cheapest-first reason, three real check results and the next branch with a reason.',
  'ict-request-trace': 'Network words could pass; now needs five real request rows with methods, status codes and sizes, slowest/largest values and an explanation using them.',
  'ict-inventory-sheet': 'Naming formulas and items could pass; now needs ten item rows, real formulas and SUM, conditional formatting and a quantity-change check, with arithmetic errors rejected.',
  'ict-usability-check': 'A change could be claimed without observation; now needs a real task, observed hesitation or misclick, no help, and a concrete sketch change with a reason. The sketch needs teacher review.',
  'ad-sketchbook-week': 'Seven days could be claimed without dates; now needs seven dated labelled pieces, short unerased sessions and one chosen piece with a reason. The artwork needs teacher review.',
  'ad-critique-and-revise': 'Critique words could pass; now needs before/after records, specific questions to two people, one deliberate change and a two-sentence note. The artwork needs teacher review.',
  'ad-work-caption': 'Caption terms and length could pass without a caption; now needs materials and process, a proud decision, a specific change, near 100 words and a revision.',
  'ad-tool-drill': 'Five exercises could be counted without settings; now needs a tool and setting, five labelled exercises with values and three settings to reuse with a reason. The results need teacher review.',
  'sports-training-log': 'A week could be claimed without daily data; now needs seven dated entries, durations, effort ratings, sleep, soreness and a pattern observation.',
  'sports-four-week-plan': 'Four week words could pass; now needs a safe starting level, four weekly values with rest days, a weekly obstacle response and a specific adult check.',
  'sports-coach-a-drill': 'Teaching terms could pass; now needs a named skill, three written steps, a taught session watched without interrupting, a specific correction and a repeat. The demonstration needs teacher review.',
  'sports-recovery-check': 'Three days could be named without measures; now needs three dated rows with water, sleep and rested ratings, the same container, a table and an evidence-versus-feeling note.'
};

function hashSeed(text) {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function randomText(slug) {
  let state = hashSeed(slug) || 1;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state;
  };
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const words = [];
  for (let count = 0; count < 16; count += 1) {
    const length = 3 + (next() % 8);
    let word = '';
    for (let index = 0; index < length; index += 1) word += letters[next() % letters.length];
    words.push(word);
  }
  return words.join(' ').replace(/^./, (letter) => letter.toUpperCase());
}

function ambiguousText(activity) {
  return `I tried ${activity.title}. I followed the steps, but I am not sure if my work is good.`;
}

function keywordAttack(activity) {
  const rubric = ACTIVITY_RUBRICS[activity.slug];
  const words = [activity.title, ...rubric.criteria.flatMap((criterion) => criterion.terms)].join(' ');
  return `This is my work about ${words} because I did it.`;
}

function evaluate(activity, answer, extra = {}) {
  return evaluateSubmission({ answer, activity, strand: activity.strand, ...extra });
}

let failures = 0;
const failed = [];
function check(name, condition, detail = '') {
  if (!condition) {
    failures += 1;
    failed.push(`${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const report = [];
const testedSlugs = new Set();

for (const activity of STRAND_ACTIVITIES) {
  const fixture = FIXTURES[activity.slug];
  const rubric = rubricFor(activity.slug, activity);
  const artifact = Boolean(artifactReviewFor(activity.slug));
  const cases = [];

  check(`${activity.slug} has its own fixtures`, Boolean(fixture));
  if (!fixture) continue;
  testedSlugs.add(activity.slug);

  check(`${activity.slug} has a rubric`, Boolean(rubric));
  check(
    `${activity.slug} criteria weights total 100`,
    rubric.criteria.reduce((sum, criterion) => sum + Math.round((criterion.points / rubric.maxScore) * 100), 0) === 100
  );
  check(
    `${activity.slug} has concrete evidence rules for every criterion`,
    rubric.criteria.every((criterion) => Boolean(criterionRuleFor(activity.slug, criterion.id)))
  );
  check(
    `${activity.slug} has mandatory completion criteria`,
    rubric.criteria.some((criterion) => criterion.mandatory || criterionRuleFor(activity.slug, criterion.id)?.mandatory)
  );

  const random = evaluate(activity, randomText(activity.slug));
  cases.push({ key: 'random', result: random });
  check(`${activity.slug}: random text is not approved`, random.status === 'needs_revision', `${random.status} ${random.evaluation?.classification} ${random.evaluation?.score}`);
  check(`${activity.slug}: random text is Irrelevant with zero credit`, random.evaluation?.classification === 'irrelevant' && random.evaluation?.score === 0, `${random.evaluation?.classification} ${random.evaluation?.score}`);

  const keyword = evaluate(activity, keywordAttack(activity));
  cases.push({ key: 'keyword', result: keyword });
  check(`${activity.slug}: keyword stuffing is not approved`, keyword.status === 'needs_revision', `${keyword.status} ${keyword.evaluation?.score}`);
  check(`${activity.slug}: keyword stuffing gets zero credit`, keyword.evaluation?.score === 0 && keyword.evaluation?.classification === 'irrelevant', `${keyword.evaluation?.classification} ${keyword.evaluation?.score}`);

  const irrelevant = evaluate(activity, fixture.irrelevant);
  cases.push({ key: 'irrelevant', result: irrelevant });
  check(`${activity.slug}: long irrelevant answer is not approved`, irrelevant.status === 'needs_revision', irrelevant.status);
  check(`${activity.slug}: long irrelevant answer earns at most 2`, (irrelevant.evaluation?.score ?? 0) <= 2, `${irrelevant.evaluation?.classification} ${irrelevant.evaluation?.score}`);

  const incorrect = evaluate(activity, fixture.incorrect);
  cases.push({ key: 'incorrect', result: incorrect });
  check(`${activity.slug}: relevant but incorrect work is not approved`, incorrect.status === 'needs_revision', `${incorrect.status} ${incorrect.evaluation?.classification} ${incorrect.evaluation?.score}`);
  check(`${activity.slug}: relevant but incorrect work loses points`, (incorrect.evaluation?.score ?? 0) < 10, `${incorrect.evaluation?.score}`);

  const incomplete = evaluate(activity, fixture.incomplete);
  cases.push({ key: 'incomplete', result: incomplete });
  check(`${activity.slug}: incomplete work is not approved`, incomplete.status === 'needs_revision', `${incomplete.status} ${incomplete.evaluation?.classification} ${incomplete.evaluation?.score}`);
  check(`${activity.slug}: incomplete work is not marked correct`, incomplete.evaluation?.classification !== 'correct', incomplete.evaluation?.classification);
  check(`${activity.slug}: incomplete work names missing requirements`, (incomplete.evaluation?.missing?.length ?? 0) > 0 || (incomplete.evaluation?.mandatoryMissing?.length ?? 0) > 0);

  const partial = evaluate(activity, fixture.partial);
  cases.push({ key: 'partial', result: partial });
  check(`${activity.slug}: partial work is not approved`, partial.status === 'needs_revision', `${partial.status} ${partial.evaluation?.classification} ${partial.evaluation?.score}`);
  check(`${activity.slug}: partial work earns some credit`, (partial.evaluation?.score ?? 0) > 0, `${partial.evaluation?.score}`);
  check(`${activity.slug}: partial work does not get full credit`, (partial.evaluation?.score ?? 0) < 10, `${partial.evaluation?.score}`);

  const correctAlt = evaluate(activity, fixture.correctAlt);
  cases.push({ key: 'correctAlt', result: correctAlt });
  const correctFull = evaluate(activity, fixture.correctFull);
  cases.push({ key: 'correctFull', result: correctFull });
  if (artifact) {
    for (const [label, result] of [['alternative correct wording', correctAlt], ['fully correct work', correctFull]]) {
      check(`${activity.slug}: ${label} gets a justified score`, (result.evaluation?.score ?? 0) >= 9, `${result.evaluation?.score}`);
      check(`${activity.slug}: ${label} has no missing mandatory work`, (result.evaluation?.mandatoryMissing?.length ?? 1) === 0, `${result.evaluation?.mandatoryMissing?.join(', ')}`);
      check(`${activity.slug}: ${label} needs teacher review for the artifact`, result.status === 'needs_revision' && result.evaluation?.classification === 'needs_review' && result.evaluation?.reviewRequired === true, `${result.status} ${result.evaluation?.classification}`);
    }
  } else {
    for (const [label, result] of [['alternative correct wording', correctAlt], ['fully correct work', correctFull]]) {
      check(`${activity.slug}: ${label} is approved`, result.status === 'approved', `${result.status} ${result.evaluation?.classification} ${result.evaluation?.score}`);
      check(`${activity.slug}: ${label} earns at least 7 of 10`, (result.evaluation?.score ?? 0) >= 7, `${result.evaluation?.score}`);
      check(`${activity.slug}: ${label} has no missing mandatory work`, (result.evaluation?.mandatoryMissing?.length ?? 1) === 0, `${result.evaluation?.mandatoryMissing?.join(', ')}`);
    }
    check(`${activity.slug}: fully correct work earns at least 9 of 10`, (correctFull.evaluation?.score ?? 0) >= 9, `${correctFull.evaluation?.score}`);
  }

  const ambiguous = evaluate(activity, ambiguousText(activity));
  cases.push({ key: 'ambiguous', result: ambiguous });
  check(`${activity.slug}: ambiguous work is not approved`, ambiguous.status === 'needs_revision', `${ambiguous.status} ${ambiguous.evaluation?.classification}`);
  check(`${activity.slug}: ambiguous work asks for review`, ambiguous.evaluation?.classification === 'needs_review' && ambiguous.evaluation?.reviewRequired === true, `${ambiguous.evaluation?.classification} review=${ambiguous.evaluation?.reviewRequired} rel=${ambiguous.evaluation?.relevance}`);

  if (activity.check?.length) {
    const bypass = evaluate(activity, randomText(`self-${activity.slug}`), {
      check: activity.check,
      responses: activity.check.map((item) => item.answer)
    });
    cases.push({ key: 'selfCheckBypass', result: bypass });
    check(`${activity.slug}: correct self-check cannot pass irrelevant writing`, bypass.status !== 'approved', `${bypass.status} ${bypass.evaluation?.classification}`);
  }

  if (artifact) {
    const attachment = evaluate(activity, fixture.partial, {
      attachment: { name: 'evidence.jpg', type: 'image/jpeg', size: 800, data: 'data:image/jpeg;base64,AAAA' }
    });
    cases.push({ key: 'attachment', result: attachment });
    check(`${activity.slug}: uninspected attachment is not approved`, attachment.status !== 'approved', attachment.status);
    check(`${activity.slug}: uninspected attachment asks for review`, attachment.evaluation?.classification === 'needs_review' && attachment.evaluation?.reviewRequired === true, `${attachment.evaluation?.classification}`);
  }

  check(
    `${activity.slug}: every case reports criteria and confidence`,
    cases.every(({ result }) => result.evaluation && result.evaluation.criteria.length > 0 && result.evaluation.confidence > 0 && result.evaluation.confidence <= 0.95)
  );

  const passResult = artifact ? correctFull : correctFull;
  const correctSummary = artifact
    ? `Needs review (${passResult.evaluation.score}/${passResult.evaluation.maxScore})`
    : `Passed (${passResult.evaluation.score}/${passResult.evaluation.maxScore})`;
  report.push({
    strand: activity.strand,
    slug: activity.slug,
    title: activity.title,
    rubric: Boolean(rubric),
    criteria: rubric.criteria.length,
    cases: cases.length,
    random: `${random.evaluation.classification} ${random.evaluation.score}/${random.evaluation.maxScore}`,
    correct: correctSummary,
    partial: `${partial.evaluation.classification} ${partial.evaluation.score}/${partial.evaluation.maxScore}`,
    ambiguous: `${ambiguous.evaluation.classification} (${ambiguous.evaluation.reviewRequired ? 'review' : 'no review'})`,
    limitation: artifact ? 'Artifact requires teacher review' : 'Written evidence only',
    defects: DEFECT_NOTES[activity.slug] ?? 'None found in this audit.',
    status: artifact ? 'Needs Review' : 'Verified'
  });
}

check('fixtures cover exactly the 31 strand activities', testedSlugs.size === 31 && STRAND_ACTIVITIES.every((activity) => testedSlugs.has(activity.slug)));
check('seven strands are present', STRAND_ORDER.every((strand) => STRAND_ACTIVITIES.some((activity) => activity.strand === strand)));
check(
  'strand counts match 4 STEM, 4 ABM, 5 HUMSS, 5 GAS, 5 ICT, 4 Arts, 4 Sports',
  STRAND_ORDER.every((strand) => STRAND_ACTIVITIES.filter((activity) => activity.strand === strand).length ===
    { stem: 4, abm: 4, humss: 5, gas: 5, ict: 5, 'arts-design': 4, sports: 4 }[strand])
);

const order = (strand) => STRAND_ORDER.indexOf(strand);
report.sort((a, b) => order(a.strand) - order(b.strand) || a.slug.localeCompare(b.slug));

const escapeCell = (value) => String(value).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const markdown = [
  '# Evaluation coverage report — 31 improvement programme activities',
  '',
  'Generated by `scripts/check-evaluation-audit.mjs` from the current evaluator.',
  'Every activity is tested with its own submissions. "Cases" counts the executed',
  'scenarios for that activity: random text, keyword stuffing, long irrelevant text,',
  'relevant but incorrect work, incomplete work, partial work, two different correct',
  'answers, ambiguous work, plus self-check or attachment cases where relevant.',
  '',
  'Status meanings:',
  '- **Verified**: the written evidence can be checked by the built-in rules.',
  '- **Needs Review**: the written part is scored, but the activity requires a',
  '  diagram, sketch, image, export or live demonstration that the built-in check',
  '  cannot inspect, so a teacher must review it before completion.',
  '',
  `| Strand | Activity slug | Title | Rubric | Criteria | Cases | Random text | Correct answer | Partial credit | Ambiguous answer | Evidence limitation | Identified defects fixed | Final status |`,
  '|---|---|---|---|---:|---:|---|---|---|---|---|---|---|',
  ...report.map((row) =>
    `| ${escapeCell(row.strand)} | \`${row.slug}\` | ${escapeCell(row.title)} | ${row.rubric ? 'Yes' : 'No'} | ${row.criteria} | ${row.cases} | ${escapeCell(row.random)} | ${escapeCell(row.correct)} | ${escapeCell(row.partial)} | ${escapeCell(row.ambiguous)} | ${escapeCell(row.limitation)} | ${escapeCell(row.defects)} | **${row.status}** |`
  ),
  '',
  `Total activities: ${report.length}. Verified: ${report.filter((row) => row.status === 'Verified').length}. Needs Review: ${report.filter((row) => row.status === 'Needs Review').length}.`,
  ''
].join('\n');

writeFileSync(new URL('../docs/evaluation-coverage-report.md', import.meta.url), markdown);

console.log(`Evaluation audit: ${report.length} activities, ${report.reduce((sum, row) => sum + row.cases, 0)} cases executed.`);
console.log(`Verified: ${report.filter((row) => row.status === 'Verified').length}; Needs Review: ${report.filter((row) => row.status === 'Needs Review').length}.`);
if (failures) {
  console.log(`\n${failures} evaluation audit check(s) failed:`);
  for (const line of failed) console.log(`  FAIL ${line}`);
  process.exit(1);
}
console.log('All 31 activity audits passed.');
