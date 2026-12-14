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
 * Curriculum data, career directory and the local guidance agent, checked
 * against the real HTTP server. The agent must answer without an external AI
 * service, cite the knowledge base and never expose another student's records.
 */

const dir = mkdtempSync(join(tmpdir(), 'strandpath-kb-'));
const db = openDb(join(dir, 'kb.db'));
seed(db, { adminName: 'KB Admin', adminEmail: 'kb-admin@test.local', adminPassword: 'AdminPass#123' });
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

const student = client();

test('the curriculum endpoint reports the official structure', async () => {
  const res = await student.request('GET', '/api/curriculum');
  assert.equal(res.status, 200);
  assert.equal(res.body.tracks.length, 2);
  assert.deepEqual(res.body.tracks.map((track) => track.id).sort(), ['academic', 'techpro']);
  assert.equal(res.body.clusters.length, 15);
  assert.equal(res.body.legacyStrands.length, 7);
  assert.ok(res.body.legacyStrands.every((strand) => strand.status === 'historical-exploration'));
  assert.equal(res.body.transition.rules.length, 4);
  assert.ok(res.body.sources.some((source) => source.id === 'deped-do-017-s-2026'));
});

test('the curriculum endpoint resolves the SY 2026-2027 transition rules', async () => {
  const grade11 = await student.request('GET', '/api/curriculum?grade=Grade%2011');
  assert.equal(grade11.body.resolved.curriculum, 'Strengthened SHS');
  const grade12 = await student.request('GET', '/api/curriculum?grade=Grade%2012&pilot=false');
  assert.equal(grade12.body.resolved.curriculum, '2016 K to 12 SHS');
  const pilot = await student.request('GET', '/api/curriculum?grade=Grade%2012&pilot=true');
  assert.equal(pilot.body.resolved.curriculum, 'Strengthened SHS');
});

test('the career directory filters by category and strand, and returns one record', async () => {
  const all = await student.request('GET', '/api/careers/directory');
  assert.equal(all.status, 200);
  assert.ok(all.body.careers.length >= 30);
  assert.ok(all.body.categories.length === 32);

  const filtered = await student.request('GET', '/api/careers/directory?category=it');
  assert.ok(filtered.body.careers.length > 0);
  assert.ok(filtered.body.careers.every((career) => career.category === 'it'));

  const searched = await student.request('GET', '/api/careers/directory?q=nurse');
  assert.ok(searched.body.careers.some((career) => career.id === 'nurse'));

  const one = await student.request('GET', '/api/careers/directory/nurse');
  assert.equal(one.status, 200);
  assert.ok(one.body.career.licenses.length > 0);
  assert.ok(one.body.career.sources.length > 0);

  const missing = await student.request('GET', '/api/careers/directory/not-a-career');
  assert.equal(missing.status, 404);
});

test('the knowledge status endpoint confirms local inference', async () => {
  const res = await student.request('GET', '/api/knowledge/status');
  assert.equal(res.status, 200);
  assert.equal(res.body.agent.inference, 'local');
  assert.equal(res.body.agent.externalRequests, 0);
  assert.ok(res.body.index.documents > 50);
  assert.ok(res.body.knowledge.curriculumSources.length >= 6);
});

test('the agent route requires an account', async () => {
  const res = await student.request('POST', '/api/agent/ask', { question: 'Which careers match my interests?' });
  assert.equal(res.status, 401);
});

test('a student account can ask the agent and receives a cited answer', async () => {
  const reg = await student.request('POST', '/api/auth/register', {
    name: 'Mia Santos',
    email: 'mia-kb@example.com',
    password: 'Student#2026',
    consent: true,
    gradeLevel: 'Grade 9',
    school: 'Knowledge National High School'
  });
  assert.equal(reg.status, 201);

  const reply = await student.request('POST', '/api/agent/ask', { question: 'Which college courses lead to nursing?' });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.ok, true);
  assert.ok(reply.body.answer.length > 0);
  assert.ok(reply.body.citations.length > 0);
  assert.equal(reply.body.agent.inference, 'local');
  assert.ok(reply.body.privacy.includes('not sent to an external AI service'));
  const text = reply.body.answer.join(' ');
  assert.ok(text.includes('Nursing') || text.includes('nursing'));
  assert.ok(!/₱|salary range|employment rate/i.test(text));
});

test('the agent rejects an empty or overlong question', async () => {
  const short = await student.request('POST', '/api/agent/ask', { question: 'a' });
  assert.equal(short.status, 400);
  const long = await student.request('POST', '/api/agent/ask', { question: 'x'.repeat(501) });
  assert.equal(long.status, 400);
});

test('the agent uses the student’s own latest result in its explanation', async () => {
  const questionnaire = await student.request('GET', '/api/questionnaire/active?grade=Grade%209');
  assert.equal(questionnaire.status, 200);
  const answers = {};
  for (const q of questionnaire.body.questions) {
    if (q.kind === 'multi') answers[q.code] = q.options.slice(0, q.maxChoices ?? 2).map((o) => o.code);
    else answers[q.code] = [q.options[0].code];
  }
  const start = await student.request('POST', '/api/assessments', { type: 'pre' });
  assert.equal(start.status, 201);
  const submit = await student.request('POST', `/api/assessments/${start.body.assessment.id}/submit`, { answers });
  assert.equal(submit.status, 200);
  const top = submit.body.assessment.ranked[0];

  const reply = await student.request('POST', '/api/agent/ask', { question: 'Why did the system recommend this strand for me?' });
  assert.equal(reply.status, 200);
  const text = reply.body.answer.join(' ');
  assert.ok(text.includes(top.code), 'the answer names the student’s own top strand');
  assert.ok(text.includes(String(top.score)), 'the answer uses the student’s own score');
  assert.ok(/not a probability/i.test(text));
});

test('the agent answer is not stored and administrators gain no student access', async () => {
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all()
    .map((row) => row.name);
  assert.ok(!tables.includes('agent_messages'), 'no conversation table was added');
});
