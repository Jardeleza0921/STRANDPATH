import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openDb, get, run, now, migrate } from '../db.js';
import { seed } from '../seed.js';
import { createApp } from '../app.js';
import { ACTIVITIES } from '../../shared/content.js';
import { EVALUATION_VERSION, evaluateSubmission } from '../../shared/evaluation.js';
import { ACTIVITY_RUBRICS } from '../../shared/strand-rubrics.js';

const dir = mkdtempSync(join(tmpdir(), 'strandpath-student-'));
const db = openDb(join(dir, 'student.db'));
seed(db, { adminName: 'Content Admin', adminEmail: 'admin@student.local', adminPassword: 'ReviewPass#123' });

const mailer = {
  config: { configured: false, appBaseUrl: '' },
  async send() {
    return { delivered: true, delivery: 'test', messageId: 'test' };
  }
};
const app = createApp({ db, serveClient: false, mailer });
const server = createServer(app);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

test.after(() => {
  server.close();
  db.close();
});

function client() {
  let cookie = '';
  return {
    async request(method, path, body) {
      const response = await fetch(`${base}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Origin: base,
          ...(cookie ? { Cookie: cookie } : {})
        },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      const setCookie = response.headers.get('set-cookie');
      if (setCookie) cookie = setCookie.split(';')[0];
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
      return { status: response.status, body: payload };
    }
  };
}

async function questionnaireFor(grade) {
  const res = await client().request('GET', `/api/questionnaire/active?grade=${encodeURIComponent(grade)}`);
  assert.equal(res.status, 200);
  return res.body;
}

function answersFor(questionnaire) {
  const answers = {};
  for (const question of questionnaire.questions) {
    answers[question.code] =
      question.kind === 'multi'
        ? question.options.slice(0, question.maxChoices ?? 2).map((option) => option.code)
        : [question.options[0].code];
  }
  return answers;
}

async function registerStudent(email, grade = 'Grade 8') {
  const c = client();
  const res = await c.request('POST', '/api/auth/register', {
    name: `Student ${email.split('@')[0]}`,
    email,
    password: 'Student#2026aa',
    confirmPassword: 'Student#2026aa',
    gradeLevel: grade,
    consent: true
  });
  assert.equal(res.status, 201);
  return { client: c, id: res.body.user.id };
}

async function prepareProgram(c, strandSlug, grade = 'Grade 8') {
  const questionnaire = await questionnaireFor(grade);
  const start = await c.request('POST', '/api/assessments', { type: 'pre' });
  assert.equal(start.status, 201);
  const id = start.body.assessment.id;
  const submit = await c.request('POST', `/api/assessments/${id}/submit`, { answers: answersFor(questionnaire) });
  assert.equal(submit.status, 200);
  assert.equal((await c.request('POST', `/api/assessments/${id}/selection`, { strandSlug })).status, 200);
  const generated = await c.request('POST', '/api/programs/generate', {});
  assert.equal(generated.status, 201);
  return generated.body.program;
}

test('database migration adds previous status and reason to evaluation history', () => {
  const oldDir = mkdtempSync(join(tmpdir(), 'strandpath-old-db-'));
  const old = new DatabaseSync(join(oldDir, 'old.db'));
  old.exec(`CREATE TABLE activity_evaluation_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    submission_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    version TEXT NOT NULL,
    rubric_version TEXT,
    evaluation_status TEXT NOT NULL,
    score REAL,
    max_score REAL,
    percent REAL,
    evaluation_json TEXT,
    created_at TEXT NOT NULL
  )`);
  migrate(old);
  const columns = old.prepare('PRAGMA table_info(activity_evaluation_history)').all().map((row) => row.name);
  assert.ok(columns.includes('previous_status'));
  assert.ok(columns.includes('reason'));
  assert.equal(old.prepare("SELECT value FROM meta WHERE key = 'schema_version'").get().value, '9');
  old.close();
});

/* ---------------------------------------------------- evaluation integrity */

test('every rubric carries explicit criterion weights that total 100 percent', () => {
  for (const [slug, rubric] of Object.entries(ACTIVITY_RUBRICS)) {
    const totalPoints = rubric.criteria.reduce((sum, row) => sum + row.points, 0);
    const weights = rubric.criteria.map((row) => Math.round((row.points / totalPoints) * 100));
    assert.equal(weights.reduce((sum, value) => sum + value, 0), 100, `${slug} weights must total 100`);
  }
});

test('evaluation saves criterion weights, evidence, status and honest failures', () => {
  const activity = ACTIVITIES.find((row) => row.slug === 'stem-control-the-variables');
  const good = evaluateSubmission({
    answer:
      'Does changing the ramp height affect the distance the car travels? I will change the ramp height only. I will keep the same car and surface (control), measure the distance in cm, and run three trials for each height. I will record every result in a table, including any surprise.',
    activity,
    strand: 'stem'
  });
  assert.equal(good.status, 'approved');
  assert.ok(good.evaluation);
  assert.equal(good.evaluation.criteria.reduce((sum, row) => sum + row.weight, 0), 100);
  assert.equal(good.evaluation.criterionWeightsTotal, 100);
  assert.ok(good.evaluation.criteria.some((row) => row.evidence));
  assert.ok(good.evaluation.evaluationStatus === 'evaluated' || good.evaluation.evaluationStatus === 'requires_review');

  const empty = evaluateSubmission({ answer: '', activity, strand: 'stem' });
  assert.equal(empty.status, 'needs_revision');
  assert.ok(!/approved/i.test(empty.feedback));

  const irrelevant = evaluateSubmission({
    answer:
      'I had a very good weekend with my friends. We watched a movie and ate snacks and talked about many things that happened last week at home. It was fun and relaxing.',
    activity,
    strand: 'stem'
  });
  assert.equal(irrelevant.status, 'needs_revision');
});

/* ------------------------------------------- budget-a-school-week regression */

const budget = ACTIVITIES.find((row) => row.slug === 'budget-a-school-week');
const SCREENSHOT_RANDOM_TEXT = 'Rhaahhaahhvjvvibioonpnonpajjjsjsjsjsjsjsjsssssssssssaaaaaaaaassssssndom';
const COMPLETE_BUDGET =
  'My plan for one school week: transport 50 pesos, food 100 pesos, and materials 30 pesos, for a total plan of 180 pesos. Actual amounts: Monday transport 45, food 100; Tuesday transport 50, food 95; Wednesday transport 45, food 110; Thursday transport 50, food 90; Friday transport 50, food 105. My comparison table shows a plan total of 900 and an actual total of 885. The biggest difference was on Wednesday because I bought extra food for a group project.';

function budgetResult(answer) {
  return evaluateSubmission({ answer, activity: budget, strand: null });
}

test('random text for Budget a school week is Irrelevant with zero credit and is not approved', () => {
  const result = budgetResult('asdkj qwe zxc lorem ipsum dolor sit amet xyzzy plugh frobnitz quux blargh');
  assert.equal(result.status, 'needs_revision');
  assert.equal(result.evaluation.classification, 'irrelevant');
  assert.equal(result.evaluation.score, 0);
  assert.equal(result.evaluation.percent, 0);
  assert.match(result.feedback, /irrelevant/i);
  assert.match(result.feedback, /revise/i);
  assert.ok(!/Automatically checked against.*completion requirements/i.test(result.feedback));
});

test('long irrelevant text and empty text are not approved either', () => {
  const long = budgetResult(
    'I had a very good weekend with my friends. We watched a movie and ate snacks and talked about many things that happened last week at home. It was fun and relaxing and we want to do it again soon.'
  );
  assert.equal(long.status, 'needs_revision');
  assert.equal(long.evaluation.classification, 'irrelevant');
  assert.equal(long.evaluation.score, 0);
  const empty = budgetResult('');
  assert.equal(empty.status, 'needs_revision');
});

test('a relevant budget without a comparison table is Incomplete and keeps only partial credit', () => {
  const result = budgetResult(
    'My plan for the school week is 50 pesos for transport, 100 pesos for food, and 30 pesos for materials. On Monday I spent 45 on fare and 95 on food. On Tuesday I spent 50 and 100. On Wednesday I spent 50 and 90. On Thursday I spent 50 and 100. On Friday I spent 50 and 110.'
  );
  assert.equal(result.status, 'needs_revision');
  assert.equal(result.evaluation.classification, 'incomplete');
  assert.ok(result.evaluation.score > 0 && result.evaluation.score < result.evaluation.maxScore);
  assert.ok(result.evaluation.mandatoryMissing.some((label) => /table/i.test(label)));
  assert.match(result.feedback, /still required/i);
});

test('a relevant budget with wrong calculations is Incorrect and explains the error', () => {
  const result = budgetResult(
    'Plan: transport 50, food 100 per day, materials 30. Actual: Monday 40 + 25 = 70, Tuesday 45 + 20 = 70. I spent 40 on fare and 100 on food from Monday to Friday. Comparison table: plan versus actual shows food was higher. The biggest difference was food because I bought snacks.'
  );
  assert.equal(result.status, 'needs_revision');
  assert.equal(result.evaluation.classification, 'incorrect');
  assert.ok(result.evaluation.calculationErrors.length >= 1);
  assert.match(result.feedback, /check these calculations/i);
  assert.ok(result.evaluation.score < result.evaluation.maxScore);
});

test('a complete budget is Correct and is approved with criterion-level feedback', () => {
  const result = budgetResult(
    'My plan for one school week: transport 50 pesos, food 100 pesos, and materials 30 pesos, for a total plan of 180 pesos. Actual amounts: Monday transport 45, food 100; Tuesday transport 50, food 95; Wednesday transport 45, food 110; Thursday transport 50, food 90; Friday transport 50, food 105. My comparison table shows a plan total of 900 and an actual total of 885. The biggest difference was on Wednesday because I bought extra food for a group project.'
  );
  assert.equal(result.status, 'approved');
  assert.equal(result.evaluation.classification, 'correct');
  assert.equal(result.evaluation.mandatoryMissing.length, 0);
  assert.equal(result.evaluation.criteria.reduce((sum, row) => sum + row.weight, 0), 100);
  assert.ok(result.evaluation.strengths.length >= 1);
});

test('every activity in the library has an evaluation rubric and an attachment-only answer needs review', () => {
  for (const activity of ACTIVITIES) {
    const result = evaluateSubmission({
      answer: 'The work for this activity is inside the file I attached to this submission.',
      attachment: { name: 'evidence.pdf', type: 'application/pdf', size: 1200 },
      check: activity.check ?? null,
      responses: activity.check ? activity.check.map((question) => question.answer) : [],
      activity,
      strand: activity.strand ?? null
    });
    assert.ok(result.evaluation, `${activity.slug} must have a rubric`);
    assert.ok(result.evaluation.criteria.length > 0, `${activity.slug} needs criteria`);
    assert.equal(result.status, 'needs_revision', `${activity.slug} cannot be approved from a file name alone`);
  }
});

test('the exact screenshot random text is Irrelevant with 0/10 and not approved', () => {
  const result = budgetResult(SCREENSHOT_RANDOM_TEXT);
  assert.equal(result.status, 'needs_revision');
  assert.equal(result.evaluation.classification, 'irrelevant');
  assert.equal(result.evaluation.score, 0);
  assert.equal(result.evaluation.maxScore, 10);
  assert.equal(result.evaluation.percent, 0);
  assert.match(result.feedback, /does not address/i);
  assert.match(result.feedback, /Budget a school week/i);
  assert.match(result.feedback, /revise/i);
});

test('repeated meaningless text and keyword stuffing get zero credit', () => {
  const repeated = budgetResult('food food food food food food food food food food food food food food food food');
  assert.equal(repeated.status, 'needs_revision');
  assert.equal(repeated.evaluation.classification, 'irrelevant');
  assert.equal(repeated.evaluation.score, 0);

  const stuffed = budgetResult(
    'plan estimate budget transport food materials allowance fare planned day monday tuesday wednesday thursday friday actual spent table compare comparison difference total biggest because higher'
  );
  assert.equal(stuffed.status, 'needs_revision');
  assert.equal(stuffed.evaluation.classification, 'irrelevant');
  assert.equal(stuffed.evaluation.score, 0);
  assert.equal(stuffed.evaluation.percent, 0);
});

test('missing rubric never approves work automatically', () => {
  const result = evaluateSubmission({
    answer: 'This is a long enough answer that should never be approved without a rubric at all.',
    activity: null,
    strand: null
  });
  assert.equal(result.status, 'needs_revision');
  assert.equal(result.evaluation.classification, 'needs_review');
  assert.equal(result.evaluation.score, 0);
  assert.ok(!/approved/i.test(result.feedback));
});

async function createLegacyBudgetProgram(email, answer) {
  const s = await registerStudent(email, 'Grade 8');
  const p = await prepareProgram(s.client, 'gas', 'Grade 8');
  run(db, 'DELETE FROM program_activities WHERE program_id = ?', p.id);
  const budgetActivity = get(db, "SELECT id FROM activities WHERE slug = 'budget-a-school-week'");
  assert.ok(budgetActivity, 'budget activity exists');
  const stamp = now();
  const pa = run(
    db,
    "INSERT INTO program_activities (program_id, activity_id, sequence, status, reflection, response) VALUES (?, ?, 1, 'completed', ?, '[]')",
    p.id,
    budgetActivity.id,
    answer
  );
  run(
    db,
    `INSERT INTO activity_submissions
       (program_activity_id, program_id, user_id, activity_id, strand_slug, status, answer, revision,
        submitted_at, reviewed_at, reviewer_name, feedback, evaluation_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'approved', ?, 1, ?, ?, 'Automatic completion check', ?, NULL, ?, ?)`,
    pa.id,
    p.id,
    s.id,
    budgetActivity.id,
    p.strandSlug,
    answer,
    stamp,
    stamp,
    'Automatically checked against this activity’s completion requirements. This is a completion check, not a grade.',
    stamp,
    stamp
  );
  run(db, "UPDATE programs SET status = 'completed', updated_at = ? WHERE id = ?", stamp, p.id);
  return { student: s, program: p, activityId: pa.id };
}

test('legacy approval of the screenshot random text is re-evaluated, removed from progress and can be resubmitted', async () => {
  const legacy = await createLegacyBudgetProgram('legacy-random@student.local', SCREENSHOT_RANDOM_TEXT);

  const current = await legacy.student.client.request('GET', '/api/programs/current');
  assert.equal(current.status, 200);
  const program = current.body.program;
  const activity = program.activities[0];
  assert.equal(activity.status, 'needs_revision');
  assert.equal(activity.submission.status, 'needs_revision');
  assert.equal(activity.submission.answer, SCREENSHOT_RANDOM_TEXT, 'the original answer is kept');
  assert.equal(activity.submission.evaluation.classification, 'irrelevant');
  assert.equal(activity.submission.evaluation.score, 0);
  assert.equal(activity.submission.evaluation.maxScore, 10);
  assert.equal(activity.submission.evaluation.version, EVALUATION_VERSION);
  assert.equal(program.progress.completed, 0, 'legacy approval no longer counts toward progress');
  assert.equal(program.progress.percent, 0);
  assert.equal(program.status, 'active', 'a false completion is removed from the programme');
  const detail = await legacy.student.client.request('GET', `/api/program-activities/${legacy.activityId}`);
  assert.equal(detail.status, 200);
  const migrated = detail.body.submission.history.find((row) => row.reason === 'legacy-reevaluation');
  assert.ok(migrated, 'the migration is recorded in evaluation history');
  assert.equal(migrated.previousStatus, 'approved', 'the earlier approval stays on record as history');

  const historyCount = detail.body.submission.history.length;
  await legacy.student.client.request('GET', '/api/programs/current');
  await legacy.student.client.request('GET', `/api/program-activities/${legacy.activityId}`);
  const secondDetail = await legacy.student.client.request('GET', `/api/program-activities/${legacy.activityId}`);
  assert.equal(secondDetail.body.submission.history.length, historyCount, 'a page reload does not evaluate twice');

  const locked = await legacy.student.client.request('POST', `/api/program-activities/${legacy.activityId}/draft`, {
    answer: COMPLETE_BUDGET
  });
  assert.equal(locked.status, 200, 'a re-evaluated non-passing activity is editable again');
  const revise = await legacy.student.client.request('POST', `/api/program-activities/${legacy.activityId}/submit`, {
    answer: COMPLETE_BUDGET
  });
  assert.equal(revise.status, 200);
  assert.equal(revise.body.submission.status, 'approved');
  assert.equal(revise.body.submission.evaluation.classification, 'correct');
  assert.ok(revise.body.submission.evaluation.score >= 6);
  const after = await legacy.student.client.request('GET', `/api/program-activities/${legacy.activityId}`);
  assert.ok(after.body.submission.history.length > historyCount, 'resubmission adds history without overwriting the migration');
  const afterProgram = await legacy.student.client.request('GET', `/api/programs/${legacy.program.id}`);
  assert.equal(afterProgram.body.program.progress.completed, 1);
  assert.equal(afterProgram.body.program.progress.percent, 100);
  assert.equal(afterProgram.body.program.status, 'completed');
});

test('legacy approval of a correct budget is kept after current rubric re-evaluation', async () => {
  const legacy = await createLegacyBudgetProgram('legacy-correct@student.local', COMPLETE_BUDGET);
  const current = await legacy.student.client.request('GET', `/api/programs/${legacy.program.id}`);
  const program = current.body.program;
  const activity = program.activities[0];
  assert.equal(activity.status, 'completed');
  assert.equal(activity.submission.status, 'approved');
  assert.equal(activity.submission.evaluation.classification, 'correct');
  assert.equal(activity.submission.evaluation.version, EVALUATION_VERSION);
  assert.equal(program.progress.completed, 1);
  assert.equal(program.progress.percent, 100);
  const detail = await legacy.student.client.request('GET', `/api/program-activities/${legacy.activityId}`);
  const migrated = detail.body.submission.history.find((row) => row.reason === 'legacy-reevaluation');
  assert.ok(migrated);
  assert.equal(migrated.previousStatus, 'approved');
});

/* ------------------------------------------------ real submission workflow */

let student;
let other;
let programme;
let programmeActivity;

test('submission saves a rubric score, evaluation history and programme score summary', async () => {
  student = await registerStudent('score@student.local', 'Grade 8');
  programme = await prepareProgram(student.client, 'ict', 'Grade 8');
  programmeActivity = programme.activities.find((row) => row.slug === 'ict-static-page') ?? programme.activities[0];
  const responses = programmeActivity.check ? programmeActivity.check.map((q) => q.answer) : [];
  const submit = await student.client.request('POST', `/api/program-activities/${programmeActivity.id}/submit`, {
    answer:
      'I built one HTML file with a heading, a paragraph and a list of three links. I added CSS for spacing and one accent colour. I checked the page at phone width with the device toolbar. One problem was links touching, and the fix was adding margin, which solved it.',
    responses
  });
  assert.equal(submit.status, 200);
  assert.ok(submit.body.evaluation, 'the response includes the saved rubric evaluation');
  assert.equal(submit.body.evaluation.criteria.reduce((sum, row) => sum + row.weight, 0), 100);
  assert.ok(submit.body.evaluation.evaluatedAt);
  assert.ok(['evaluated', 'requires_review'].includes(submit.body.evaluation.evaluationStatus));

  const detail = await student.client.request('GET', `/api/program-activities/${programmeActivity.id}`);
  assert.equal(detail.status, 200);
  assert.ok(Array.isArray(detail.body.submission.history));
  assert.ok(detail.body.submission.history.length >= 1);
  assert.equal(detail.body.submission.history[0].evaluationStatus, submit.body.evaluation.evaluationStatus);

  const current = await student.client.request('GET', '/api/programs/current');
  const scores = current.body.program.scores;
  assert.ok(scores.evaluated >= 1);
  assert.equal(typeof scores.averagePercent, 'number');
  assert.ok(Array.isArray(scores.strengths));
});

test('a returned submission can be rechecked without losing its history or answer', async () => {
  const live = (await student.client.request('GET', '/api/programs/current')).body.program;
  const target =
    live.activities.find((row) => row.status === 'needs_revision') ??
    live.activities.find((row) => row.status !== 'completed');
  assert.ok(target, 'there is an activity that is not approved yet');

  if (target.status !== 'needs_revision') {
    const submit = await student.client.request('POST', `/api/program-activities/${target.id}/submit`, {
      answer:
        'I had a good weekend with my friends and we watched a movie and ate snacks and talked about many things that happened at home last week.',
      responses: target.check ? target.check.map((q) => (q.answer + 1) % q.options.length) : []
    });
    assert.equal(submit.status, 200);
    assert.equal(submit.body.submission.status, 'needs_revision', 'the weak answer is returned for revision');
  }
  const before = await student.client.request('GET', `/api/program-activities/${target.id}`);
  const beforeCount = before.body.submission.history.length;
  const beforeAnswer = before.body.submission.answer;

  const retry = await student.client.request('POST', `/api/program-activities/${target.id}/retry-evaluation`);
  assert.equal(retry.status, 200);
  assert.equal(retry.body.submission.answer, beforeAnswer, 'saved work is kept');
  assert.equal(retry.body.submission.history.length, beforeCount + 1, 'history keeps earlier checks');

  other = await registerStudent('other-score@student.local', 'Grade 8');
  const peek = await other.client.request('POST', `/api/program-activities/${target.id}/retry-evaluation`);
  assert.equal(peek.status, 404, 'another student cannot trigger a check on this work');
});

test('approved work stays locked against retry', async () => {
  const live = (await student.client.request('GET', '/api/programs/current')).body.program;
  const approved = live.activities.find((row) => row.status === 'completed');
  assert.ok(approved, 'the substantive answer was approved');
  const retry = await student.client.request('POST', `/api/program-activities/${approved.id}/retry-evaluation`);
  assert.equal(retry.status, 409);
});

test('a failed evaluation keeps the answer and a retry records a new result', async () => {
  const retryStudent = await registerStudent('retry-failure@student.local', 'Grade 8');
  const retryProgram = await prepareProgram(retryStudent.client, 'gas', 'Grade 8');
  const target = retryProgram.activities[0];
  const original = get(db, 'SELECT objectives FROM activities WHERE id = ?', target.activityId);
  assert.ok(original);
  const rubric = ACTIVITY_RUBRICS[target.slug];
  const answer = `${target.title}. ${rubric.criteria.map((row) => row.looksFor).join('. ')}. I recorded 3 checks and 10 cm because the table shows the result.`;
  const responses = target.check ? target.check.map((question) => question.answer) : [];
  try {
    run(db, 'UPDATE activities SET objectives = ? WHERE id = ?', JSON.stringify('broken'), target.activityId);
    const failed = await retryStudent.client.request('POST', `/api/program-activities/${target.id}/submit`, {
      answer,
      responses
    });
    assert.equal(failed.status, 200);
    assert.equal(failed.body.submission.status, 'needs_revision');
    assert.equal(failed.body.submission.evaluation.evaluationStatus, 'failed');
    assert.equal(failed.body.submission.answer, answer, 'the answer is kept when evaluation fails');
  } finally {
    run(db, 'UPDATE activities SET objectives = ? WHERE id = ?', original.objectives, target.activityId);
  }
  const retry = await retryStudent.client.request('POST', `/api/program-activities/${target.id}/retry-evaluation`);
  assert.equal(retry.status, 200);
  assert.equal(retry.body.submission.answer, answer);
  assert.notEqual(retry.body.submission.evaluation.evaluationStatus, 'failed');
  assert.ok(retry.body.submission.history.length >= 2, 'the failed attempt and the retry both stay on record');
});

/* ------------------------------------------------------------ profile data */

test('profile picture saves only for the owner and protected fields cannot be changed by the student', async () => {
  const tinyPng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nWQAAAAASUVORK5CYII=';
  const save = await student.client.request('PUT', '/api/profile', {
    name: 'Student score',
    school: 'Sample High School',
    avatar: tinyPng,
    selectedStrand: 'stem',
    role: 'admin'
  });
  assert.equal(save.status, 200);
  assert.equal(save.body.profile.avatarData, tinyPng);
  assert.notEqual(save.body.profile.selectedStrand, 'stem', 'selected strand is not writable here');
  assert.equal(save.body.user.role, 'student');

  const mine = await student.client.request('GET', '/api/profile');
  assert.equal(mine.body.profile.avatarData, tinyPng);
  const second = other ?? (await registerStudent('other-profile@student.local', 'Grade 8'));
  const theirs = await second.client.request('GET', '/api/profile');
  assert.notEqual(theirs.body.profile?.avatarData, tinyPng, 'another student never receives this picture');

  const bad = await student.client.request('PUT', '/api/profile', { name: 'Student score', avatar: 'data:text/html;base64,AAAA' });
  assert.equal(bad.status, 400);
  const tooBig = await student.client.request('PUT', '/api/profile', {
    name: 'Student score',
    avatar: `data:image/png;base64,${'A'.repeat(400001)}`
  });
  assert.equal(tooBig.status, 400);

  const clear = await student.client.request('PUT', '/api/profile', { name: 'Student score', avatar: null });
  assert.equal(clear.status, 200);
  assert.equal(clear.body.profile.avatarData, null);
});

/* ------------------------------------------------- announcements for bell */

test('announcement detail is audience-checked and linked from the notification bell', async () => {
  const insert = run(
    db,
    `INSERT INTO announcements (title, category, summary, body, status, audience, grade_levels, pinned, links, published_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'published', 'grades', ?, 1, '[]', ?, ?, ?)`,
    'Grade 8 reminder',
    'reminders',
    'A short summary for Grade 8.',
    'The full announcement body only Grade 8 should read.',
    JSON.stringify(['Grade 8']),
    now(),
    now(),
    now()
  );
  const id = insert.id;
  const forGrade8 = await student.client.request('GET', `/api/announcements/${id}`);
  assert.equal(forGrade8.status, 200);
  assert.match(forGrade8.body.announcement.body, /only Grade 8/);

  const otherGrade = await registerStudent('grade9@student.local', 'Grade 9');
  const hidden = await otherGrade.client.request('GET', `/api/announcements/${id}`);
  assert.equal(hidden.status, 404, 'a student outside the audience cannot open the announcement');

  const list = await student.client.request('GET', '/api/announcements');
  assert.ok(list.body.announcements.some((item) => item.id === id));
});
