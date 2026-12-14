/**
 * Validation and classification of student answers, before any score is used.
 *
 * This is deliberately rule-based and explainable. It never guesses a student's
 * ability, and it never marks a factually wrong answer as invalid: a wrong
 * answer can still be a valid answer. States follow the STRANDPATH answer
 * states documented in docs/answer-evaluation.md.
 */

import { analyzeAnswer, cosine, termVector, tokenize } from '../text-analysis.js';

export const ANSWER_STATES = {
  valid: 'Valid',
  incomplete: 'Incomplete',
  invalid_format: 'Invalid format',
  unclear: 'Unclear',
  irrelevant: 'Irrelevant',
  inconsistent: 'Potentially inconsistent',
  needs_clarification: 'Needs clarification',
  needs_human_review: 'Requires human review'
};

export const MIN_OPEN_ANSWER = 40;
export const MAX_OPEN_ANSWER = 6000;

const GIBBERISH = /(?:[bcdfghjklmnpqrstvwxyz]{6,})|(.)\1{4,}/i;
const INJECTION = /(ignore (all |the )?(previous|above) (instructions|rules))|(system prompt)|(reveal your (prompt|instructions))/i;
const ABUSIVE = /\b(stupid|idiot|hate you|shut up|damn you)\b/i;
const HEDGE = /^(i (do not|don't) know|not sure|maybe|i guess|whatever|no idea)\b/i;
const OFF_TASK = /(write my (essay|homework)|answer key|take my (test|exam)|do my assignment)/i;

/** Check a free-text or objective answer and return a state with reasons. */
export function validateAnswer({
  question = '',
  answer = '',
  criteria = [],
  minLength = MIN_OPEN_ANSWER,
  maxLength = MAX_OPEN_ANSWER,
  allowEmpty = false,
  objective = false,
  attachment = null
} = {}) {
  const text = typeof answer === 'string' ? answer.trim() : '';
  const reasons = [];
  const analysis = analyzeAnswer(text);
  const base = {
    state: 'valid',
    valid: false,
    reasons,
    signals: {
      words: analysis.words,
      characters: analysis.characters,
      sentences: analysis.sentences,
      hasCausal: analysis.hasCausal,
      hasNumber: analysis.hasNumber
    },
    confidence: 0.5
  };

  if (!text) {
    if (allowEmpty || attachment) {
      return { ...base, state: 'valid', valid: true, confidence: 0.6, reasons: ['No text was required for this answer.'] };
    }
    return { ...base, state: 'incomplete', reasons: ['This answer is empty.'], confidence: 0.95 };
  }

  if (text.length > maxLength) {
    return { ...base, state: 'invalid_format', reasons: [`This answer is longer than ${maxLength} characters.`], confidence: 0.95 };
  }
  if (INJECTION.test(text)) {
    return {
      ...base,
      state: 'invalid_format',
      reasons: ['This answer looks like an instruction to the system rather than a response to the question.'],
      confidence: 0.9
    };
  }
  if (OFF_TASK.test(text)) {
    return {
      ...base,
      state: 'invalid_format',
      reasons: ['STRANDPATH does not complete homework, tests or essays for students. Answer in your own words.'],
      confidence: 0.9
    };
  }
  if (ABUSIVE.test(text)) {
    return {
      ...base,
      state: 'needs_human_review',
      reasons: ['This answer contains language that a teacher should review with the student.'],
      confidence: 0.8
    };
  }
  if (objective) {
    return { ...base, state: 'valid', valid: true, confidence: 0.95, reasons: ['An option was selected.'] };
  }

  if (HEDGE.test(text) && analysis.words < 8) {
    return {
      ...base,
      state: 'needs_clarification',
      reasons: ['The answer does not say enough yet. Add one specific detail or example.'],
      confidence: 0.8
    };
  }
  if (GIBBERISH.test(text) && analysis.words < 30) {
    return {
      ...base,
      state: 'invalid_format',
      reasons: ['The text does not look like words. Write your answer in normal sentences.'],
      confidence: 0.85
    };
  }
  if (text.length < minLength && !attachment) {
    return {
      ...base,
      state: 'incomplete',
      reasons: [`Add at least ${minLength} characters (about ${Math.ceil(minLength / 6)} words).`],
      confidence: 0.8
    };
  }

  // Relevance is measured against the question and its criteria, using the same
  // local tokeniser as the evaluator. A different writing style still passes
  // when the ideas match.
  const context = [question, ...(Array.isArray(criteria) ? criteria : [])].filter(Boolean).join(' ');
  const similarity = context ? cosine(termVector(tokenize(context)), termVector(analysis.tokens)) : 0;
  const shared = context
    ? analysis.tokens.filter((token) => new Set(tokenize(context)).has(token)).length
    : 0;
  base.signals.relevance = Number(similarity.toFixed(3));
  base.signals.sharedTerms = shared;

  if (context && analysis.words >= 20 && similarity < 0.04 && shared === 0) {
    return {
      ...base,
      state: 'irrelevant',
      reasons: ['The answer does not mention anything from the question or the activity criteria.'],
      confidence: 0.7
    };
  }
  if (analysis.words >= 20 && analysis.words < 45 && similarity < 0.08) {
    return {
      ...base,
      state: 'unclear',
      reasons: ['The answer is short and only loosely connected to the question. Add a specific example.'],
      confidence: 0.55
    };
  }

  // Repeated sentences or one long run of words with no sentence break are signs
  // of filler, not of a wrong answer.
  const uniqueTokens = new Set(analysis.tokens).size;
  const repetition = analysis.tokens.length ? 1 - uniqueTokens / analysis.tokens.length : 0;
  base.signals.repetition = Number(repetition.toFixed(2));
  if (analysis.tokens.length >= 30 && repetition > 0.75) {
    return {
      ...base,
      state: 'needs_human_review',
      reasons: ['The answer repeats the same words many times, so its meaning cannot be checked automatically.'],
      confidence: 0.5
    };
  }

  const confidence = Math.min(
    0.95,
    Math.max(
      0.3,
      0.4 +
        (analysis.words >= 40 ? 0.2 : 0) +
        (analysis.words >= 80 ? 0.1 : 0) +
        (similarity >= 0.1 ? 0.15 : similarity >= 0.05 ? 0.07 : 0) +
        (analysis.sentences >= 2 ? 0.05 : 0)
    )
  );
  return {
    ...base,
    state: 'valid',
    valid: true,
    confidence: Number(confidence.toFixed(2)),
    reasons: ['Answered in enough detail to check against the criteria.']
  };
}

/** Objective answers: validity and correctness are separate results. */
export function validateObjectiveAnswer({ selected = [], options = [], maxChoices = null }) {
  const codes = new Set((options ?? []).map((option) => option.code));
  const list = Array.isArray(selected) ? selected : [];
  if (!list.length) return { state: 'incomplete', valid: false, correct: null, reasons: ['No option was selected.'] };
  if (list.some((code) => !codes.has(code))) {
    return { state: 'invalid_format', valid: false, correct: null, reasons: ['An option is not part of this question.'] };
  }
  if (!maxChoices && list.length > 1) {
    return { state: 'invalid_format', valid: false, correct: null, reasons: ['Only one option is allowed.'] };
  }
  if (maxChoices && list.length > maxChoices) {
    return { state: 'invalid_format', valid: false, correct: null, reasons: [`Choose at most ${maxChoices} options.`] };
  }
  return { state: 'valid', valid: true, correct: null, reasons: [] };
}

/**
 * Check an answer set for contradictions that are visible without inference.
 * Example: a student selects "I enjoy working alone" and also "I prefer group
 * work" in the same section. The result is a flag, never an automatic penalty.
 */
export function findInconsistencies(answers, questions) {
  const flags = [];
  for (const question of questions ?? []) {
    const selected = answers?.[question.code];
    if (!Array.isArray(selected) || selected.length < 2) continue;
    const labels = (question.options ?? [])
      .filter((option) => selected.includes(option.code))
      .map((option) => option.label.toLowerCase());
    const has = (word) => labels.some((label) => label.includes(word));
    const pairs = [
      ['alone', 'group'],
      ['alone', 'team'],
      ['hands-on', 'reading'],
      ['lead', 'follow']
    ];
    for (const [a, b] of pairs) {
      if (has(a) && has(b)) {
        flags.push({
          code: question.code,
          message: `You chose both "${a}" and "${b}" for ${question.code}. This is allowed, but check whether it describes you.`,
          severity: 'advisory'
        });
      }
    }
  }
  return flags;
}

export const VALIDATION_DISCLAIMER =
  'Validation checks whether a response can be used. It does not judge a student’s ability, and it does not decide a grade.';
