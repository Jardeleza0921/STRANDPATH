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
 * Updates and announcements against the real HTTP server: administrator-only
 * management, audience enforcement on the server, notification on publish and
 * archive behaviour.
 */

const dir = mkdtempSync(join(tmpdir(), 'strandpath-announce-'));
const db = openDb(join(dir, 'announce.db'));
seed(db, { adminName: 'Ann Admin', adminEmail: 'ann-admin@test.local', adminPassword: 'AdminPass#123' });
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

const admin = client();
const grade9 = client();
const grade7 = client();
const anonymous = client();

test.before(async () => {
  const login = await admin.request('POST', '/api/auth/login', {
    email: 'ann-admin@test.local',
    password: 'AdminPass#123'
  });
  assert.equal(login.status, 200);
  if (login.body.user.mustChangePassword) {
    const changed = await admin.request('POST', '/api/auth/password', {
      currentPassword: 'AdminPass#123',
      newPassword: 'AdminPass#456'
    });
    assert.equal(changed.status, 200);
  }
  for (const [who, email, grade] of [
    [grade9, 'ann-grade9@example.com', 'Grade 9'],
    [grade7, 'ann-grade7@example.com', 'Grade 7']
  ]) {
    const reg = await who.request('POST', '/api/auth/register', {
      name: `Student ${grade}`,
      email,
      password: 'Student#2026',
      consent: true,
      gradeLevel: grade,
      school: 'Announcement High School'
    });
    assert.equal(reg.status, 201);
  }
});

test('announcements require an account and management requires an administrator', async () => {
  assert.equal((await anonymous.request('GET', '/api/announcements')).status, 401);
  assert.equal((await grade9.request('GET', '/api/admin/announcements')).status, 403);
  const create = await grade9.request('POST', '/api/admin/announcements', {
    title: 'Not allowed',
    summary: 'Students cannot publish.',
    body: 'Students cannot publish announcements.'
  });
  assert.equal(create.status, 403);
});

test('a draft stays private until it is published', async () => {
  const created = await admin.request('POST', '/api/admin/announcements', {
    title: 'Draft maintenance notice',
    category: 'maintenance',
    summary: 'Short maintenance window on Sunday.',
    body: 'STRANDPATH will be updated on Sunday between 8 and 9 in the evening.',
    audience: 'students',
    status: 'draft'
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.announcement.status, 'draft');

  const before = await grade9.request('GET', '/api/announcements');
  assert.equal(before.status, 200);
  assert.ok(!before.body.announcements.some((item) => item.id === created.body.announcement.id));

  const published = await admin.request('POST', `/api/admin/announcements/${created.body.announcement.id}/publish`);
  assert.equal(published.status, 200);
  assert.equal(published.body.announcement.status, 'published');

  const after = await grade9.request('GET', '/api/announcements');
  assert.ok(after.body.announcements.some((item) => item.id === created.body.announcement.id));
});

test('publishing creates one notification and editing does not send it again', async () => {
  const created = await admin.request('POST', '/api/admin/announcements', {
    title: 'New curriculum reference',
    category: 'curriculum',
    summary: 'Strengthened SHS clusters are now listed.',
    body: 'The curriculum page now lists the Strengthened SHS tracks and clusters with sources.',
    audience: 'students',
    status: 'published',
    pinned: true
  });
  assert.equal(created.status, 201);
  const id = created.body.announcement.id;

  const notices = await grade9.request('GET', '/api/notifications');
  const matching = notices.body.notifications.filter((item) => item.kind === 'announcement' && item.title.includes('New curriculum reference'));
  assert.equal(matching.length, 1);

  const edited = await admin.request('PUT', `/api/admin/announcements/${id}`, {
    title: 'New curriculum reference (updated)',
    category: 'curriculum',
    summary: 'Strengthened SHS clusters are now listed.',
    body: 'The curriculum page now lists the Strengthened SHS tracks and clusters with official sources.',
    audience: 'students',
    status: 'published',
    pinned: true
  });
  assert.equal(edited.status, 200);
  const again = await grade9.request('GET', '/api/notifications');
  const stillOne = again.body.notifications.filter((item) => item.kind === 'announcement' && item.title.includes('curriculum reference'));
  assert.equal(stillOne.length, 1);
});

test('audience visibility is enforced on the server for role and grade', async () => {
  const staffOnly = await admin.request('POST', '/api/admin/announcements', {
    title: 'Staff reminder',
    category: 'reminders',
    summary: 'Review the support inbox each morning.',
    body: 'Administrators should review open support requests at the start of each day.',
    audience: 'admins',
    status: 'published'
  });
  assert.equal(staffOnly.status, 201);
  const studentList = await grade9.request('GET', '/api/announcements');
  assert.ok(!studentList.body.announcements.some((item) => item.id === staffOnly.body.announcement.id));
  const adminList = await admin.request('GET', '/api/announcements');
  assert.ok(adminList.body.announcements.some((item) => item.id === staffOnly.body.announcement.id));
  const hidden = await grade9.request('GET', `/api/announcements/${staffOnly.body.announcement.id}`);
  assert.equal(hidden.status, 404);

  const gradesOnly = await admin.request('POST', '/api/admin/announcements', {
    title: 'Grade 9 exit reminder',
    category: 'general',
    summary: 'Grade 9 records close at the end of the year.',
    body: 'Grade 9 students should review their records before the school year ends.',
    audience: 'grades',
    gradeLevels: ['Grade 9'],
    status: 'published'
  });
  assert.equal(gradesOnly.status, 201);
  const nine = await grade9.request('GET', '/api/announcements');
  const seven = await grade7.request('GET', '/api/announcements');
  assert.ok(nine.body.announcements.some((item) => item.id === gradesOnly.body.announcement.id));
  assert.ok(!seven.body.announcements.some((item) => item.id === gradesOnly.body.announcement.id));
});

test('validation rejects unsafe links and missing fields, and archive hides an announcement', async () => {
  const badLink = await admin.request('POST', '/api/admin/announcements', {
    title: 'Unsafe link test',
    category: 'general',
    summary: 'This should be rejected.',
    body: 'This announcement has an unsafe link and must not be saved.',
    audience: 'all',
    status: 'published',
    links: [{ label: 'Bad', url: 'javascript:alert(1)' }]
  });
  assert.equal(badLink.status, 400);

  const missing = await admin.request('POST', '/api/admin/announcements', {
    title: '',
    category: 'general',
    summary: '',
    body: '',
    audience: 'all'
  });
  assert.equal(missing.status, 400);

  const created = await admin.request('POST', '/api/admin/announcements', {
    title: 'Temporary notice',
    category: 'features',
    summary: 'A temporary announcement.',
    body: 'This announcement will be archived in the next step of this test.',
    audience: 'all',
    status: 'published'
  });
  assert.equal(created.status, 201);
  const archived = await admin.request('POST', `/api/admin/announcements/${created.body.announcement.id}/archive`);
  assert.equal(archived.status, 200);
  assert.equal(archived.body.announcement.status, 'archived');
  const list = await grade9.request('GET', '/api/announcements');
  assert.ok(!list.body.announcements.some((item) => item.id === created.body.announcement.id));
});

test('scheduled announcements stay hidden until their publication time', async () => {
  const future = new Date(Date.now() + 86400000).toISOString();
  const created = await admin.request('POST', '/api/admin/announcements', {
    title: 'Scheduled reminder',
    category: 'reminders',
    summary: 'This appears tomorrow.',
    body: 'This announcement has a future publication time and must stay hidden until then.',
    audience: 'all',
    status: 'published',
    publishAt: future
  });
  assert.equal(created.status, 201);
  const id = created.body.announcement.id;
  const before = await grade9.request('GET', '/api/announcements');
  assert.ok(!before.body.announcements.some((item) => item.id === id));

  const due = await admin.request('PUT', `/api/admin/announcements/${id}`, {
    title: 'Scheduled reminder',
    category: 'reminders',
    summary: 'This appears now.',
    body: 'This announcement now has a publication time in the past, so it should be visible and delivered once.',
    audience: 'all',
    status: 'published',
    publishAt: new Date(Date.now() - 60000).toISOString()
  });
  assert.equal(due.status, 200);
  const after = await grade9.request('GET', '/api/announcements');
  assert.ok(after.body.announcements.some((item) => item.id === id));
  const notices = await grade9.request('GET', '/api/notifications');
  assert.equal(notices.body.notifications.filter((item) => item.title.includes('Scheduled reminder')).length, 1);
});
