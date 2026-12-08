/**
 * Automatic evaluation of an improvement activity submission.
 *
 * A submission is approved only when it meets the configured completion
 * requirements: a substantive written response (or attachment) and, when the
 * activity has a self-check, a passing check score. No administrator reviews
 * individual student work. A returned submission explains exactly what to add
 * and can be resubmitted.
 */

export const MIN_ANSWER_LENGTH = 40;
export const PASS_SCORE = 60;

export function evaluateSubmission({ answer = '', attachment = null, check = null, responses = [] }) {
  const text = String(answer ?? '').trim();
  const notes = [];
  let checkScore = null;

  if (check && Array.isArray(check) && check.length) {
    const list = Array.isArray(responses) ? responses : [];
    const answered = list.length === check.length && list.every((value) => Number.isInteger(Number(value)));
    if (!answered) {
      return {
        status: 'needs_revision',
        checkScore: null,
        feedback: 'Complete every self-check question before submitting, so the system can confirm your understanding.',
        notes: ['Self-check incomplete']
      };
    }
    const correct = check.reduce((sum, question, index) => sum + (Number(list[index]) === Number(question.answer) ? 1 : 0), 0);
    checkScore = Math.round((correct / check.length) * 100);
    if (checkScore < PASS_SCORE) {
      const explanations = check
        .map((question, index) =>
          Number(list[index]) === Number(question.answer)
            ? null
            : `Question ${index + 1}: ${question.explanation}`
        )
        .filter(Boolean);
      return {
        status: 'needs_revision',
        checkScore,
        feedback: [
          `Your self-check scored ${checkScore}%. Review the explanations below, then revise your answer and resubmit.`,
          ...explanations
        ].join('\n\n'),
        notes: [`Self-check ${checkScore}%`]
      };
    }
    notes.push(`Self-check ${checkScore}%`);
  }

  const words = text.split(/\s+/).filter(Boolean).length;
  if (text.length < MIN_ANSWER_LENGTH && !attachment) {
    return {
      status: 'needs_revision',
      checkScore,
      feedback: `Add a little more detail (at least ${MIN_ANSWER_LENGTH} characters, about ${MIN_ANSWER_LENGTH / 6} words) or attach a file that shows your work, then resubmit.`,
      notes: [...notes, 'Response too short']
    };
  }

  return {
    status: 'approved',
    checkScore,
    feedback: [
      'Automatically checked against this activity’s completion requirements.',
      attachment ? 'Your attachment was recorded.' : null,
      checkScore !== null ? `Self-check score: ${checkScore}%.` : null,
      `Response length: ${words} ${words === 1 ? 'word' : 'words'}.`,
      'This is a completion check, not a grade. Keep the feedback and use it in your next activity.'
    ]
      .filter(Boolean)
      .join(' '),
    notes
  };
}

/**
 * Count approved work. Only activities whose submission passed the completion
 * check count toward progress; drafts, returned work and pending work never do.
 */
export function approvedCount(submissions) {
  return (Array.isArray(submissions) ? submissions : []).filter((submission) => submission.status === 'approved').length;
}
