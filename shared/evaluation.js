/**
 * Automatic evaluation of an improvement activity submission.
 *
 * This is STRANDPATH's built-in evaluator. It uses classical text analysis
 * (normalisation, stemming, weighted term coverage) plus the activity's own
 * objectives, instructions, completion criteria and a strand rubric. There is
 * no model call, no training data and no network request.
 *
 * Rules that decide completion stay the same as before:
 *   1. A self-check must be complete and score at least 60%.
 *   2. A written response of 40+ characters, or an attachment, is required.
 * The written response is now also read against the activity criteria. That
 * produces an advisory score and specific feedback. A response that clearly
 * does not address the activity is returned instead of approved.
 */

import { analyzeAnswer, coverage, evidenceFor, hasNumber, hasUnit, tokenize, weightedCoverage } from './text-analysis.js';
import { RUBRIC_STATUS, RUBRIC_VERSION, rubricFor, strandProfile } from './strand-rubrics.js';
import { validateAnswer } from './validation/answers.js';

export const MIN_ANSWER_LENGTH = 40;
export const PASS_SCORE = 60;
export const CONFIDENCE_FLOOR = 0.6;
export const RELEVANCE_FLOOR = 0.06;
export const EVALUATION_VERSION = `built-in-1.2-rubric-${RUBRIC_VERSION}`;

/** Result classes shown to students. */
export const CLASSIFICATIONS = {
  correct: 'Correct',
  partially_correct: 'Partially correct',
  incorrect: 'Incorrect',
  irrelevant: 'Irrelevant',
  incomplete: 'Incomplete',
  needs_review: 'Needs review'
};

/**
 * Check simple arithmetic equations written in the answer, such as
 * "40 + 25 = 70". Returns a list of strings that explain each mismatch.
 * Answers without explicit equations return an empty list.
 */
export function findCalculationErrors(answer) {
  const text = String(answer ?? '');
  const pattern = /(-?\d+(?:\.\d+)?)\s*([+\-*x×÷/])\s*(-?\d+(?:\.\d+)?)\s*=\s*(-?\d+(?:\.\d+)?)/g;
  const errors = [];
  let match;
  while ((match = pattern.exec(text)) !== null) {
    const left = Number(match[1]);
    const right = Number(match[3]);
    const stated = Number(match[4]);
    const op = match[2];
    let expected = null;
    if (op === '+') expected = left + right;
    else if (op === '-') expected = left - right;
    else if (op === '*' || op === 'x' || op === '×') expected = left * right;
    else if ((op === '/' || op === '÷') && right !== 0) expected = left / right;
    if (expected === null || !Number.isFinite(expected)) continue;
    if (Math.abs(expected - stated) > 0.01) {
      errors.push(
        `${match[1]} ${op} ${match[3]} = ${match[4]} (should be ${Number(expected.toFixed(2))})`
      );
    }
  }
  return errors;
}

const WEIGHTS = { objectives: 3, completionCriteria: 2, title: 2, instructions: 1 };

function uniqueTerms(text) {
  const seen = new Set();
  const out = [];
  for (const token of tokenize(text)) {
    if (seen.has(token)) continue;
    seen.add(token);
    out.push(token);
  }
  return out;
}

/** Weighted key terms taken from the activity itself. */
export function activityKeyTerms(activity) {
  if (!activity) return [];
  const weighted = new Map();
  const add = (text, weight) => {
    for (const term of uniqueTerms(text)) {
      weighted.set(term, Math.max(weighted.get(term) ?? 0, weight));
    }
  };
  add(activity.title, WEIGHTS.title);
  add((activity.objectives ?? []).join(' '), WEIGHTS.objectives);
  add(activity.completionCriteria, WEIGHTS.completionCriteria);
  add(activity.instructions, WEIGHTS.instructions);
  return [...weighted.entries()].map(([term, weight]) => ({ term, weight }));
}

/** How many of a criterion's concepts an answer must show to count as met. */
function hitsNeeded(termCount) {
  return Math.min(3, Math.max(1, Math.ceil(termCount / 3)));
}

function requirementMet(criterion, answer, attachment) {
  if (criterion.requires === 'number') return hasNumber(answer);
  if (criterion.requires === 'unit') return hasUnit(answer);
  if (criterion.requires === 'attachment') return Boolean(attachment);
  return true;
}

/**
 * Score one submission against its activity rubric.
 * Returns null when the activity has no rubric, so callers can fall back.
 */
function evaluateCriteria({ answer, attachment, activity, strand }) {
  const rubric = rubricFor(activity?.slug, activity);
  if (!rubric) return null;
  const profile = strandProfile(strand ?? activity?.strand);
  const tokens = tokenize(answer);
  const analysis = analyzeAnswer(answer);
  const words = analysis.words;
  const keyTerms = activityKeyTerms(activity);
  const relevance = weightedCoverage(keyTerms, tokens);

  const rubricMax = rubric.criteria.reduce((sum, row) => sum + row.points, 0);
  const criteria = rubric.criteria.map((criterion) => {
    const match = coverage(criterion.terms, tokens);
    const required = requirementMet(criterion, answer, attachment);
    const hits = match.matched.length;
    // Non-lexical signals of the type of work. They can lift a criterion from
    // missing to partial. They never make a criterion "met" on their own.
    const signals =
      hits >= 1 &&
      ((criterion.type === 'evidence' && /\d/.test(answer)) ||
        (criterion.type === 'reasoning' && analysis.hasCausal));
    const attachmentOnly = Boolean(attachment) && hits === 0;
    const need = hitsNeeded(criterion.terms.length);
    const effective = hits + (signals ? 1 : 0);
    let status =
      effective >= need ? 'met' : hits >= 1 || signals || attachmentOnly ? 'partial' : 'missing';
    if (criterion.requires && !required) status = status === 'met' ? 'partial' : status;
    const points =
      status === 'met' ? criterion.points : status === 'partial' ? Math.round(criterion.points / 2) : 0;
    return {
      id: criterion.id,
      label: criterion.label,
      status,
      points,
      maxPoints: criterion.points,
      // Weight is the share of the total score this criterion carries.
      weight: rubricMax ? Math.round((criterion.points / rubricMax) * 100) : 0,
      looksFor: criterion.looksFor,
      matched: match.matched,
      missing: match.missing,
      evidence: evidenceFor(answer, match.matched.length ? match.matched : criterion.terms),
      required: Boolean(criterion.requires),
      requirementMet: required,
      mandatory: Boolean(criterion.mandatory)
    };
  });

  const maxScore = rubricMax;
  const calculationErrors = findCalculationErrors(answer);
  if (calculationErrors.length) {
    // A stated sum that does not add up makes the numeric criterion unreliable.
    const target = criteria.find(
      (row) =>
        row.requires === true ||
        row.id === 'accuracy' ||
        row.id === 'totals' ||
        row.id === 'margin' ||
        row.id === 'actuals'
    );
    if (target && target.status !== 'missing') {
      target.status = 'missing';
      target.points = 0;
    }
  }
  let score = criteria.reduce((sum, row) => sum + row.points, 0);
  // An answer that barely touches the activity cannot score highly, even when a
  // few generic words happen to match a criterion.
  if (relevance < 0.12) score = Math.min(score, Math.round(maxScore * 0.5));
  let met = criteria.filter((row) => row.status === 'met');
  let partial = criteria.filter((row) => row.status === 'partial');
  let missing = criteria.filter((row) => row.status === 'missing');
  const irrelevant = relevance < RELEVANCE_FLOOR && met.length === 0;
  const attachmentOnly = Boolean(attachment) && words < 25 && met.length === 0;
  if (irrelevant && !attachmentOnly) {
    // An irrelevant answer earns no correctness credit at all.
    for (const row of criteria) {
      row.points = 0;
      row.status = 'missing';
    }
    score = 0;
    met = [];
    partial = [];
    missing = criteria.slice();
  }
  const mandatoryMissing = criteria.filter((row) => row.mandatory && row.status !== 'met');
  const percent = maxScore ? Math.round((score / maxScore) * 100) : 0;

  let confidence = 0.45;
  if (words >= 25) confidence += 0.15;
  if (words >= 60) confidence += 0.1;
  if (words < 25) confidence -= 0.1;
  if (relevance >= 0.18) confidence += 0.15;
  else if (relevance >= 0.08) confidence += 0.05;
  else confidence -= 0.15;
  if (met.length >= 1) confidence += 0.05;
  if (met.length + partial.length >= 2) confidence += 0.05;
  if (attachment && words < 12) confidence -= 0.15;
  if (profile) confidence += 0.03;
  confidence = Math.max(0.05, Math.min(0.95, Number(confidence.toFixed(2))));
  const reviewRequired = confidence < CONFIDENCE_FLOOR;

  const reviewReasons = [];
  if (reviewRequired) reviewReasons.push('The text is too short or too far from the activity to check with confidence.');
  if (attachment && words < 40) reviewReasons.push('The evidence is in the attached file, which the automatic check does not read.');
  if (missing.length === criteria.length) reviewReasons.push('None of the expected elements were found in the text.');

  let classification;
  if (attachmentOnly) classification = 'needs_review';
  else if (irrelevant) classification = 'irrelevant';
  else if (calculationErrors.length) classification = 'incorrect';
  else if (mandatoryMissing.length) classification = 'incomplete';
  else if (reviewRequired && met.length === 0 && partial.length === 0) classification = 'needs_review';
  else if (percent >= PASS_SCORE) classification = missing.length === 0 && partial.length <= 1 ? 'correct' : 'partially_correct';
  else if (met.length + partial.length > 0) classification = 'partially_correct';
  else classification = 'incorrect';

  const strengths = met.map((row) => row.label).slice(0, 4);
  const improvements = [...mandatoryMissing, ...missing, ...partial]
    .filter((row, index, list) => list.findIndex((other) => other.id === row.id) === index)
    .slice(0, 4)
    .map((row) => `Add or fix: ${row.looksFor}`);
  for (const error of calculationErrors) {
    improvements.unshift(`Check the calculation: ${error}`);
  }

  return {
    version: EVALUATION_VERSION,
    method: 'built-in-text-analysis',
    activitySlug: activity.slug,
    activityTitle: activity.title,
    strand: strand ?? activity.strand ?? null,
    strandName: profile?.name ?? null,
    criteria,
    score,
    maxScore,
    percent,
    relevance: Number(relevance.toFixed(2)),
    confidence,
    reviewRequired,
    reviewReasons,
    classification,
    calculationErrors,
    mandatoryMissing: mandatoryMissing.map((row) => row.label),
    strengths,
    missing: missing.map((row) => row.label),
    improvements,
    rubricVersion: RUBRIC_VERSION,
    rubricStatus: RUBRIC_STATUS,
    evaluationStatus: reviewRequired ? 'requires_review' : 'evaluated',
    criterionWeightsTotal: criteria.reduce((sum, row) => sum + row.weight, 0)
  };
}

/**
 * Summarise saved evaluations from one programme. Only real, stored
 * evaluations are counted. Pending and failed work is reported separately and
 * never counted as a score of zero.
 */
export function summarizeEvaluations(evaluations) {
  const list = (Array.isArray(evaluations) ? evaluations : []).filter(Boolean);
  const scored = list.filter((row) => row.evaluationStatus !== 'failed' && Number.isFinite(Number(row.percent)));
  const strengthCount = new Map();
  const gapCount = new Map();
  for (const row of scored) {
    for (const label of row.strengths ?? []) strengthCount.set(label, (strengthCount.get(label) ?? 0) + 1);
    for (const row2 of row.criteria ?? []) {
      if (row2.status !== 'met') gapCount.set(row2.label, (gapCount.get(row2.label) ?? 0) + 1);
    }
  }
  const ranked = (map) =>
    [...map.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5)
      .map(([label, count]) => ({ label, count }));
  const averagePercent = scored.length
    ? Math.round(scored.reduce((sum, row) => sum + Number(row.percent), 0) / scored.length)
    : null;
  return {
    evaluated: scored.length,
    requiresReview: list.filter((row) => row.evaluationStatus === 'requires_review').length,
    failed: list.filter((row) => row.evaluationStatus === 'failed').length,
    averagePercent,
    strengths: ranked(strengthCount),
    needsImprovement: ranked(gapCount),
    recent: scored
      .slice()
      .sort((a, b) => String(b.evaluatedAt ?? '').localeCompare(String(a.evaluatedAt ?? '')))
      .slice(0, 5)
      .map((row) => ({
        activitySlug: row.activitySlug,
        activityTitle: row.activityTitle,
        percent: row.percent,
        score: row.score,
        maxScore: row.maxScore,
        evaluationStatus: row.evaluationStatus ?? 'evaluated',
        evaluatedAt: row.evaluatedAt ?? null
      }))
  };
}

function feedbackLines(evaluation) {
  if (!evaluation) return [];
  const lines = [
    `Suggested score: ${evaluation.score} of ${evaluation.maxScore} (${evaluation.percent}%). These criteria are a draft and are not a grade.`
  ];
  if (evaluation.strengths.length) lines.push(`Met: ${evaluation.strengths.join('; ')}.`);
  const gaps = [...evaluation.missing, ...evaluation.criteria.filter((row) => row.status === 'partial').map((row) => row.label)];
  if (gaps.length) lines.push(`Still thin or missing: ${gaps.slice(0, 4).join('; ')}.`);
  for (const improvement of evaluation.improvements) lines.push(improvement);
  if (evaluation.reviewRequired) {
    lines.push('The automatic check is not certain about this work. Ask your teacher to go through it with you.');
  }
  return lines;
}

export function evaluateSubmission({ answer = '', attachment = null, check = null, responses = [], activity = null, strand = null }) {
  const text = String(answer ?? '').trim();
  const notes = [];
  let checkScore = null;
  // Validation is reported next to the score. It never changes an approved
  // submission into a rejection, and it never treats a wrong answer as invalid.
  const validation = validateAnswer({
    question: [activity?.title, activity?.completionCriteria].filter(Boolean).join(' '),
    criteria: Array.isArray(activity?.objectives) ? activity.objectives : [],
    answer: text,
    attachment
  });

  if (check && Array.isArray(check) && check.length) {
    const list = Array.isArray(responses) ? responses : [];
    const answered = list.length === check.length && list.every((value) => Number.isInteger(Number(value)));
    if (!answered) {
      return {
        status: 'needs_revision',
        checkScore: null,
        feedback: 'Complete every self-check question before submitting, so the system can confirm your understanding.',
        notes: ['Self-check incomplete'],
        evaluation: null,
        validation: validateAnswer({ question: 'self-check', answer: '', allowEmpty: false })
      };
    }
    const correct = check.reduce((sum, question, index) => sum + (Number(list[index]) === Number(question.answer) ? 1 : 0), 0);
    checkScore = Math.round((correct / check.length) * 100);
    if (checkScore < PASS_SCORE) {
      const explanations = check
        .map((question, index) =>
          Number(list[index]) === Number(question.answer) ? null : `Question ${index + 1}: ${question.explanation}`
        )
        .filter(Boolean);
      return {
        status: 'needs_revision',
        checkScore,
        feedback: [
          `Your self-check scored ${checkScore}%. Review the explanations below, then revise your answer and resubmit.`,
          ...explanations
        ].join('\n\n'),
        notes: [`Self-check ${checkScore}%`],
        evaluation: null,
        validation
      };
    }
    notes.push(`Self-check ${checkScore}%`);
  }

  const analysis = analyzeAnswer(text);
  const evaluation = evaluateCriteria({ answer: text, attachment, activity, strand });

  if (text.length < MIN_ANSWER_LENGTH && !attachment) {
    return {
      status: 'needs_revision',
      checkScore,
      feedback: `Add a little more detail (at least ${MIN_ANSWER_LENGTH} characters, about ${MIN_ANSWER_LENGTH / 6} words) or attach a file that shows your work, then resubmit.`,
      notes: [...notes, 'Response too short'],
      evaluation,
      validation
    };
  }

  if (!evaluation) {
    // No activity details were supplied, so only the basic rule can be used.
    return {
      status: 'approved',
      checkScore,
      feedback: [
        'Automatically checked against this activity’s completion requirements.',
        attachment ? 'Your attachment was recorded.' : null,
        checkScore !== null ? `Self-check score: ${checkScore}%.` : null,
        `Response length: ${analysis.words} ${analysis.words === 1 ? 'word' : 'words'}.`,
        'This is a completion check, not a grade. Keep the feedback and use it in your next activity.'
      ]
        .filter(Boolean)
        .join(' '),
      notes,
      evaluation: null,
      validation
    };
  }

  const classification = evaluation.classification;
  const label = CLASSIFICATIONS[classification] ?? classification;

  if (classification === 'irrelevant') {
    const target = activity?.objectives?.[0] ?? activity?.title ?? 'this activity';
    return {
      status: 'needs_revision',
      checkScore,
      feedback: [
        'Result: Irrelevant. Your response does not seem to answer this activity yet. It was kept, and you can revise it.',
        `What this activity asks for: ${target}.`,
        `Submission requirements: ${activity?.completionCriteria ?? 'follow the instructions on this page.'}`
      ].join('\n\n'),
      notes: [...notes, 'Not yet about this activity'],
      evaluation,
      validation
    };
  }

  if (classification === 'needs_review') {
    return {
      status: 'needs_revision',
      checkScore,
      feedback: [
        'Result: Needs review. The automatic check could not read this work with confidence. Your answer is saved.',
        evaluation.reviewReasons[0] ?? 'Ask your teacher to go through this work with you.',
        ...evaluation.improvements.slice(0, 2)
      ].join('\n\n'),
      notes: [...notes, 'Needs teacher review'],
      evaluation,
      validation
    };
  }

  const passed =
    (classification === 'correct' || classification === 'partially_correct') &&
    evaluation.percent >= PASS_SCORE &&
    evaluation.mandatoryMissing.length === 0 &&
    evaluation.calculationErrors.length === 0 &&
    evaluation.relevance >= RELEVANCE_FLOOR;

  if (!passed) {
    const reasons = [];
    if (evaluation.mandatoryMissing.length) {
      reasons.push(`Still required: ${evaluation.mandatoryMissing.join('; ')}.`);
    }
    if (evaluation.calculationErrors.length) {
      reasons.push(`Check these calculations: ${evaluation.calculationErrors.join('; ')}.`);
    }
    if (evaluation.missing.length) {
      reasons.push(`Not found yet: ${evaluation.missing.join('; ')}.`);
    }
    if (evaluation.percent < PASS_SCORE) {
      reasons.push(
        `Your score is ${evaluation.score} of ${evaluation.maxScore} (${evaluation.percent}%). A complete answer earns at least ${PASS_SCORE}%.`
      );
    }
    return {
      status: 'needs_revision',
      checkScore,
      feedback: [
        `Result: ${label}. This is not marked complete yet. Your work is saved and you can revise it.`,
        ...reasons,
        ...evaluation.improvements.slice(0, 3)
      ].join('\n\n'),
      notes: [...notes, `Evaluation: ${label}`],
      evaluation,
      validation
    };
  }

  const lines = [
    'Automatically checked against this activity’s completion requirements.',
    `Result: ${label} with ${evaluation.score} of ${evaluation.maxScore} (${evaluation.percent}%).`,
    attachment ? 'Your attachment was recorded.' : null,
    checkScore !== null ? `Self-check score: ${checkScore}%.` : null,
    `Response length: ${analysis.words} ${analysis.words === 1 ? 'word' : 'words'}.`,
    ...feedbackLines(evaluation),
    'This is a completion check, not a grade. Keep the feedback and use it in your next activity.'
  ].filter(Boolean);

  return {
    status: 'approved',
    checkScore,
    feedback: lines.join(' '),
    notes: [...notes, `Evaluation: ${label}`],
    evaluation,
    validation
  };
}

/** Count approved work. Only activities whose submission passed count toward progress. */
export function approvedCount(submissions) {
  return (Array.isArray(submissions) ? submissions : []).filter((submission) => submission.status === 'approved').length;
}
