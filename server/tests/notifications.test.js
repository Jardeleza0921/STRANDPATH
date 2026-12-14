import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../db.js';
import { seed } from '../seed.js';
import { createApp } from '../app.js';

/**
 * Notification lifecycle against the real HTTP server and SQLite file:
 * event -> record -> unread count -> read -> dismiss -> persistence,
 * plus isolation between two accounts and the administrator inbox.
 */

const dir = mkdtempSync(join(tmpdir(), 'strandpath-notify-'));
const db = openDb(join(dir, 'notify.db'));
seed(db, { adminName: 'Notify Admin', adminEmail: 'notify-admin@test.local', adminPassword: 'AdminPass#123' });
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

const questionnaire = await (async () => {
  const res = await client().request('GET', '/api/questionnaire/active');
  assert.equal(res.status, 200);
  return res.body;
})();

function answersFor() {
  const answers = {};
  for (const q of questionnaire.questions) {
    if (q.kind === 'multi') answers[q.code] = q.options.slice(0, q.maxChoices ?? 2).map((o) => o.code);
    else answers[q.code] = [q.options[0].code];
  }
  return answers;
}

const first = client();
const second = client();
const admin = client();
let assessmentNotificationId = null;

test('a new account starts with its welcome notice only', async () => {
  const reg = await first.request('POST', '/api/auth/register', {
    name: 'Ana Reyes',
    email: 'ana-notify@example.com',
    password: 'Student#2026',
    consent: true,
    gradeLevel: 'Grade 8',
    school: 'Notify National High School'
  });
  assert.equal(reg.status, 201);

  const list = await first.request('GET', '/api/notifications');
  assert.equal(list.status, 200);
  assert.equal(list.body.notifications.length, 1);
  assert.equal(list.body.unread, 1);
  assert.equal(list.body.notifications[0].kind, 'general');
});

test('a submitted assessment creates one assessment notification with a destination', async () => {
  const start = await first.request('POST', '/api/assessments', { type: 'pre' });
  assert.equal(start.status, 201);
  const id = start.body.assessment.id;
  const submit = await first.request('POST', `/api/assessments/${id}/submit`, { answers: answersFor() });
  assert.equal(submit.status, 200);

  const list = await first.request('GET', '/api/notifications');
  const assessment = list.body.notifications.filter((row) => row.kind === 'assessment');
  assert.equal(assessment.length, 1, 'one record per assessment, not one per refresh');
  assert.equal(assessment[0].href, `/app/results/${id}`);
  assert.equal(assessment[0].readAt, null);
  assert.equal(list.body.unread, 2);
  assessmentNotificationId = assessment[0].id;
});

test('an individual notice can be marked read, and the count follows', async () => {
  const read = await first.request('POST', `/api/notifications/${assessmentNotificationId}/read`);
  assert.equal(read.status, 200);

  const list = await first.request('GET', '/api/notifications');
  assert.equal(list.body.unread, 1);
  assert.ok(list.body.notifications.find((row) => row.id === assessmentNotificationId).readAt);
});

test('a notice can be dismissed, and it stays dismissed after reload', async () => {
  const dismiss = await first.request('POST', `/api/notifications/${assessmentNotificationId}/dismiss`);
  assert.equal(dismiss.status, 200);

  const list = await first.request('GET', '/api/notifications');
  assert.equal(list.body.notifications.some((row) => row.id === assessmentNotificationId), false);

  const again = await first.request('GET', '/api/notifications');
  assert.equal(again.body.notifications.some((row) => row.id === assessmentNotificationId), false);
});

test('another account cannot read, dismiss or list those notices', async () => {
  const reg = await second.request('POST', '/api/auth/register', {
    name: 'Ben Cruz',
    email: 'ben-notify@example.com',
    password: 'Student#2026',
    consent: true,
    gradeLevel: 'Grade 7',
    school: 'Notify National High School'
  });
  assert.equal(reg.status, 201);

  const list = await second.request('GET', '/api/notifications');
  assert.equal(list.body.notifications.length, 1);
  assert.equal(list.body.notifications[0].kind, 'general');

  const readOther = await second.request('POST', `/api/notifications/${assessmentNotificationId}/read`);
  assert.equal(readOther.status, 404);
  const dismissOther = await second.request('POST', `/api/notifications/${assessmentNotificationId}/dismiss`);
  assert.equal(dismissOther.status, 404);
});

test('mark all read clears the unread count', async () => {
  const read = await first.request('POST', '/api/notifications/read');
  assert.equal(read.status, 200);
  const list = await first.request('GET', '/api/notifications');
  assert.equal(list.body.unread, 0);
});

test('administrators receive their own notices for a ticket and for feedback', async () => {
  const login = await admin.request('POST', '/api/auth/login', {
    email: 'notify-admin@test.local',
    password: 'AdminPass#123'
  });
  assert.equal(login.status, 200);

  const ticket = await first.request('POST', '/api/support/tickets', {
    subject: 'Question about my programme',
    category: 'Programme',
    message: 'I would like to ask how the next activity is chosen.',
    priority: 'normal'
  });
  assert.equal(ticket.status, 201);

  const feedback = await first.request('POST', '/api/feedback', { rating: 5, message: 'Clear and helpful.' });
  assert.equal(feedback.status, 201);

  const adminList = await admin.request('GET', '/api/notifications');
  const kinds = adminList.body.notifications.map((row) => row.kind);
  assert.ok(kinds.includes('ticket'), 'administrator sees the new ticket');
  assert.ok(kinds.includes('feedback'), 'administrator sees the new feedback');
  assert.equal(
    adminList.body.notifications.some((row) => row.kind === 'assessment'),
    false,
    'student assessment notices never reach the administrator'
  );

  const studentList = await first.request('GET', '/api/notifications');
  assert.equal(
    studentList.body.notifications.some((row) => row.kind === 'ticket' && row.href === '/admin/tickets'),
    false,
    'staff notices never reach the student'
  );

  const dismissRead = await admin.request('POST', '/api/notifications/dismiss-read');
  assert.equal(dismissRead.status, 200);
  const after = await admin.request('GET', '/api/notifications');
  assert.equal(after.body.notifications.filter((row) => row.readAt).length, 0);
});
