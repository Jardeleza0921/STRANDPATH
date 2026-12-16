import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const SCHEMA_VERSION = 9;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('student','admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended')),
  email_verified_at TEXT,
  must_change_password INTEGER NOT NULL DEFAULT 0,
  expired_at TEXT,
  google_sub TEXT,
  created_at TEXT NOT NULL,
  last_login_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google ON users(google_sub) WHERE google_sub IS NOT NULL;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  grade_level TEXT,
  grade_confirmed_at TEXT,
  grade_enrolled_year INTEGER,
  grade9_enrolled_year INTEGER,
  account_expires_at TEXT,
  school TEXT,
  city TEXT,
  interests TEXT,
  strengths TEXT,
  goals TEXT,
  learning_preference TEXT,
  career_interest TEXT,
  selected_strand TEXT,
  avatar_data TEXT,
  theme TEXT NOT NULL DEFAULT 'green',
  consent_at TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS questionnaires (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  version TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  grade_level TEXT,
  status TEXT NOT NULL CHECK(status IN ('draft','active','archived')),
  validation_status TEXT NOT NULL DEFAULT 'published',
  validated_at TEXT,
  change_notes TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  activated_at TEXT
);

CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  questionnaire_id INTEGER NOT NULL REFERENCES questionnaires(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  section TEXT NOT NULL,
  dimension TEXT,
  prompt TEXT NOT NULL,
  helper TEXT,
  kind TEXT NOT NULL CHECK(kind IN ('single','multi','scale')),
  max_choices INTEGER,
  weight REAL NOT NULL DEFAULT 1,
  enabled INTEGER NOT NULL DEFAULT 1,
  order_index INTEGER NOT NULL,
  validation_status TEXT NOT NULL DEFAULT 'technical-draft',
  UNIQUE(questionnaire_id, code)
);

CREATE TABLE IF NOT EXISTS question_options (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  label TEXT NOT NULL,
  hint TEXT,
  scores TEXT NOT NULL DEFAULT '{}',
  order_index INTEGER NOT NULL,
  UNIQUE(question_id, code)
);

CREATE TABLE IF NOT EXISTS strands (
  slug TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  track TEXT NOT NULL,
  tagline TEXT,
  summary TEXT,
  interests TEXT,
  skills TEXT,
  learn TEXT,
  suited TEXT,
  college TEXT,
  careers TEXT,
  considerations TEXT,
  weights TEXT NOT NULL DEFAULT '{}',
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS assessments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK(type IN ('pre','post')),
  questionnaire_id INTEGER NOT NULL REFERENCES questionnaires(id),
  algorithm_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('in_progress','submitted')),
  answers TEXT NOT NULL DEFAULT '{}',
  result TEXT,
  started_at TEXT NOT NULL,
  submitted_at TEXT,
  selected_strand TEXT,
  selected_at TEXT,
  baseline_assessment_id INTEGER REFERENCES assessments(id)
);
CREATE INDEX IF NOT EXISTS idx_assessments_user ON assessments(user_id, started_at DESC);

CREATE TABLE IF NOT EXISTS assessment_scores (
  assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  raw REAL NOT NULL,
  maximum REAL NOT NULL,
  normalized REAL NOT NULL,
  PRIMARY KEY(assessment_id, category)
);

CREATE TABLE IF NOT EXISTS recommendations (
  assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  strand_slug TEXT NOT NULL,
  rank INTEGER NOT NULL,
  score REAL NOT NULL,
  match_level TEXT NOT NULL,
  explanation TEXT NOT NULL,
  evidence TEXT NOT NULL,
  PRIMARY KEY(assessment_id, strand_slug)
);

CREATE TABLE IF NOT EXISTS activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  target_category TEXT NOT NULL,
  strand_slug TEXT,
  tier TEXT NOT NULL CHECK(tier IN ('foundation','core','stretch')),
  difficulty INTEGER NOT NULL,
  minutes INTEGER NOT NULL,
  objectives TEXT NOT NULL,
  instructions TEXT NOT NULL,
  completion_criteria TEXT NOT NULL,
  check_questions TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS programs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  goal TEXT NOT NULL,
  strand_slug TEXT NOT NULL,
  target_categories TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','completed','archived')),
  reassessment_after_days INTEGER NOT NULL DEFAULT 28,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS program_activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  activity_id INTEGER NOT NULL REFERENCES activities(id),
  sequence INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK(status IN ('not_started','in_progress','completed')),
  started_at TEXT,
  completed_at TEXT,
  check_score REAL,
  reflection TEXT,
  response TEXT,
  UNIQUE(program_id, activity_id)
);

CREATE TABLE IF NOT EXISTS activity_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  program_activity_id INTEGER NOT NULL UNIQUE REFERENCES program_activities(id) ON DELETE CASCADE,
  program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_id INTEGER NOT NULL REFERENCES activities(id),
  strand_slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','submitted','under_review','needs_revision','approved')),
  answer TEXT NOT NULL DEFAULT '',
  attachment_name TEXT,
  attachment_type TEXT,
  attachment_size INTEGER,
  attachment_data TEXT,
  revision INTEGER NOT NULL DEFAULT 0,
  submitted_at TEXT,
  reviewed_at TEXT,
  reviewer_id INTEGER REFERENCES users(id),
  reviewer_name TEXT,
  feedback TEXT,
  evaluation_json TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_submissions_user ON activity_submissions(user_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON activity_submissions(status, submitted_at DESC);

CREATE TABLE IF NOT EXISTS activity_submission_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_id INTEGER NOT NULL REFERENCES activity_submissions(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK(action IN ('draft_saved','submitted','review_started','approved','returned')),
  actor_id INTEGER REFERENCES users(id),
  actor_role TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_submission_events ON activity_submission_events(submission_id, created_at);

-- Append-only evaluation history. Each automatic check keeps its own row so a
-- later attempt never overwrites an earlier score or version.
CREATE TABLE IF NOT EXISTS activity_evaluation_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_id INTEGER NOT NULL REFERENCES activity_submissions(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  rubric_version TEXT,
  evaluation_status TEXT NOT NULL,
  score REAL,
  max_score REAL,
  percent REAL,
  previous_status TEXT,
  reason TEXT,
  evaluation_json TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_evaluation_history ON activity_evaluation_history(submission_id, created_at);

CREATE TABLE IF NOT EXISTS academic_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  school_year TEXT NOT NULL,
  grade_level TEXT NOT NULL CHECK(grade_level IN ('Grade 6','Grade 7','Grade 8','Grade 9')),
  subject TEXT NOT NULL,
  first_grading REAL,
  second_grading REAL,
  third_grading REAL,
  fourth_grading REAL,
  final_grade REAL,
  source TEXT NOT NULL DEFAULT 'My own record',
  verification_status TEXT NOT NULL DEFAULT 'self_reported' CHECK(verification_status IN ('self_reported','school_verified')),
  reference TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_academic_records_user ON academic_records(user_id, school_year, grade_level);

-- Anonymous feedback deliberately has no user_id, email or account reference.
CREATE TABLE IF NOT EXISTS feedback_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  message TEXT NOT NULL DEFAULT '',
  redacted_message TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS certificates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  program TEXT NOT NULL,
  grade_level TEXT,
  requirements TEXT NOT NULL,
  issued_at TEXT NOT NULL,
  revoked_at TEXT,
  revoke_reason TEXT
);
CREATE INDEX IF NOT EXISTS idx_certificates_user ON certificates(user_id, issued_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_certificates_code ON certificates(code);

CREATE TABLE IF NOT EXISTS certificate_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  certificate_id INTEGER NOT NULL REFERENCES certificates(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL
);

-- Technical metadata only: never student answers, prompts or reports.
CREATE TABLE IF NOT EXISTS system_technical_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event TEXT NOT NULL,
  outcome TEXT NOT NULL,
  latency_ms INTEGER,
  detail TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_review','resolved','closed')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('low','normal','high')),
  assigned_to INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS support_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  author_id INTEGER REFERENCES users(id),
  author_role TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  target TEXT,
  details TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS email_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK(purpose IN ('verify','reset')),
  token_hash TEXT NOT NULL UNIQUE,
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_email_tokens_user ON email_tokens(user_id, purpose);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  href TEXT,
  read_at TEXT,
  dismissed_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
  audience TEXT NOT NULL DEFAULT 'all' CHECK(audience IN ('all','students','admins','grades')),
  grade_levels TEXT NOT NULL DEFAULT '[]',
  pinned INTEGER NOT NULL DEFAULT 0,
  image_url TEXT,
  attachment_url TEXT,
  links TEXT NOT NULL DEFAULT '[]',
  publish_at TEXT,
  published_at TEXT,
  notified_at TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_announcements_status ON announcements(status, publish_at);
`;

export function openDb(path = process.env.DB_PATH || 'server/data/strandpath.db') {
  if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA journal_mode = WAL');
  migrate(db);
  return db;
}

export function migrate(db) {
  db.exec(SCHEMA);
  // Additive migrations for databases created by earlier versions.
  const additions = [
    ['users', 'email_verified_at', 'TEXT'],
    ['users', 'must_change_password', 'INTEGER NOT NULL DEFAULT 0'],
    ['users', 'google_sub', 'TEXT'],
    ['users', 'expired_at', 'TEXT'],
    ['profiles', 'theme', "TEXT NOT NULL DEFAULT 'green'"],
    ['profiles', 'grade_confirmed_at', 'TEXT'],
    ['profiles', 'grade_enrolled_year', 'INTEGER'],
    ['profiles', 'grade9_enrolled_year', 'INTEGER'],
    ['profiles', 'account_expires_at', 'TEXT'],
    ['profiles', 'avatar_data', 'TEXT'],
    ['questionnaires', 'validation_status', "TEXT NOT NULL DEFAULT 'published'"],
    ['questionnaires', 'validated_at', 'TEXT'],
    ['questionnaires', 'change_notes', 'TEXT'],
    ['activities', 'strand_slug', 'TEXT'],
    ['questionnaires', 'grade_level', 'TEXT'],
    ['activity_submissions', 'evaluation_json', 'TEXT'],
    ['notifications', 'kind', 'TEXT'],
    ['notifications', 'href', 'TEXT'],
    ['notifications', 'dismissed_at', 'TEXT'],
    ['announcements', 'notified_at', 'TEXT'],
    ['activity_evaluation_history', 'previous_status', 'TEXT'],
    ['activity_evaluation_history', 'reason', 'TEXT']
  ];
  for (const [table, column, definition] of additions) {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all();
    if (!columns.some((c) => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  }
  // Earlier versions supported Grade 10-12. Those grades are out of scope now,
  // so the stored value is cleared and the student confirms Grade 6-9 again.
  db.exec("UPDATE profiles SET grade_level = NULL WHERE grade_level IN ('Grade 10','Grade 11','Grade 12')");
  // The administrator review workflow was removed. Work that was waiting for a
  // reviewer is returned to the student with an explanation so they can submit
  // it for the automatic completion check instead of being locked forever.
  db.exec(`
    UPDATE activity_submissions
       SET status = 'needs_revision',
           feedback = 'Administrator review is no longer used. Submit this work again so the built-in rubric check can evaluate it.',
           reviewer_name = NULL,
           reviewed_at = NULL
     WHERE status IN ('submitted', 'under_review')
  `);
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google ON users(google_sub) WHERE google_sub IS NOT NULL');
  db.prepare(
    `INSERT INTO meta (key, value) VALUES ('schema_version', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(String(SCHEMA_VERSION));
}

export const now = () => new Date().toISOString();

export function recordEvaluationHistory(db, { submissionId, userId, evaluation, createdAt, previousStatus = null, reason = null }) {
  const stamp = createdAt ?? now();
  const value = evaluation ?? null;
  const status = value?.evaluationStatus
    ? value.evaluationStatus
    : value
      ? value.reviewRequired
        ? 'requires_review'
        : 'evaluated'
      : 'not_evaluated';
  return run(
    db,
    `INSERT INTO activity_evaluation_history
       (submission_id, user_id, version, rubric_version, evaluation_status, score, max_score, percent, previous_status, reason, evaluation_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    submissionId,
    userId,
    value?.version ?? 'unknown',
    value?.rubricVersion ?? null,
    status,
    value?.score ?? null,
    value?.maxScore ?? null,
    value?.percent ?? null,
    previousStatus,
    reason,
    value ? JSON.stringify(value) : null,
    stamp
  );
}

export function all(db, sql, ...params) {
  return db.prepare(sql).all(...params);
}

export function get(db, sql, ...params) {
  return db.prepare(sql).get(...params) ?? null;
}

export function run(db, sql, ...params) {
  const info = db.prepare(sql).run(...params);
  return { changes: Number(info.changes), id: Number(info.lastInsertRowid) };
}

export function tx(db, fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export const parseJson = (value, fallback) => {
  if (value === null || value === undefined || value === '') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

export function audit(db, actorId, action, target = null, details = null) {
  run(
    db,
    'INSERT INTO admin_logs (actor_id, action, target, details, created_at) VALUES (?, ?, ?, ?, ?)',
    actorId,
    action,
    target,
    details ? JSON.stringify(details) : null,
    now()
  );
}

export function getSetting(db, key, fallback = null) {
  const row = get(db, 'SELECT value FROM settings WHERE key = ?', key);
  return row ? parseJson(row.value, row.value) : fallback;
}

export function setSetting(db, key, value) {
  run(
    db,
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    key,
    JSON.stringify(value),
    now()
  );
}
