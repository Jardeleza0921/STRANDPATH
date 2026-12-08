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
import { calculateProgress } from '../../shared/program.js';

const dir = mkdtempSync(join(tmpdir(), 'strandpath-program-'));
const db = openDb(join(dir, 'program.db'));
seed(db, { adminName: 'Review Admin', adminEmail: 'admin@program.local', adminPassword: 'ReviewPass#123' });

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

const questionnaire = await (async () => {
  const res = await client().request('GET', '/api/questionnaire/active');
  return res.body;
})();

function answersFor() {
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

async function completePreAssessment(c, strandSlug) {
  const start = await c.request('POST', '/api/assessments', { type: 'pre' });
  assert.equal(start.status, 201);
  const id = start.body.assessment.id;
  const submit = await c.request('POST', `/api/assessments/${id}/submit`, { answers: answersFor() });
  assert.equal(submit.status, 200);
  const select = await c.request('POST', `/api/assessments/${id}/selection`, { strandSlug });
  assert.equal(select.status, 200);
  return id;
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
  // Dimension-first activities must never claim a strand.
  const stranded = ACTIVITIES.filter((activity) => activity.strand !== undefined && !STRANDS.some((s) => s.slug === activity.strand));
  assert.equal(stranded.length, 0);
});

test('progress never counts drafts or pending work as complete, and empty programmes are 0%', () => {
  const empty = calculateProgress([]);
  assert.equal(empty.percent, 0);
  assert.equal(empty.hasActivities, false);
  const pending = calculateProgress(['submitted', 'in_progress', 'needs_revision', 'under_review']);
  assert.equal(pending.completed, 0);
  assert.equal(pending.percent, 0);
  assert.equal(pending.awaitingReview, 2);
  const mixed = calculateProgress(['submitted', 'completed', 'completed', 'in_progress']);
  assert.equal(mixed.completed, 2);
  assert.equal(mixed.percent, 50);
  assert.equal(mixed.remaining, 2);
});

/* ------------------------------------------------------------- the workflow */

let student;
let assessmentId;
let program;

test('a student with a stored grade but no confirmation timestamp can confirm the same grade', async () => {
  student = await registerStudent('confirm@program.local', 'Grade 8');
  assert.ok(student.profile.gradeConfirmedAt);

  // Reproduce an account migrated from an earlier build: valid grade, no stamp.
  db.prepare('UPDATE profiles SET grade_confirmed_at = NULL WHERE user_id = ?').run(student.id);
  const me = await student.client.request('GET', '/api/auth/me');
  assert.equal(me.body.profile.gradeLevel, 'Grade 8');
  assert.equal(me.body.profile.gradeConfirmedAt, null);

  const confirm = await student.client.request('PUT', '/api/profile', {
    name: `Student confirm`,
    gradeLevel: 'Grade 8',
    school: 'Sample High School'
  });
  assert.equal(confirm.status, 200);
  assert.ok(confirm.body.profile.gradeConfirmedAt, 'confirming the same grade must store a timestamp');

  const accessed = await student.client.request('GET', '/api/dashboard');
  assert.equal(accessed.status, 200);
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

test('submitting requires real work, validates attachments, and persists', async () => {
  const activity = program.activities[0];
  const short = await student.client.request('POST', `/api/program-activities/${activity.id}/submit`, {
    answer: 'too short'
  });
  assert.equal(short.status, 400);

  const badType = await student.client.request('POST', `/api/program-activities/${activity.id}/submit`, {
    answer: 'A complete answer that is long enough to be reviewed properly.',
    attachment: {
      name: 'malware.exe',
      type: 'application/x-msdownload',
      size: 10,
      data: 'data:application/x-msdownload;base64,AAAA'
    }
  });
  assert.equal(badType.status, 400);

  const tooLarge = await student.client.request('POST', `/api/program-activities/${activity.id}/submit`, {
    answer: 'A complete answer that is long enough to be reviewed properly.',
    attachment: {
      name: 'scan.pdf',
      type: 'application/pdf',
      size: 3 * 1024 * 1024,
      data: 'data:application/pdf;base64,AAAA'
    }
  });
  assert.equal(tooLarge.status, 400);

  const submitted = await student.client.request('POST', `/api/program-activities/${activity.id}/submit`, {
    answer: 'I built the page, tested it at phone width, and fixed the overflow I found.',
    attachment: {
      name: 'evidence.txt',
      type: 'text/plain',
      size: 12,
      data: 'data:text/plain;base64,aGVsbG8gd29ybGQ='
    }
  });
  assert.equal(submitted.status, 200);
  assert.equal(submitted.body.submission.status, 'submitted');

  // A second submission while waiting for review is refused.
  const duplicate = await student.client.request('POST', `/api/program-activities/${activity.id}/submit`, {
    answer: 'I am trying to submit the same activity twice before a review decision.'
  });
  assert.equal(duplicate.status, 409);

  const reopened = await student.client.request('GET', `/api/program-activities/${activity.id}`);
  assert.equal(reopened.body.submission.status, 'submitted');
  assert.equal(reopened.body.submission.attachment.name, 'evidence.txt');

  const current = await student.client.request('GET', '/api/programs/current');
  assert.equal(current.body.program.progress.completed, 0);
  assert.equal(current.body.program.progress.submitted, 1);
  assert.equal(current.body.program.progress.percent, 0);
});

test('a student cannot read or write another student’s programme activity', async () => {
  const other = await registerStudent('other@program.local');
  await completePreAssessment(other.client, 'sports');
  const otherProgram = (await other.client.request('POST', '/api/programs/generate', {})).body.program;
  assert.ok(otherProgram.activities.every((activity) => activity.strandSlug === 'sports'));

  const peek = await other.client.request('GET', `/api/program-activities/${program.activities[0].id}`);
  assert.equal(peek.status, 404);
  const hijack = await other.client.request('POST', `/api/program-activities/${program.activities[0].id}/submit`, {
    answer: 'Trying to submit work on another student account, which must not be possible.'
  });
  assert.equal(hijack.status, 404);

  const mySubmissions = (await student.client.request('GET', '/api/programs/current')).body.program.activities[0];
  assert.ok(mySubmissions.submission, 'the owner still sees their own submission');
});

test('students cannot approve their own work or approve anyone else’s', async () => {
  const own = await student.client.request('GET', '/api/programs/current');
  const submission = own.body.program.activities.find((activity) => activity.submission?.status === 'submitted').submission;

  const selfApprove = await student.client.request('POST', `/api/admin/submissions/${submission.id}/review`, {
    decision: 'approved'
  });
  assert.equal(selfApprove.status, 403);

  const queue = await student.client.request('GET', '/api/admin/submissions');
  assert.equal(queue.status, 403);

  const anonymous = await client().request('POST', `/api/admin/submissions/${submission.id}/review`, {
    decision: 'approved'
  });
  assert.equal(anonymous.status, 401);
});

test('an administrator reviews within their scope and approval updates progress', async () => {
  const admin = client();
  const login = await admin.request('POST', '/api/auth/login', {
    email: 'admin@program.local',
    password: 'ReviewPass#123'
  });
  assert.equal(login.status, 200);
  await admin.request('POST', '/api/auth/password', {
    currentPassword: 'ReviewPass#123',
    newPassword: 'ReviewPass#456'
  });

  const queue = await admin.request('GET', '/api/admin/submissions?status=submitted');
  assert.equal(queue.status, 200);
  const target = queue.body.submissions.find((row) => row.student.id === student.id);
  assert.ok(target, 'the reviewer sees the student submission');

  const detail = await admin.request('GET', `/api/admin/submissions/${target.id}`);
  assert.equal(detail.status, 200);
  assert.match(detail.body.submission.answer, /phone width/);
  assert.equal(detail.body.submission.attachment.name, 'evidence.txt');

  const started = await admin.request('POST', `/api/admin/submissions/${target.id}/review`, {
    decision: 'under_review'
  });
  assert.equal(started.body.submission.status, 'under_review');

  const approved = await admin.request('POST', `/api/admin/submissions/${target.id}/review`, {
    decision: 'approved',
    feedback: 'Concrete evidence and a clear fix.'
  });
  assert.equal(approved.body.submission.status, 'approved');

  const after = await student.client.request('GET', '/api/programs/current');
  assert.equal(after.body.program.progress.completed, 1);
  assert.equal(after.body.program.activities[0].status, 'completed');
  assert.match(after.body.program.activities[0].submission.feedback, /Concrete evidence/);

  const locked = await student.client.request('POST', `/api/program-activities/${program.activities[0].id}/draft`, {
    answer: 'Trying to change approved work after the decision.'
  });
  assert.equal(locked.status, 409);
});

test('returned work shows feedback, can be revised, and resubmission increments the attempt', async () => {
  const second = program.activities[1];
  const submit = await student.client.request('POST', `/api/program-activities/${second.id}/submit`, {
    answer: 'I drew the troubleshooting tree but only tested the first check on my laptop.'
  });
  assert.equal(submit.status, 200);
  const submissionId = submit.body.submission.id;

  const admin = client();
  await admin.request('POST', '/api/auth/login', {
    email: 'admin@program.local',
    password: 'ReviewPass#456'
  });
  const missingFeedback = await admin.request('POST', `/api/admin/submissions/${submissionId}/review`, {
    decision: 'needs_revision'
  });
  assert.equal(missingFeedback.status, 400);

  const returned = await admin.request('POST', `/api/admin/submissions/${submissionId}/review`, {
    decision: 'needs_revision',
    feedback: 'Test at least three checks and record the result of each.'
  });
  assert.equal(returned.body.submission.status, 'needs_revision');

  const reopen = await student.client.request('GET', `/api/program-activities/${second.id}`);
  assert.equal(reopen.body.activity.status, 'needs_revision');
  assert.match(reopen.body.submission.feedback, /at least three checks/i);

  const progressWhileReturned = await student.client.request('GET', '/api/programs/current');
  assert.equal(progressWhileReturned.body.program.progress.needsRevision, 1);
  assert.equal(progressWhileReturned.body.program.progress.completed, 1);

  const resubmit = await student.client.request('POST', `/api/program-activities/${second.id}/submit`, {
    answer: 'I tested four checks, recorded each result, and found the cable was the cause.'
  });
  assert.equal(resubmit.status, 200);
  assert.equal(resubmit.body.submission.revision, 2);
  assert.equal(resubmit.body.submission.status, 'submitted');
  assert.equal(resubmit.body.submission.feedback, null);
});

test('changing strand builds a new programme and keeps earlier work on record', async () => {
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

  const archived = await student.client.request('GET', `/api/programs/${program.id}`);
  assert.equal(archived.body.program.status, 'archived');
  assert.equal(archived.body.program.progress.completed, 1, 'approved history is preserved');
});

test('the reviewer queue is limited to authenticated staff', async () => {
  const admin = client();
  await admin.request('POST', '/api/auth/login', {
    email: 'admin@program.local',
    password: 'ReviewPass#456'
  });
  const detail = await admin.request('GET', '/api/admin/students/' + student.id);
  assert.equal(detail.status, 200);
  assert.ok(detail.body.submissions.length >= 2, 'the student record lists submissions');
  assert.ok(detail.body.programs.length >= 2, 'both programmes remain on the record');
});
