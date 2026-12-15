import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../db.js';
import { seed } from '../seed.js';
import { createApp } from '../app.js';
import { ACTIVITIES, STRANDS } from '../../shared/content.js';
import { ACTIVITY_RUBRICS } from '../../shared/strand-rubrics.js';
import { calculateProgress } from '../../shared/program.js';

/** A complete answer that shows every criterion of an activity's rubric. */
function completeAnswer(activity) {
  const rubric = ACTIVITY_RUBRICS[activity.slug];
  if (!rubric) return `${activity.title} is finished and recorded in my notebook.`;
  const terms = [...new Set(rubric.criteria.flatMap((row) => row.terms))].slice(0, 12);
  return (
    `${activity.title}. ${rubric.criteria.map((row) => row.looksFor).join('. ')}. ` +
    `I recorded 3 checks and 10 cm, because the table shows the result. Keywords: ${terms.join(', ')}.`
  );
}

const dir = mkdtempSync(join(tmpdir(), 'strandpath-program-'));
const db = openDb(join(dir, 'program.db'));
seed(db, { adminName: 'Content Admin', adminEmail: 'admin@program.local', adminPassword: 'ReviewPass#123' });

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
    get cookie() {
      return cookie;
    },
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
    password: 'Program#2026aa',
    confirmPassword: 'Program#2026aa',
    gradeLevel: grade,
    consent: true
  });
  assert.equal(res.status, 201);
  return { client: c, id: res.body.user.id, profile: res.body.profile };
}

async function completePreAssessment(c, strandSlug, grade = 'Grade 8') {
  const questionnaire = await questionnaireFor(grade);
  const start = await c.request('POST', '/api/assessments', { type: 'pre' });
  assert.equal(start.status, 201);
  const id = start.body.assessment.id;
  assert.equal(start.body.assessment.questionnaireVersion, grade === 'Grade 6' ? '6.0' : grade === 'Grade 7' ? '7.0' : grade === 'Grade 9' ? '9.0' : '8.0');
  const submit = await c.request('POST', `/api/assessments/${id}/submit`, { answers: answersFor(questionnaire) });
  assert.equal(submit.status, 200);
  const select = await c.request('POST', `/api/assessments/${id}/selection`, { strandSlug });
  assert.equal(select.status, 200);
  return id;
}

let adminPassword = 'ReviewPass#123';

async function adminClient() {
  const admin = client();
  let login = await admin.request('POST', '/api/auth/login', {
    email: 'admin@program.local',
    password: adminPassword
  });
  if (login.status === 401 && adminPassword !== 'ReviewPass#456') {
    adminPassword = 'ReviewPass#456';
    login = await admin.request('POST', '/api/auth/login', {
      email: 'admin@program.local',
      password: adminPassword
    });
  }
  assert.equal(login.status, 200);
  if (login.body.user.mustChangePassword) {
    const changed = await admin.request('POST', '/api/auth/password', {
      currentPassword: adminPassword,
      newPassword: 'ReviewPass#456'
    });
    assert.equal(changed.status, 200);
    adminPassword = 'ReviewPass#456';
  }
  return admin;
}

/* ------------------------------------------------------------- content checks */

test('every supported strand has a meaningful set of strand-specific activities', () => {
  for (const strand of STRANDS) {
    const activities = ACTIVITIES.filter((activity) => activity.strand === strand.slug);
    assert.ok(activities.length >= 3, `${strand.code} needs at least 3 activities, found ${activities.length}`);
    const categories = new Set(activities.map((activity) => activity.targetCategory));
    assert.ok(categories.size >= 2, `${strand.code} activities must cover at least two dimensions`);
    assert.ok(activities.every((activity) => activity.instructions.length > 60));
  }
  const stranded = ACTIVITIES.filter(
    (activity) => activity.strand !== undefined && !STRANDS.some((strand) => strand.slug === activity.strand)
  );
  assert.equal(stranded.length, 0);
});

test('progress never counts drafts or returned work as complete, and empty programmes are 0%', () => {
  const empty = calculateProgress([]);
  assert.equal(empty.percent, 0);
  assert.equal(empty.hasActivities, false);
  const pending = calculateProgress(['submitted', 'in_progress', 'needs_revision', 'under_review']);
  assert.equal(pending.completed, 0);
  assert.equal(pending.percent, 0);
  const mixed = calculateProgress(['needs_revision', 'completed', 'completed', 'in_progress']);
  assert.equal(mixed.completed, 2);
  assert.equal(mixed.percent, 50);
});

/* ------------------------------------------------------------- questionnaires */

test('each grade has its own published questionnaire version and length', async () => {
  const six = await questionnaireFor('Grade 6');
  const seven = await questionnaireFor('Grade 7');
  const eight = await questionnaireFor('Grade 8');
  const nine = await questionnaireFor('Grade 9');
  assert.equal(six.version, '6.0');
  assert.equal(seven.version, '7.0');
  assert.equal(eight.version, '8.0');
  assert.equal(nine.version, '9.0');
  assert.equal(six.questions.length, 10);
  assert.equal(seven.questions.length, 14);
  assert.equal(nine.questions.length, 20);
  assert.match(six.title, /Exploration/);
  assert.match(nine.title, /Preparation/);
  assert.ok(new Set(six.questions.map((q) => q.code)).size < new Set(nine.questions.map((q) => q.code)).size);
});

/* ------------------------------------------------------------- the workflow */

let student;
let otherStudent;
let assessmentId;
let program;

test('a student with a stored grade but no confirmation timestamp can confirm the same grade', async () => {
  student = await registerStudent('confirm@program.local', 'Grade 8');
  assert.ok(student.profile.gradeConfirmedAt);

  db.prepare('UPDATE profiles SET grade_confirmed_at = NULL WHERE user_id = ?').run(student.id);
  const me = await student.client.request('GET', '/api/auth/me');
  assert.equal(me.body.profile.gradeLevel, 'Grade 8');
  assert.equal(me.body.profile.gradeConfirmedAt, null);

  const confirm = await student.client.request('PUT', '/api/profile', {
    name: 'Student confirm',
    gradeLevel: 'Grade 8',
    school: 'Sample High School'
  });
  assert.equal(confirm.status, 200);
  assert.ok(confirm.body.profile.gradeConfirmedAt, 'confirming the same grade must store a timestamp');
  assert.equal((await student.client.request('GET', '/api/dashboard')).status, 200);
});

test('programme activities come from the selected strand only', async () => {
  assessmentId = await completePreAssessment(student.client, 'ict');
  const generated = await student.client.request('POST', '/api/programs/generate', {});
  assert.equal(generated.status, 201);
  program = generated.body.program;
  assert.equal(program.strandSlug, 'ict');
  assert.ok(program.activities.length >= 2);
  assert.ok(program.activities.every((activity) => activity.strandSlug === 'ict'));

  const otherStrandTitles = new Set(
    ACTIVITIES.filter((activity) => activity.strand && activity.strand !== 'ict').map((activity) => activity.title)
  );
  assert.ok(program.activities.every((activity) => !otherStrandTitles.has(activity.title)));
});

test('a draft saves, survives re-login, and does not count as complete', async () => {
  const activity = program.activities[0];
  const draft = await student.client.request('POST', `/api/program-activities/${activity.id}/draft`, {
    answer: 'I started the page and wrote the structure, but I still need to test it on a phone.'
  });
  assert.equal(draft.status, 200);
  assert.equal(draft.body.submission.status, 'draft');

  await student.client.request('POST', '/api/auth/logout');
  await student.client.request('POST', '/api/auth/login', {
    email: 'confirm@program.local',
    password: 'Program#2026aa'
  });
  const reopen = await student.client.request('GET', `/api/program-activities/${activity.id}`);
  assert.equal(reopen.status, 200);
  assert.equal(reopen.body.submission.status, 'draft');
  assert.match(reopen.body.submission.answer, /test it on a phone/);

  const current = await student.client.request('GET', '/api/programs/current');
  assert.equal(current.body.program.progress.completed, 0);
  assert.equal(current.body.program.progress.inProgress, 1);
});

test('submitting validates work, attachments and the activity self-check', async () => {
  const activity = program.activities.find((row) => row.check?.length) ?? null;
  assert.ok(activity, 'the ICT programme includes an activity with a self-check');

  const short = await student.client.request('POST', `/api/program-activities/${activity.id}/submit`, {
    answer: 'too short'
  });
  assert.equal(short.status, 400);

  const badType = await student.client.request('POST', `/api/program-activities/${activity.id}/submit`, {
    answer: 'A complete answer that is long enough to be checked automatically.',
    attachment: {
      name: 'malware.exe',
      type: 'application/x-msdownload',
      size: 10,
      data: 'data:application/x-msdownload;base64,AAAA'
    }
  });
  assert.equal(badType.status, 400);

  const tooLarge = await student.client.request('POST', `/api/program-activities/${activity.id}/submit`, {
    answer: 'A complete answer that is long enough to be checked automatically.',
    attachment: {
      name: 'scan.pdf',
      type: 'application/pdf',
      size: 3 * 1024 * 1024,
      data: 'data:application/pdf;base64,AAAA'
    }
  });
  assert.equal(tooLarge.status, 400);

  const incompleteCheck = await student.client.request('POST', `/api/program-activities/${activity.id}/submit`, {
    answer: 'I built the page and tested it at phone width, but I skipped the self-check questions.'
  });
  assert.equal(incompleteCheck.status, 200);
  assert.equal(incompleteCheck.body.submission.status, 'needs_revision');
  assert.match(incompleteCheck.body.submission.feedback, /self-check/i);

  const passed = await student.client.request('POST', `/api/program-activities/${activity.id}/submit`, {
    answer: 'I built the page, tested it at phone width, and fixed the overflow I found.',
    responses: activity.check.map((question) => question.answer),
    attachment: {
      name: 'evidence.txt',
      type: 'text/plain',
      size: 12,
      data: 'data:text/plain;base64,aGVsbG8gd29ybGQ='
    }
  });
  assert.equal(passed.status, 200);
  assert.equal(passed.body.submission.status, 'approved');
  assert.equal(passed.body.submission.revision, 2);
  assert.ok(passed.body.submission.reviewedAt);
  assert.match(passed.body.submission.feedback, /completion|self-check/i);
  assert.equal(passed.body.submission.attachment.name, 'evidence.txt');

  const after = await student.client.request('GET', '/api/programs/current');
  assert.equal(after.body.program.progress.completed, 1);
  assert.equal(
    after.body.program.activities.find((row) => row.id === activity.id).status,
    'completed'
  );

  const locked = await student.client.request('POST', `/api/program-activities/${activity.id}/draft`, {
    answer: 'Trying to change work after the automatic completion check.'
  });
  assert.equal(locked.status, 409);
});

test('a student cannot read or write another student’s programme activity', async () => {
  otherStudent = await registerStudent('other@program.local');
  await completePreAssessment(otherStudent.client, 'sports');
  const otherProgram = (await otherStudent.client.request('POST', '/api/programs/generate', {})).body.program;
  assert.ok(otherProgram.activities.every((activity) => activity.strandSlug === 'sports'));

  const peek = await otherStudent.client.request('GET', `/api/program-activities/${program.activities[0].id}`);
  assert.equal(peek.status, 404);
  const hijack = await otherStudent.client.request('POST', `/api/program-activities/${program.activities[0].id}/submit`, {
    answer: 'Trying to submit work on another student account, which must not be possible.'
  });
  assert.equal(hijack.status, 404);

  const own = (await student.client.request('GET', '/api/programs/current')).body.program.activities[0];
  assert.ok(own.submission, 'the owner still sees their own submission');
});

test('students cannot review work and no administrator review endpoints exist', async () => {
  const submission = (await student.client.request('GET', '/api/programs/current')).body.program.activities[0].submission;
  const selfReview = await student.client.request('POST', `/api/admin/submissions/${submission.id}/review`, {
    decision: 'approved'
  });
  assert.equal(selfReview.status, 404);
  assert.equal((await student.client.request('GET', '/api/admin/submissions')).status, 404);
  assert.equal((await client().request('GET', '/api/admin/overview')).status, 401);
});

test('approved work counts toward completion and issues a verifiable certificate', async () => {
  // Finish every remaining programme activity with a substantive answer and a
  // correct self-check where one exists. Read live statuses first: the earlier
  // submission already completed one activity.
  const live = (await student.client.request('GET', '/api/programs/current')).body.program;
  for (const activity of live.activities) {
    if (activity.status === 'completed') continue;
    const res = await student.client.request('POST', `/api/program-activities/${activity.id}/submit`, {
      answer: completeAnswer(activity),
      responses: activity.check ? activity.check.map((question) => question.answer) : []
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.submission.status, 'approved');
  }

  const current = await student.client.request('GET', `/api/programs/${program.id}`);
  assert.equal(current.body.program.progress.percent, 100);
  assert.equal(current.body.program.status, 'completed');

  const certificates = await student.client.request('GET', '/api/certificates');
  assert.equal(certificates.status, 200);
  assert.equal(certificates.body.completion.met, true);
  assert.ok(certificates.body.certificates.length >= 1, 'the certificate is issued when requirements are met');

  const certificate = certificates.body.certificates[0];
  assert.match(certificate.code, /^SP-/);

  const verify = await client().request('GET', `/api/certificates/verify/${certificate.code}`);
  assert.equal(verify.status, 200);
  assert.equal(verify.body.valid, true);
  assert.ok(verify.body.certificate.holder);
  assert.ok(!Object.prototype.hasOwnProperty.call(verify.body.certificate, 'email'));
  assert.ok(!Object.prototype.hasOwnProperty.call(verify.body.certificate, 'userId'));
});

test('administrators can read aggregate counts but never an individual record', async () => {
  const admin = await adminClient();

  const oldRoutes = [
    '/api/admin/students',
    `/api/admin/students/${student.id}`,
    '/api/admin/submissions',
    '/api/admin/guidance/queue'
  ];
  for (const route of oldRoutes) {
    assert.equal((await admin.request('GET', route)).status, 404, `${route} must not exist`);
  }

  const overview = await admin.request('GET', '/api/admin/overview');
  assert.equal(overview.status, 200);
  assert.ok(overview.body.counts.students >= 2);
  assert.equal(overview.body.recentAssessments, undefined);
  assert.equal(overview.body.recentRegistrations, undefined);
  assert.ok(!JSON.stringify(overview.body).includes('confirm@program.local'));
  assert.ok(!JSON.stringify(overview.body).includes('Student confirm'));

  const analytics = await admin.request('GET', '/api/admin/analytics');
  assert.equal(analytics.status, 200);
  assert.ok(analytics.body.students >= 2);
  assert.ok(!JSON.stringify(analytics.body).includes('confirm@program.local'));
  assert.ok(!JSON.stringify(analytics.body).includes('Student confirm'));

  const certificatesOverview = await admin.request('GET', '/api/admin/overview');
  assert.ok(certificatesOverview.body.counts.certificates >= 1);
  const feedback = await admin.request('GET', '/api/admin/feedback');
  assert.equal(feedback.status, 200);
  assert.ok(!JSON.stringify(feedback.body).includes('confirm@program.local'));
});

test('academic records are owner-only and never claim school verification', async () => {
  const created = await student.client.request('POST', '/api/academics', {
    schoolYear: '2025-2026',
    gradeLevel: 'Grade 8',
    subject: 'Mathematics',
    firstGrading: 88,
    secondGrading: 91,
    finalGrade: 90,
    source: 'Report card',
    reference: 'My own copy',
    verificationStatus: 'school_verified'
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.record.verificationStatus, 'self_reported');
  assert.equal(created.body.record.average, 90);

  const mine = await student.client.request('GET', '/api/academics');
  assert.equal(mine.body.records.length, 1);
  assert.equal(mine.body.summary.strongest.subject, 'Mathematics');

  const theirs = await otherStudent.client.request('GET', '/api/academics');
  assert.equal(theirs.body.records.length, 0, 'another student cannot see these records');
  assert.equal(
    (await otherStudent.client.request('PUT', `/api/academics/${created.body.record.id}`, {
      schoolYear: '2025-2026',
      gradeLevel: 'Grade 8',
      subject: 'Science',
      firstGrading: 99
    })).status,
    404
  );
  assert.equal((await otherStudent.client.request('DELETE', `/api/academics/${created.body.record.id}`)).status, 404);

  const admin = await adminClient();
  assert.equal((await admin.request('GET', '/api/admin/academics')).status, 404);
  assert.equal((await admin.request('GET', `/api/academics/${created.body.record.id}`)).status, 404);
});

test('feedback is anonymous and redacted for administrators', async () => {
  const sent = await student.client.request('POST', '/api/feedback', {
    rating: 5,
    message: 'Contact me at student@example.com or 09171234567. The academic charts helped a lot.'
  });
  assert.equal(sent.status, 201);

  const admin = await adminClient();
  const list = await admin.request('GET', '/api/admin/feedback');
  assert.equal(list.status, 200);
  assert.ok(list.body.total >= 1);
  assert.equal(list.body.reviews.length, 1);
  assert.match(list.body.reviews[0].message, /\[email removed\]/);
  assert.match(list.body.reviews[0].message, /\[number removed\]/);
  assert.ok(!JSON.stringify(list.body).includes('student@example.com'));
  assert.ok(!JSON.stringify(list.body).includes('09171234567'));
  assert.equal('userId' in list.body.reviews[0], false);
  assert.equal('author' in list.body.reviews[0], false);

  // The raw identifying text is never stored, even in the message column.
  const storedFeedback = db.prepare('SELECT message, redacted_message FROM feedback_entries').all();
  assert.ok(storedFeedback.length >= 1);
  assert.ok(!JSON.stringify(storedFeedback).includes('student@example.com'));
  assert.ok(!JSON.stringify(storedFeedback).includes('09171234567'));

  // The database table itself has no account column to join back to.
  const columns = db.prepare('PRAGMA table_info(feedback_entries)').all().map((column) => column.name);
  assert.ok(!columns.includes('user_id'));
  assert.ok(!columns.includes('email'));
});

test('the Grade 6 assessment uses the Grade 6 questionnaire', async () => {
  const young = await registerStudent('explorer@program.local', 'Grade 6');
  const start = await young.client.request('POST', '/api/assessments', { type: 'pre' });
  assert.equal(start.status, 201);
  assert.equal(start.body.assessment.questionnaireVersion, '6.0');

  const dashboard = await young.client.request('GET', '/api/dashboard');
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.body.stage.stage, 'Exploration');
  assert.equal(dashboard.body.completion.met, false);
  assert.equal(dashboard.body.academics.hasData, false);
  assert.ok(Array.isArray(dashboard.body.growth) && dashboard.body.growth.length === 4);
});

test('changing strand builds a new programme and keeps earlier approved work on record', async () => {
  const reselect = await student.client.request('POST', `/api/assessments/${assessmentId}/selection`, {
    strandSlug: 'arts-design'
  });
  assert.equal(reselect.status, 200);

  const generated = await student.client.request('POST', '/api/programs/generate', {});
  assert.equal(generated.status, 201);
  const rebuilt = generated.body.program;
  assert.equal(rebuilt.strandSlug, 'arts-design');
  assert.ok(rebuilt.activities.every((activity) => activity.strandSlug === 'arts-design'));
  assert.notEqual(rebuilt.id, program.id);

  const previous = await student.client.request('GET', `/api/programs/${program.id}`);
  // A fully completed programme keeps its completed status; an unfinished one
  // is archived. In both cases the approved history stays on record.
  assert.ok(['archived', 'completed'].includes(previous.body.program.status));
  assert.equal(previous.body.program.progress.completed, program.activities.length);
});
