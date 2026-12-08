/**
 * Grade-level personalisation for Grades 6-9.
 *
 * Each grade has a distinct stage, questionnaire length, language level and
 * expected depth. The stage metadata is shared by the UI and the backend so a
 * student never sees one grade's wording in another grade's experience.
 */

export const GRADE_LEVELS = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'];

export const GRADE_STAGES = {
  'Grade 6': {
    grade: 6,
    stage: 'Exploration',
    purpose: 'Discover interests, strengths and the subjects you enjoy.',
    summary: 'Short questionnaires, simple language and playful activities that help you notice what you like.',
    tone: 'encouraging',
    readingLevel: 'simple',
    questionnaireSize: 10,
    activityTier: 'foundation',
    questionCodes: ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q13', 'q19', 'q20'],
    intro:
      'This is a short exploration check-in. There are no wrong answers and no grade is attached to it. Pick what feels most like you today.'
  },
  'Grade 7': {
    grade: 7,
    stage: 'Foundation',
    purpose: 'Build self-awareness and a basic understanding of your academic strengths.',
    summary: 'A little longer, with more subject-based questions and your first links between interests and pathways.',
    tone: 'guided',
    readingLevel: 'simple',
    questionnaireSize: 14,
    activityTier: 'foundation',
    questionCodes: ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q12', 'q13', 'q19', 'q20'],
    intro:
      'This check-in looks at your interests, strengths and the subjects you feel steady in. Answer honestly — the result is guidance for you, not a grade.'
  },
  'Grade 8': {
    grade: 8,
    stage: 'Development',
    purpose: 'Strengthen the interests and skills you have already started to notice.',
    summary: 'More detailed questions, skill-development activities and a closer look at how your subjects connect to pathways.',
    tone: 'coaching',
    readingLevel: 'standard',
    questionnaireSize: 17,
    activityTier: 'core',
    questionCodes: ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12', 'q13', 'q14', 'q16', 'q17', 'q19'],
    intro:
      'This check-in looks at how your interests and skills are developing, and where practice would help most. The result belongs to you and is private.'
  },
  'Grade 9': {
    grade: 9,
    stage: 'Preparation',
    purpose: 'Prepare for senior high school pathway decisions with a fuller picture.',
    summary: 'A comprehensive questionnaire, readiness reflection and preparation activities for the transition to senior high school.',
    tone: 'preparatory',
    readingLevel: 'standard',
    questionnaireSize: 20,
    activityTier: 'stretch',
    questionCodes: ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12', 'q13', 'q14', 'q15', 'q16', 'q17', 'q18', 'q19', 'q20'],
    intro:
      'This is your preparation check-in. It looks at interests, strengths, readiness and the pathway questions ahead. It does not decide your future — it gives you a structured starting point to discuss with your family and guidance teacher.'
  }
};

export function normalizeGradeLevel(value) {
  const text = String(value ?? '').trim();
  return GRADE_LEVELS.includes(text) ? text : null;
}

export function gradeStage(value) {
  return GRADE_STAGES[normalizeGradeLevel(value) ?? 'Grade 8'];
}

/**
 * Build the grade-specific questionnaire from a base questionnaire.
 *
 * Selection is explicit per grade rather than "the first N items", so every
 * stage keeps interest, strength, subject and readiness coverage. Questions are
 * cloned so a caller can never mutate the shared source.
 */
export function questionnaireForGrade(base, grade) {
  const stage = gradeStage(grade);
  const byCode = new Map(base.questions.map((question) => [question.code, question]));
  const chosen = stage.questionCodes.map((code) => byCode.get(code)).filter(Boolean);
  const questions = (chosen.length >= 8 ? chosen : base.questions).map((question) => ({
    ...question,
    options: question.options.map((option) => ({ ...option, scores: { ...option.scores } }))
  }));
  return {
    ...base,
    version: `${stage.grade}.0`,
    title: `${stage.stage} check-in (Grade ${stage.grade})`,
    notes: `${base.notes} Grade ${stage.grade} stage: ${stage.stage}. ${stage.summary}`,
    gradeLevel: `Grade ${stage.grade}`,
    stage: stage.stage,
    intro: stage.intro,
    readingLevel: stage.readingLevel,
    questions
  };
}
