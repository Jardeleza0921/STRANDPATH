import { all, get, run, tx, now, parseJson, audit, getSetting, setSetting } from '../db.js';
import { HttpError } from '../http.js';
import { CATEGORY_KEYS, CATEGORIES } from '../../shared/content.js';
import { labelFor } from '../../shared/engine.js';
import { MIN_COHORT_SIZE, redactFeedback, suppressionNote } from '../../shared/privacy.js';
import { DEFAULT_REQUIREMENTS, normalizeRequirements } from '../../shared/certification.js';
import { notify } from '../notify.js';

const ADMIN = { auth: true, roles: ['admin'] };
const STAFF = { auth: true, roles: ['admin'] };

const text = (value, field, { min = 0, max = 2000 } = {}) => {
  if (typeof value !== 'string') throw new HttpError(400, `${field} must be text`);
  const trimmed = value.trim();
  if (trimmed.length < min) throw new HttpError(400, `${field} must be at least ${min} characters`);
  if (trimmed.length > max) throw new HttpError(400, `${field} must be at most ${max} characters`);
  return trimmed;
};

const slugify = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

function validateOptions(options) {
  if (!Array.isArray(options) || options.length < 2) throw new HttpError(400, 'A question needs at least two options');
  const seen = new Set();
  return options.map((option, index) => {
    const code = text(option.code, 'Option code', { min: 1, max: 40 });
    if (seen.has(code)) throw new HttpError(400, `Duplicate option code "${code}"`);
    seen.add(code);
    const scores = option.scores ?? {};
    if (typeof scores !== 'object' || Array.isArray(scores)) throw new HttpError(400, 'Option scores must be an object');
    for (const [key, value] of Object.entries(scores)) {
      if (!CATEGORY_KEYS.includes(key)) throw new HttpError(400, `Unknown dimension "${key}" in option scores`);
      if (typeof value !== 'number' || value < 0 || value > 5) {
        throw new HttpError(400, `Score for "${key}" must be a number between 0 and 5`);
      }
    }
    return {
      code,
      label: text(option.label, 'Option label', { min: 1, max: 300 }),
      hint: option.hint ? text(option.hint, 'Option hint', { max: 300 }) : null,
      scores,
      orderIndex: index + 1
    };
  });
}

function questionnaireRow(db, id) {
  const row = get(db, 'SELECT * FROM questionnaires WHERE id = ?', Number(id));
  if (!row) throw new HttpError(404, 'Questionnaire version not found');
  return row;
}

function assertDraft(row) {
  if (row.status === 'active') {
    throw new HttpError(409, 'The active questionnaire is read-only. Create a new version to change questions.');
  }
  if (row.status === 'archived') {
    throw new HttpError(409, 'Archived questionnaire versions are read-only.');
  }
}

/**
 * Validation gate for a questionnaire version. A version can only be published
 * (activated) after this returns no problems. Warnings are recorded but do not
 * block publication.
 */
function validateQuestionnaire(db, questionnaireId) {
  const problems = [];
  const warnings = [];
  const questions = all(
    db,
    'SELECT * FROM questions WHERE questionnaire_id = ? AND enabled = 1 ORDER BY order_index',
    questionnaireId
  );
  if (!questions.length) problems.push('The version has no enabled questions.');
  if (questions.length && questions.length < 5) warnings.push('Fewer than five questions may not cover the assessment factors.');

  const seenCodes = new Set();
  for (const question of questions) {
    const label = question.code || `question ${question.id}`;
    if (!question.code) problems.push('A question is missing its code.');
    if (seenCodes.has(question.code)) problems.push(`Duplicate question code: ${question.code}.`);
    seenCodes.add(question.code);
    if (!question.section || !String(question.section).trim()) problems.push(`${label} has no section.`);
    if (!question.prompt || String(question.prompt).trim().length < 8) problems.push(`${label} has no clear question text.`);
    if (!['single', 'multi', 'scale'].includes(question.kind)) problems.push(`${label} has an invalid answer type.`);
    if (!(Number(question.weight) > 0) || Number(question.weight) > 10) problems.push(`${label} has an invalid weight (must be between 0 and 10).`);
    if (/grade\s*1[012]\b/i.test(question.prompt ?? '')) {
      problems.push(`${label} mentions Grade 10-12, which is outside the Grade 6-9 scope.`);
    }

    const options = all(db, 'SELECT * FROM question_options WHERE question_id = ? ORDER BY order_index', question.id);
    if (!options.length) problems.push(`${label} has no answer choices.`);
    if (question.kind === 'multi' && question.max_choices) {
      if (Number(question.max_choices) < 1 || Number(question.max_choices) > options.length) {
        problems.push(`${label} has an invalid number of allowed choices.`);
      }
    }
    const optionCodes = new Set();
    for (const option of options) {
      if (!option.code) problems.push(`${label} has an answer choice without a code.`);
      if (optionCodes.has(option.code)) problems.push(`${label} has duplicate answer choice codes.`);
      optionCodes.add(option.code);
      if (!option.label || !String(option.label).trim()) problems.push(`${label} has an answer choice without a label.`);
      const scores = parseJson(option.scores, {});
      if (!scores || typeof scores !== 'object') {
        problems.push(`${label} choice "${option.code}" has invalid scores.`);
        continue;
      }
      const keys = Object.keys(scores);
      if (!keys.length) warnings.push(`${label} choice "${option.code}" is neutral and adds no factor scores.`);
      for (const key of keys) {
        if (!CATEGORY_KEYS.includes(key)) problems.push(`${label} choice "${option.code}" uses an unknown factor "${key}".`);
        if (typeof scores[key] !== 'number' || Number.isNaN(scores[key]) || scores[key] < 0) {
          problems.push(`${label} choice "${option.code}" has an invalid score for "${key}".`);
        }
      }
    }
  }

  const covered = new Set();
  for (const question of questions) {
    for (const option of all(db, 'SELECT scores FROM question_options WHERE question_id = ?', question.id)) {
      for (const key of Object.keys(parseJson(option.scores, {}))) covered.add(key);
    }
  }
  for (const key of CATEGORY_KEYS) {
    if (!covered.has(key)) warnings.push(`No answer choice scores the "${key}" factor, so that factor cannot influence results.`);
  }

  return { problems, warnings, questionCount: questions.length };
}

export function registerAdminRoutes(router, deps) {
  const { db } = deps;

  /**
   * Administrator view of a support conversation. The student's identity and
   * account are intentionally absent; replies are delivered inside the thread.
   */
  function anonymousTicketPayload(ticket) {
    return {
      id: Number(ticket.id),
      subject: redactFeedback(ticket.subject),
      category: ticket.category,
      status: ticket.status,
      priority: ticket.priority,
      createdAt: ticket.created_at,
      updatedAt: ticket.updated_at,
      messages: all(db, 'SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY created_at, id', ticket.id).map(
        (message) => ({
          id: Number(message.id),
          body: redactFeedback(message.body),
          authorRole: message.author_role === 'student' ? 'student' : 'support',
          authorName: message.author_role === 'student' ? 'Student' : 'STRANDPATH support',
          createdAt: message.created_at
        })
      )
    };
  }

  /* ------------------------------------------------------------- overview */

  router.get('/api/admin/overview', async () => {
    const count = (sql, ...params) => Number(get(db, sql, ...params)?.n ?? 0);
    const students = count("SELECT COUNT(*) AS n FROM users WHERE role = 'student'");
    const activeStudents = count(
      "SELECT COUNT(*) AS n FROM users WHERE role = 'student' AND status = 'active' AND expired_at IS NULL"
    );
    const suspendedStudents = count("SELECT COUNT(*) AS n FROM users WHERE role = 'student' AND status = 'suspended'");
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const activeUsers = {
      daily: count("SELECT COUNT(*) AS n FROM users WHERE role = 'student' AND last_login_at >= ?", dayAgo),
      weekly: count("SELECT COUNT(*) AS n FROM users WHERE role = 'student' AND last_login_at >= ?", weekAgo),
      monthly: count("SELECT COUNT(*) AS n FROM users WHERE role = 'student' AND last_login_at >= ?", monthAgo)
    };
    const gradeDistribution = {};
    for (const grade of ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Not set']) {
      const value = grade === 'Not set'
        ? count("SELECT COUNT(*) AS n FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE u.role = 'student' AND (p.grade_level IS NULL OR p.grade_level = '')")
        : count(
            "SELECT COUNT(*) AS n FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.role = 'student' AND p.grade_level = ?",
            grade
          );
      // Small cohorts are hidden so a single student is not identifiable.
      gradeDistribution[grade] = value >= MIN_COHORT_SIZE ? value : null;
    }
    const schools = count(
      "SELECT COUNT(DISTINCT school) AS n FROM profiles WHERE school IS NOT NULL AND TRIM(school) != ''"
    );
    const questionnairesPublished = count("SELECT COUNT(*) AS n FROM questionnaires WHERE status = 'active'");
    const activitiesPublished = count('SELECT COUNT(*) AS n FROM activities WHERE active = 1');
    const submitted = count("SELECT COUNT(*) AS n FROM assessments WHERE status = 'submitted'");
    const pre = count("SELECT COUNT(*) AS n FROM assessments WHERE status = 'submitted' AND type = 'pre'");
    const post = count("SELECT COUNT(*) AS n FROM assessments WHERE status = 'submitted' AND type = 'post'");
    const certificates = count('SELECT COUNT(*) AS n FROM certificates');
    const activeCertificates = count('SELECT COUNT(*) AS n FROM certificates WHERE revoked_at IS NULL');
    const feedbackTotal = count('SELECT COUNT(*) AS n FROM feedback_entries');
    const feedbackAverage = Number(get(db, 'SELECT AVG(rating) AS n FROM feedback_entries')?.n ?? 0);
    const openTickets = count("SELECT COUNT(*) AS n FROM support_tickets WHERE status IN ('open','in_review')");
    const recentLogs = all(
      db,
      `SELECT l.id, l.action, l.target, l.created_at, u.name AS actor FROM admin_logs l
       LEFT JOIN users u ON u.id = l.actor_id
       WHERE l.action NOT LIKE 'student.%' AND l.action NOT LIKE 'submission.%'
       ORDER BY l.id DESC LIMIT 8`
    ).map((l) => ({ id: Number(l.id), action: l.action, target: l.target, createdAt: l.created_at, actor: l.actor ?? 'system' }));

    return {
      body: {
        counts: {
          students,
          activeStudents,
          suspendedStudents,
          schools,
          questionnairesPublished,
          activitiesPublished,
          submitted,
          pre,
          post,
          certificates,
          activeCertificates,
          openTickets,
          activeUsers,
          gradeDistribution
        },
        feedback: { total: feedbackTotal, average: feedbackTotal ? Math.round(feedbackAverage * 10) / 10 : null },
        recentLogs,
        privacy: {
          minimumCohort: MIN_COHORT_SIZE,
          note:
            'Only aggregate counts are shown. Individual student profiles, grades, answers, submissions, certificates and growth records are not available to administrators.'
        }
      }
    };
  }, STAFF);

  router.get('/api/admin/analytics', async () => {
    const latest = all(
      db,
      `SELECT a.* FROM assessments a
       JOIN (SELECT user_id, MAX(submitted_at) AS latest FROM assessments WHERE status='submitted' AND type='pre' GROUP BY user_id) m
         ON m.user_id = a.user_id AND m.latest = a.submitted_at
       WHERE a.type = 'pre'`
    );
    const recommendationDistribution = {};
    const selectionDistribution = {};
    for (const row of latest) {
      const result = parseJson(row.result, {});
      const top = result.ranked?.[0]?.code;
      if (top) recommendationDistribution[top] = (recommendationDistribution[top] ?? 0) + 1;
      if (row.selected_strand) selectionDistribution[row.selected_strand] = (selectionDistribution[row.selected_strand] ?? 0) + 1;
    }
    const programs = all(db, 'SELECT status, COUNT(*) AS n FROM programs GROUP BY status');
    const activities = all(db, 'SELECT pa.status, COUNT(*) AS n FROM program_activities pa GROUP BY pa.status');
    const students = Number(get(db, "SELECT COUNT(*) AS n FROM users WHERE role = 'student'")?.n ?? 0);
    const preCount = Number(get(db, "SELECT COUNT(*) AS n FROM assessments WHERE status='submitted' AND type='pre'")?.n ?? 0);
    const postCount = Number(get(db, "SELECT COUNT(*) AS n FROM assessments WHERE status='submitted' AND type='post'")?.n ?? 0);
    const tasks = Number(get(db, 'SELECT COUNT(*) AS n FROM program_activities')?.n ?? 0);
    const tasksDone = Number(get(db, "SELECT COUNT(*) AS n FROM program_activities WHERE status = 'completed'")?.n ?? 0);

    const categoryTotals = new Map();
    for (const row of latest) {
      const result = parseJson(row.result, {});
      for (const category of result.categoryScores ?? []) {
        const entry = categoryTotals.get(category.key) ?? { label: category.label, sum: 0, n: 0 };
        entry.sum += Number(category.percent ?? 0);
        entry.n += 1;
        categoryTotals.set(category.key, entry);
      }
    }
    const categoryAverages = [...categoryTotals.entries()].map(([key, entry]) => ({
      key,
      label: entry.label,
      percent: entry.n ? Math.round((entry.sum / entry.n) * 10) / 10 : 0
    }));

    const latestPost = all(
      db,
      `SELECT a.* FROM assessments a
       JOIN (SELECT user_id, MAX(submitted_at) AS latest FROM assessments WHERE status='submitted' AND type='post' GROUP BY user_id) m
         ON m.user_id = a.user_id AND m.latest = a.submitted_at
       WHERE a.type = 'post'`
    );
    const preByUser = new Map(latest.map((row) => [row.user_id, row]));
    const comparisonTotals = new Map();
    for (const postRow of latestPost) {
      const preRow = preByUser.get(postRow.user_id);
      if (!preRow) continue;
      const before = new Map(
        (parseJson(preRow.result, {}).categoryScores ?? []).map((category) => [category.key, Number(category.percent ?? 0)])
      );
      for (const category of parseJson(postRow.result, {}).categoryScores ?? []) {
        if (!before.has(category.key)) continue;
        const entry = comparisonTotals.get(category.key) ?? { label: category.label, before: 0, after: 0, n: 0 };
        entry.before += before.get(category.key);
        entry.after += Number(category.percent ?? 0);
        entry.n += 1;
        comparisonTotals.set(category.key, entry);
      }
    }
    const postComparison = [...comparisonTotals.entries()].map(([key, entry]) => ({
      key,
      label: entry.label,
      before: Math.round((entry.before / entry.n) * 10) / 10,
      after: Math.round((entry.after / entry.n) * 10) / 10,
      delta: Math.round(((entry.after - entry.before) / entry.n) * 10) / 10
    }));

    const assessed = Number(get(db, "SELECT COUNT(DISTINCT user_id) AS n FROM assessments WHERE status='submitted' AND type='pre'")?.n ?? 0);
    const reassessed = Number(
      get(
        db,
        `SELECT COUNT(DISTINCT a.user_id) AS n FROM assessments a
         WHERE a.status='submitted' AND a.type='post'
           AND EXISTS (SELECT 1 FROM assessments p WHERE p.user_id = a.user_id AND p.status='submitted' AND p.type='pre')`
      )?.n ?? 0
    );
    const withProgram = Number(get(db, 'SELECT COUNT(DISTINCT user_id) AS n FROM programs')?.n ?? 0);
    const activePractice = Number(
      get(
        db,
        `SELECT COUNT(DISTINCT p.user_id) AS n FROM programs p
         JOIN program_activities pa ON pa.program_id = p.id WHERE pa.status='completed'`
      )?.n ?? 0
    );

    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const activeUsers = {
      daily: Number(get(db, "SELECT COUNT(*) AS n FROM users WHERE role='student' AND last_login_at >= ?", dayAgo)?.n ?? 0),
      weekly: Number(get(db, "SELECT COUNT(*) AS n FROM users WHERE role='student' AND last_login_at >= ?", weekAgo)?.n ?? 0),
      monthly: Number(get(db, "SELECT COUNT(*) AS n FROM users WHERE role='student' AND last_login_at >= ?", monthAgo)?.n ?? 0)
    };

    const schoolRows = all(
      db,
      `SELECT p.school AS school, COUNT(DISTINCT u.id) AS students,
              (SELECT COUNT(*) FROM assessments a JOIN profiles p2 ON p2.user_id = a.user_id
                WHERE p2.school = p.school AND a.status = 'submitted') AS assessments
       FROM users u JOIN profiles p ON p.user_id = u.id
       WHERE u.role = 'student' AND p.school IS NOT NULL AND TRIM(p.school) != ''
       GROUP BY p.school ORDER BY students DESC`
    ).map((row) => ({
      school: row.school,
      students: Number(row.students) >= MIN_COHORT_SIZE ? Number(row.students) : null,
      assessments: Number(row.students) >= MIN_COHORT_SIZE ? Number(row.assessments) : null
    }));

    const gradeEngagement = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'].map((grade) => {
      const total = Number(
        get(db, "SELECT COUNT(*) AS n FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.role='student' AND p.grade_level = ?", grade)?.n ?? 0
      );
      const assessedCount = Number(
        get(
          db,
          `SELECT COUNT(DISTINCT a.user_id) AS n FROM assessments a JOIN profiles p ON p.user_id = a.user_id
           WHERE a.status='submitted' AND p.grade_level = ?`,
          grade
        )?.n ?? 0
      );
      return {
        gradeLevel: grade,
        students: total >= MIN_COHORT_SIZE ? total : null,
        assessed: total >= MIN_COHORT_SIZE ? assessedCount : null
      };
    });

    const feedbackTotal = Number(get(db, 'SELECT COUNT(*) AS n FROM feedback_entries')?.n ?? 0);
    const feedbackAverage = Number(get(db, 'SELECT AVG(rating) AS n FROM feedback_entries')?.n ?? 0);
    const feedbackDistribution = [1, 2, 3, 4, 5].map((rating) => ({
      rating,
      count: Number(get(db, 'SELECT COUNT(*) AS n FROM feedback_entries WHERE rating = ?', rating)?.n ?? 0)
    }));
    const certificates = Number(get(db, 'SELECT COUNT(*) AS n FROM certificates')?.n ?? 0);
    const activeCertificates = Number(get(db, 'SELECT COUNT(*) AS n FROM certificates WHERE revoked_at IS NULL')?.n ?? 0);
    const technical = all(db, 'SELECT outcome, COUNT(*) AS n, AVG(latency_ms) AS latency FROM system_technical_log GROUP BY outcome');
    // Submissions per calendar month, newest six months that have records.
    // Counts only; no student identifier leaves this query.
    const timeline = all(
      db,
      `SELECT substr(submitted_at, 1, 7) AS month,
              SUM(CASE WHEN type = 'pre' THEN 1 ELSE 0 END) AS pre,
              SUM(CASE WHEN type = 'post' THEN 1 ELSE 0 END) AS post
         FROM assessments
        WHERE status = 'submitted' AND submitted_at IS NOT NULL
        GROUP BY month ORDER BY month DESC LIMIT 6`
    )
      .map((row) => ({ month: row.month, pre: Number(row.pre), post: Number(row.post) }))
      .reverse();

    return {
      body: {
        students,
        assessments: { pre: preCount, post: postCount },
        completionRate: students ? Math.round((preCount / students) * 100) : 0,
        recommendationDistribution,
        selectionDistribution,
        programs,
        activities,
        activityCompletionRate: tasks ? Math.round((tasksDone / tasks) * 100) : 0,
        reassessmentRate: preCount ? Math.round((postCount / preCount) * 100) : 0,
        categoryAverages,
        postComparison,
        engagement: { assessed, reassessed, withProgram, activePractice },
        timeline,
        activeUsers,
        schools: { total: schoolRows.length, rows: schoolRows },
        gradeEngagement,
        feedback: {
          total: feedbackTotal,
          average: feedbackTotal ? Math.round(feedbackAverage * 10) / 10 : null,
          distribution: feedbackDistribution
        },
        certificates: { total: certificates, active: activeCertificates },
        technical: technical.map((row) => ({
          outcome: row.outcome,
          count: Number(row.n),
          averageLatencyMs: row.latency === null ? null : Math.round(Number(row.latency))
        })),
        privacy: {
          minimumCohort: MIN_COHORT_SIZE,
          note: suppressionNote()
        }
      }
    };
  }, ADMIN);

  /* ------------------------------------------------ anonymous feedback */

  router.get('/api/admin/feedback', async () => {
    const rows = all(db, 'SELECT * FROM feedback_entries ORDER BY created_at DESC, id DESC LIMIT 200');
    const total = Number(get(db, 'SELECT COUNT(*) AS n FROM feedback_entries')?.n ?? 0);
    const average = Number(get(db, 'SELECT AVG(rating) AS n FROM feedback_entries')?.n ?? 0);
    return {
      body: {
        total,
        average: total ? Math.round(average * 10) / 10 : null,
        distribution: [1, 2, 3, 4, 5].map((rating) => ({
          rating,
          count: Number(get(db, 'SELECT COUNT(*) AS n FROM feedback_entries WHERE rating = ?', rating)?.n ?? 0)
        })),
        reviews: rows
          .filter((row) => String(row.redacted_message ?? '').trim().length > 0)
          .map((row) => ({
            // No account id, name, email or device metadata is stored with feedback.
            id: Number(row.id),
            rating: Number(row.rating),
            message: row.redacted_message,
            createdAt: row.created_at
          })),
        note:
          'Feedback is stored without a student identifier. Written reviews are redacted before they reach this page, and there is no lookup that can reveal an author.'
      }
    };
  }, ADMIN);

  /* --------------------------------------------- technical/AI monitoring */

  router.get('/api/admin/technical', async () => {
    const rows = all(db, 'SELECT * FROM system_technical_log ORDER BY id DESC LIMIT 200');
    const total = Number(get(db, 'SELECT COUNT(*) AS n FROM system_technical_log')?.n ?? 0);
    const succeeded = Number(get(db, "SELECT COUNT(*) AS n FROM system_technical_log WHERE outcome = 'success'")?.n ?? 0);
    const failed = Number(get(db, "SELECT COUNT(*) AS n FROM system_technical_log WHERE outcome = 'failure'")?.n ?? 0);
    const latency = get(db, 'SELECT AVG(latency_ms) AS n FROM system_technical_log');
    return {
      body: {
        totals: {
          total,
          succeeded,
          failed,
          averageLatencyMs: latency?.n === null || latency?.n === undefined ? null : Math.round(Number(latency.n))
        },
        // Technical metadata only. Student answers, prompts and reports are never logged.
        events: rows.map((row) => ({
          id: Number(row.id),
          event: row.event,
          outcome: row.outcome,
          latencyMs: row.latency_ms === null ? null : Number(row.latency_ms),
          createdAt: row.created_at
        })),
        note: 'Only technical metadata is recorded: event, outcome and latency. Student answers and AI prompts are never stored in this log.'
      }
    };
  }, ADMIN);

  /* --------------------------------------------------------- questionnaires */

  router.get('/api/admin/questionnaires', async () => {
    const versions = all(db, 'SELECT * FROM questionnaires ORDER BY created_at DESC').map((q) => ({
      id: Number(q.id),
      version: q.version,
      title: q.title,
      gradeLevel: q.grade_level ?? null,
      status: q.status,
      validationStatus: q.validation_status ?? (q.status === 'active' ? 'published' : 'draft'),
      validatedAt: q.validated_at ?? null,
      notes: q.notes,
      createdAt: q.created_at,
      activatedAt: q.activated_at,
      questionCount: Number(get(db, 'SELECT COUNT(*) AS n FROM questions WHERE questionnaire_id = ?', q.id)?.n ?? 0),
      enabledCount: Number(
        get(db, 'SELECT COUNT(*) AS n FROM questions WHERE questionnaire_id = ? AND enabled = 1', q.id)?.n ?? 0
      ),
      submissionCount: Number(
        get(db, 'SELECT COUNT(*) AS n FROM assessments WHERE questionnaire_id = ? AND status = ?', q.id, 'submitted')?.n ?? 0
      )
    }));
    const active = versions.find((v) => v.status === 'active') ?? null;
    const detail = active
      ? all(db, 'SELECT * FROM questions WHERE questionnaire_id = ? ORDER BY order_index', active.id).map((q) => ({
          id: Number(q.id),
          code: q.code,
          section: q.section,
          dimension: q.dimension,
          prompt: q.prompt,
          helper: q.helper,
          kind: q.kind,
          maxChoices: q.max_choices,
          weight: Number(q.weight),
          enabled: Boolean(q.enabled),
          validationStatus: q.validation_status,
          options: all(db, 'SELECT * FROM question_options WHERE question_id = ? ORDER BY order_index', q.id).map((o) => ({
            id: Number(o.id),
            code: o.code,
            label: o.label,
            hint: o.hint,
            scores: parseJson(o.scores, {})
          }))
        }))
      : [];
    return { body: { versions, activeQuestions: detail, categories: CATEGORY_KEYS.map((k) => ({ key: k, ...CATEGORIES[k] })) } };
  }, ADMIN);

  router.get('/api/admin/questionnaires/:id', async ({ params }) => {
    const q = questionnaireRow(db, params.id);
    const questions = all(db, 'SELECT * FROM questions WHERE questionnaire_id = ? ORDER BY order_index', q.id).map((row) => ({
      id: Number(row.id),
      code: row.code,
      section: row.section,
      dimension: row.dimension,
      prompt: row.prompt,
      helper: row.helper,
      kind: row.kind,
      maxChoices: row.max_choices,
      weight: Number(row.weight),
      enabled: Boolean(row.enabled),
      validationStatus: row.validation_status,
      options: all(db, 'SELECT * FROM question_options WHERE question_id = ? ORDER BY order_index', row.id).map((o) => ({
        id: Number(o.id),
        code: o.code,
        label: o.label,
        hint: o.hint,
        scores: parseJson(o.scores, {})
      }))
    }));
    return {
      body: {
        questionnaire: {
          id: Number(q.id),
          version: q.version,
          title: q.title,
          gradeLevel: q.grade_level ?? null,
          status: q.status,
          notes: q.notes,
          createdAt: q.created_at,
          activatedAt: q.activated_at
        },
        questions
      }
    };
  }, ADMIN);

  router.post('/api/admin/questionnaires', async ({ body, user }) => {
    const version = text(body.version, 'Version', { min: 1, max: 20 });
    const title = text(body.title, 'Title', { min: 3, max: 160 });
    const gradeLevel = body.gradeLevel ? text(body.gradeLevel, 'Grade level', { min: 7, max: 8 }) : null;
    if (gradeLevel && !['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'].includes(gradeLevel)) {
      throw new HttpError(400, 'Grade level must be Grade 6, 7, 8 or 9.');
    }
    if (get(db, 'SELECT id FROM questionnaires WHERE version = ?', version)) throw new HttpError(409, 'That version already exists');
    const source = body.cloneFrom ? questionnaireRow(db, body.cloneFrom) : null;
    const id = tx(db, () => {
      const { id: newId } = run(
        db,
        "INSERT INTO questionnaires (version, title, grade_level, status, validation_status, notes, created_at) VALUES (?, ?, ?, 'draft', 'draft', ?, ?)",
        version,
        title,
        gradeLevel,
        body.notes ? text(body.notes, 'Notes', { max: 4000 }) : source?.notes ?? '',
        now()
      );
      if (source) {
        const questions = all(db, 'SELECT * FROM questions WHERE questionnaire_id = ? ORDER BY order_index', source.id);
        for (const q of questions) {
          const { id: qid } = run(
            db,
            `INSERT INTO questions (questionnaire_id, code, section, dimension, prompt, helper, kind, max_choices, weight, enabled, order_index, validation_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            newId,
            q.code,
            q.section,
            q.dimension,
            q.prompt,
            q.helper,
            q.kind,
            q.max_choices,
            q.weight,
            q.enabled,
            q.order_index,
            'draft'
          );
          const options = all(db, 'SELECT * FROM question_options WHERE question_id = ? ORDER BY order_index', q.id);
          for (const o of options) {
            run(
              db,
              'INSERT INTO question_options (question_id, code, label, hint, scores, order_index) VALUES (?, ?, ?, ?, ?, ?)',
              qid,
              o.code,
              o.label,
              o.hint,
              o.scores,
              o.order_index
            );
          }
        }
      }
      return newId;
    });
    audit(db, user.id, 'questionnaire.create', `questionnaire:${id}`, { version, clonedFrom: source?.version ?? null });
    return { status: 201, body: { id, version, status: 'draft' } };
  }, ADMIN);

  router.post('/api/admin/questionnaires/:id/validate', async ({ params, user }) => {
    const q = questionnaireRow(db, params.id);
    const result = validateQuestionnaire(db, q.id);
    const status = result.problems.length ? 'needs_review' : 'validated';
    run(
      db,
      'UPDATE questionnaires SET validation_status = ?, validated_at = ? WHERE id = ?',
      status,
      result.problems.length ? null : now(),
      q.id
    );
    audit(db, user.id, 'questionnaire.validate', `questionnaire:${q.id}`, {
      status,
      problems: result.problems.length,
      warnings: result.warnings.length
    });
    return { body: { ok: true, status, ...result } };
  }, ADMIN);

  router.post('/api/admin/questionnaires/:id/activate', async ({ params, user }) => {
    const q = questionnaireRow(db, params.id);
    if (q.status === 'active') throw new HttpError(409, 'This version is already active');
    if ((q.validation_status ?? '') !== 'validated') {
      throw new HttpError(409, 'Validate this version before publishing it. Only validated questionnaires can be published.');
    }
    const enabled = Number(get(db, 'SELECT COUNT(*) AS n FROM questions WHERE questionnaire_id = ? AND enabled = 1', q.id)?.n ?? 0);
    if (!enabled) throw new HttpError(409, 'Add at least one enabled question before activating this version');
    const result = validateQuestionnaire(db, q.id);
    if (result.problems.length) {
      run(db, "UPDATE questionnaires SET validation_status = 'needs_review', validated_at = NULL WHERE id = ?", q.id);
      throw new HttpError(409, `This version has validation problems: ${result.problems.slice(0, 3).join(' ')}`);
    }
    tx(db, () => {
      // Only the same grade's instrument is superseded. Activating a Grade 7
      // revision must not archive the Grade 9 questionnaire.
      run(
        db,
        "UPDATE questionnaires SET status = 'archived' WHERE status = 'active' AND COALESCE(grade_level, '') = COALESCE(?, '')",
        q.grade_level ?? null
      );
      run(db, "UPDATE questionnaires SET status = 'active', activated_at = ? WHERE id = ?", now(), q.id);
    });
    audit(db, user.id, 'questionnaire.activate', `questionnaire:${q.id}`, { version: q.version, enabled });
    return { body: { ok: true, version: q.version } };
  }, ADMIN);

  router.post('/api/admin/questionnaires/:id/questions', async ({ params, body, user }) => {
    const q = questionnaireRow(db, params.id);
    assertDraft(q);
    const code = text(body.code, 'Question code', { min: 1, max: 20 });
    if (get(db, 'SELECT id FROM questions WHERE questionnaire_id = ? AND code = ?', q.id, code)) {
      throw new HttpError(409, 'A question with that code already exists in this version');
    }
    const kind = body.kind;
    if (!['single', 'multi', 'scale'].includes(kind)) throw new HttpError(400, 'Kind must be single, multi or scale');
    const options = validateOptions(body.options);
    const maxChoices = kind === 'multi' ? (body.maxChoices ? Number(body.maxChoices) : null) : null;
    if (maxChoices && (maxChoices < 1 || maxChoices > options.length)) throw new HttpError(400, 'Max choices is out of range');
    const order = Number(get(db, 'SELECT COALESCE(MAX(order_index),0) AS n FROM questions WHERE questionnaire_id = ?', q.id)?.n ?? 0) + 1;
    const dimension = body.dimension ? text(body.dimension, 'Dimension', { max: 40 }) : null;
    if (dimension && !CATEGORY_KEYS.includes(dimension)) {
      // dimension labels the item's content; it does not have to be a scored category
      if (dimension.length < 2) throw new HttpError(400, 'Invalid dimension');
    }
    const id = tx(db, () => {
      const { id: qid } = run(
        db,
        `INSERT INTO questions (questionnaire_id, code, section, dimension, prompt, helper, kind, max_choices, weight, enabled, order_index, validation_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'draft')`,
        q.id,
        code,
        text(body.section, 'Section', { min: 2, max: 60 }),
        dimension,
        text(body.prompt, 'Prompt', { min: 5, max: 400 }),
        body.helper ? text(body.helper, 'Helper', { max: 400 }) : '',
        kind,
        maxChoices,
        Number(body.weight ?? 1),
        order
      );
      for (const option of options) {
        run(
          db,
          'INSERT INTO question_options (question_id, code, label, hint, scores, order_index) VALUES (?, ?, ?, ?, ?, ?)',
          qid,
          option.code,
          option.label,
          option.hint,
          JSON.stringify(option.scores),
          option.orderIndex
        );
      }
      return qid;
    });
    audit(db, user.id, 'question.create', `question:${id}`, { version: q.version, code });
    return { status: 201, body: { id, code } };
  }, ADMIN);

  router.patch('/api/admin/questions/:id', async ({ params, body, user }) => {
    const question = get(db, 'SELECT * FROM questions WHERE id = ?', Number(params.id));
    if (!question) throw new HttpError(404, 'Question not found');
    const q = questionnaireRow(db, question.questionnaire_id);
    assertDraft(q);
    const fields = [];
    const values = [];
    if (body.prompt !== undefined) {
      fields.push('prompt = ?');
      values.push(text(body.prompt, 'Prompt', { min: 5, max: 400 }));
    }
    if (body.helper !== undefined) {
      fields.push('helper = ?');
      values.push(text(body.helper ?? '', 'Helper', { max: 400 }));
    }
    if (body.section !== undefined) {
      fields.push('section = ?');
      values.push(text(body.section, 'Section', { min: 2, max: 60 }));
    }
    if (body.enabled !== undefined) {
      fields.push('enabled = ?');
      values.push(body.enabled ? 1 : 0);
    }
    if (body.options !== undefined) {
      const options = validateOptions(body.options);
      tx(db, () => {
        run(db, 'DELETE FROM question_options WHERE question_id = ?', question.id);
        for (const option of options) {
          run(
            db,
            'INSERT INTO question_options (question_id, code, label, hint, scores, order_index) VALUES (?, ?, ?, ?, ?, ?)',
            question.id,
            option.code,
            option.label,
            option.hint,
            JSON.stringify(option.scores),
            option.orderIndex
          );
        }
      });
    }
    if (!fields.length && body.options === undefined) throw new HttpError(400, 'Nothing to update');
    if (fields.length) {
      values.push(question.id);
      run(db, `UPDATE questions SET ${fields.join(', ')} WHERE id = ?`, ...values);
    }
    audit(db, user.id, 'question.update', `question:${question.id}`, { version: q.version, fields: Object.keys(body) });
    return { body: { ok: true } };
  }, ADMIN);

  router.delete('/api/admin/questions/:id', async ({ params, user }) => {
    const question = get(db, 'SELECT * FROM questions WHERE id = ?', Number(params.id));
    if (!question) throw new HttpError(404, 'Question not found');
    const q = questionnaireRow(db, question.questionnaire_id);
    assertDraft(q);
    if (Number(get(db, 'SELECT COUNT(*) AS n FROM questions WHERE questionnaire_id = ?', q.id)?.n ?? 0) <= 1) {
      throw new HttpError(409, 'A questionnaire version must keep at least one question');
    }
    run(db, 'DELETE FROM questions WHERE id = ?', question.id);
    audit(db, user.id, 'question.delete', `question:${question.id}`, { version: q.version });
    return { body: { ok: true } };
  }, ADMIN);

  /* --------------------------------------------------------------- strands */

  router.get('/api/admin/strands', async () => ({
    body: {
      strands: all(db, 'SELECT * FROM strands ORDER BY code').map((row) => ({
        slug: row.slug,
        code: row.code,
        name: row.name,
        track: row.track,
        tagline: row.tagline,
        summary: row.summary,
        interests: parseJson(row.interests, []),
        skills: parseJson(row.skills, []),
        learn: parseJson(row.learn, []),
        suitedFor: parseJson(row.suited, []),
        collegeFields: parseJson(row.college, []),
        careerAreas: parseJson(row.careers, []),
        considerations: parseJson(row.considerations, []),
        weights: parseJson(row.weights, {}),
        active: Boolean(row.active)
      })),
      categories: CATEGORY_KEYS.map((key) => ({ key, label: CATEGORIES[key].label }))
    }
  }), ADMIN);

  router.patch('/api/admin/strands/:slug', async ({ params, body, user }) => {
    const strand = get(db, 'SELECT * FROM strands WHERE slug = ?', params.slug);
    if (!strand) throw new HttpError(404, 'Strand not found');
    const fields = [];
    const values = [];
    const setText = (column, value, options) => {
      fields.push(`${column} = ?`);
      values.push(text(value, column, options));
    };
    const setJson = (column, value) => {
      if (!Array.isArray(value)) throw new HttpError(400, `${column} must be a list`);
      fields.push(`${column} = ?`);
      values.push(JSON.stringify(value.map((item) => text(String(item), column, { max: 400 }))));
    };
    if (body.code !== undefined) setText('code', body.code, { min: 1, max: 12 });
    if (body.name !== undefined) setText('name', body.name, { min: 3, max: 120 });
    if (body.track !== undefined) setText('track', body.track, { min: 1, max: 40 });
    if (body.tagline !== undefined) setText('tagline', body.tagline, { max: 300 });
    if (body.summary !== undefined) setText('summary', body.summary, { min: 10, max: 2000 });
    if (body.interests !== undefined) setJson('interests', body.interests);
    if (body.skills !== undefined) setJson('skills', body.skills);
    if (body.learn !== undefined) setJson('learn', body.learn);
    if (body.suitedFor !== undefined) setJson('suited', body.suitedFor);
    if (body.collegeFields !== undefined) setJson('college', body.collegeFields);
    if (body.careerAreas !== undefined) setJson('careers', body.careerAreas);
    if (body.considerations !== undefined) setJson('considerations', body.considerations);
    if (body.weights !== undefined) {
      if (typeof body.weights !== 'object' || Array.isArray(body.weights)) throw new HttpError(400, 'Weights must be an object');
      const entries = Object.entries(body.weights).filter(([, v]) => Number(v) > 0);
      for (const [key, value] of entries) {
        if (!CATEGORY_KEYS.includes(key)) throw new HttpError(400, `Unknown dimension "${key}"`);
        if (typeof value !== 'number' || value < 0 || value > 1) throw new HttpError(400, 'Each weight must be between 0 and 1');
      }
      const sum = entries.reduce((s, [, v]) => s + v, 0);
      if (Math.abs(sum - 1) > 0.02) throw new HttpError(400, `Strand weights must add up to 1.0 (currently ${sum.toFixed(2)})`);
      fields.push('weights = ?');
      values.push(JSON.stringify(Object.fromEntries(entries)));
    }
    if (body.active !== undefined) {
      fields.push('active = ?');
      values.push(body.active ? 1 : 0);
    }
    if (!fields.length) throw new HttpError(400, 'Nothing to update');
    fields.push('updated_at = ?');
    values.push(now(), strand.slug);
    run(db, `UPDATE strands SET ${fields.join(', ')} WHERE slug = ?`, ...values);
    audit(db, user.id, 'strand.update', `strand:${strand.slug}`, { fields: Object.keys(body) });
    return { body: { ok: true } };
  }, ADMIN);

  /* ------------------------------------------------------------ activities */

  function activityPayload(row) {
    return {
      id: Number(row.id),
      slug: row.slug,
      title: row.title,
      type: row.type,
      strand: row.strand_slug ?? null,
      targetCategory: row.target_category,
      targetCategoryLabel: labelFor(row.target_category),
      tier: row.tier,
      difficulty: Number(row.difficulty),
      minutes: Number(row.minutes),
      objectives: parseJson(row.objectives, []),
      instructions: row.instructions,
      completionCriteria: row.completion_criteria,
      check: parseJson(row.check_questions, null),
      active: Boolean(row.active),
      attached: Number(row.attached ?? 0)
    };
  }

  router.get('/api/admin/activities', async () => ({
    body: {
      activities: all(
        db,
        `SELECT a.*, (SELECT COUNT(*) FROM program_activities pa WHERE pa.activity_id = a.id) AS attached
         FROM activities a ORDER BY a.target_category, a.difficulty, a.id`
      ).map(activityPayload),
      categories: CATEGORY_KEYS.map((key) => ({ key, label: CATEGORIES[key].label }))
    }
  }), ADMIN);

  router.post('/api/admin/activities', async ({ body, user }) => {
    const title = text(body.title, 'Title', { min: 4, max: 160 });
    const targetCategory = body.targetCategory;
    if (!CATEGORY_KEYS.includes(targetCategory)) throw new HttpError(400, 'Choose a valid target dimension');
    const tier = ['foundation', 'core', 'stretch'].includes(body.tier) ? body.tier : 'core';
    const strandSlug = body.strand ? strandSlugOrThrow(body.strand) : null;
    const slug = body.slug ? slugify(body.slug) : slugify(title);
    if (!slug) throw new HttpError(400, 'Could not derive a slug from the title');
    if (get(db, 'SELECT id FROM activities WHERE slug = ?', slug)) throw new HttpError(409, 'An activity with that slug exists');
    const check = Array.isArray(body.check) && body.check.length ? body.check : null;
    if (check) validateCheck(check);
    const { id } = run(
      db,
      `INSERT INTO activities (slug, title, type, target_category, strand_slug, tier, difficulty, minutes, objectives, instructions, completion_criteria, check_questions, active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      slug,
      title,
      text(body.type ?? 'practice', 'Type', { min: 2, max: 40 }),
      targetCategory,
      strandSlug,
      tier,
      Math.min(3, Math.max(1, Number(body.difficulty ?? 1))),
      Math.min(240, Math.max(5, Number(body.minutes ?? 20))),
      JSON.stringify(Array.isArray(body.objectives) ? body.objectives.map((o) => text(o, 'Objective', { max: 200 })) : []),
      text(body.instructions, 'Instructions', { min: 20, max: 6000 }),
      text(body.completionCriteria, 'Completion criteria', { min: 5, max: 500 }),
      check ? JSON.stringify(check) : null,
      now(),
      now()
    );
    audit(db, user.id, 'activity.create', `activity:${id}`, { slug, targetCategory });
    return { status: 201, body: { id, slug } };
  }, ADMIN);

  /** A strand-scoped activity must name a strand that exists. */
  function strandSlugOrThrow(value) {
    const slug = text(value, 'Strand', { min: 1, max: 60 });
    if (!get(db, 'SELECT slug FROM strands WHERE slug = ?', slug)) throw new HttpError(400, 'Unknown strand');
    return slug;
  }

  function validateCheck(check) {
    if (!Array.isArray(check) || check.length > 8) throw new HttpError(400, 'Knowledge check must be a list of up to 8 questions');
    for (const item of check) {
      if (!Array.isArray(item.options) || item.options.length < 2 || item.options.length > 5) {
        throw new HttpError(400, 'Each check question needs 2–5 options');
      }
      if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= item.options.length) {
        throw new HttpError(400, 'Each check question needs a valid answer index');
      }
      text(item.prompt, 'Check prompt', { min: 5, max: 400 });
      item.options.forEach((option) => text(option, 'Check option', { min: 1, max: 200 }));
    }
  }

  router.patch('/api/admin/activities/:id', async ({ params, body, user }) => {
    const activity = get(db, 'SELECT * FROM activities WHERE id = ?', Number(params.id));
    if (!activity) throw new HttpError(404, 'Activity not found');
    const fields = [];
    const values = [];
    if (body.title !== undefined) {
      fields.push('title = ?');
      values.push(text(body.title, 'Title', { min: 4, max: 160 }));
    }
    if (body.type !== undefined) {
      fields.push('type = ?');
      values.push(text(body.type, 'Type', { min: 2, max: 40 }));
    }
    if (body.targetCategory !== undefined) {
      if (!CATEGORY_KEYS.includes(body.targetCategory)) throw new HttpError(400, 'Invalid target dimension');
      fields.push('target_category = ?');
      values.push(body.targetCategory);
    }
    if (body.strand !== undefined) {
      fields.push('strand_slug = ?');
      values.push(body.strand ? strandSlugOrThrow(body.strand) : null);
    }
    if (body.tier !== undefined) {
      if (!['foundation', 'core', 'stretch'].includes(body.tier)) throw new HttpError(400, 'Invalid tier');
      fields.push('tier = ?');
      values.push(body.tier);
    }
    if (body.difficulty !== undefined) {
      fields.push('difficulty = ?');
      values.push(Math.min(3, Math.max(1, Number(body.difficulty))));
    }
    if (body.minutes !== undefined) {
      fields.push('minutes = ?');
      values.push(Math.min(240, Math.max(5, Number(body.minutes))));
    }
    if (body.objectives !== undefined) {
      fields.push('objectives = ?');
      values.push(JSON.stringify(Array.isArray(body.objectives) ? body.objectives.map((o) => text(o, 'Objective', { max: 200 })) : []));
    }
    if (body.instructions !== undefined) {
      fields.push('instructions = ?');
      values.push(text(body.instructions, 'Instructions', { min: 20, max: 6000 }));
    }
    if (body.completionCriteria !== undefined) {
      fields.push('completion_criteria = ?');
      values.push(text(body.completionCriteria, 'Completion criteria', { min: 5, max: 500 }));
    }
    if (body.check !== undefined) {
      if (body.check) validateCheck(body.check);
      fields.push('check_questions = ?');
      values.push(body.check ? JSON.stringify(body.check) : null);
    }
    if (body.active !== undefined) {
      fields.push('active = ?');
      values.push(body.active ? 1 : 0);
    }
    if (!fields.length) throw new HttpError(400, 'Nothing to update');
    fields.push('updated_at = ?');
    values.push(now(), activity.id);
    run(db, `UPDATE activities SET ${fields.join(', ')} WHERE id = ?`, ...values);
    audit(db, user.id, 'activity.update', `activity:${activity.id}`, { fields: Object.keys(body) });
    return { body: { ok: true } };
  }, ADMIN);

  /* --------------------------------------------------------------- tickets */

  router.get('/api/admin/tickets', async ({ query }) => {
    const status = query.get('status') ?? '';
    const rows = all(
      db,
      `SELECT t.*,
              (SELECT COUNT(*) FROM support_messages m WHERE m.ticket_id = t.id) AS message_count
       FROM support_tickets t
       ${status ? 'WHERE t.status = ?' : ''}
       ORDER BY CASE t.priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END, t.updated_at DESC`,
      ...(status ? [status] : [])
    );
    return {
      body: {
        tickets: rows.map((t) => ({
          id: Number(t.id),
          subject: redactFeedback(t.subject),
          category: t.category,
          status: t.status,
          priority: t.priority,
          messageCount: Number(t.message_count),
          createdAt: t.created_at,
          updatedAt: t.updated_at
        }))
      }
    };
  }, STAFF);

  router.get('/api/admin/tickets/:id', async ({ params, user }) => {
    const ticket = get(db, 'SELECT * FROM support_tickets WHERE id = ?', Number(params.id));
    if (!ticket) throw new HttpError(404, 'Ticket not found');
    audit(db, user.id, 'ticket.view', `ticket:${ticket.id}`);
    return { body: { ticket: anonymousTicketPayload(ticket) } };
  }, STAFF);

  router.patch('/api/admin/tickets/:id', async ({ params, body, user }) => {
    const ticket = get(db, 'SELECT * FROM support_tickets WHERE id = ?', Number(params.id));
    if (!ticket) throw new HttpError(404, 'Ticket not found');
    const fields = ['updated_at = ?'];
    const values = [now()];
    if (body.status !== undefined) {
      if (!['open', 'in_review', 'resolved', 'closed'].includes(body.status)) throw new HttpError(400, 'Invalid status');
      fields.push('status = ?');
      values.push(body.status);
    }
    if (body.priority !== undefined) {
      if (!['low', 'normal', 'high'].includes(body.priority)) throw new HttpError(400, 'Invalid priority');
      fields.push('priority = ?');
      values.push(body.priority);
    }
    if (body.assignedTo !== undefined) {
      const staff = get(db, "SELECT id FROM users WHERE id = ? AND role = 'admin'", Number(body.assignedTo));
      if (!staff) throw new HttpError(400, 'Assignee must be an administrator');
      fields.push('assigned_to = ?');
      values.push(staff.id);
    }
    values.push(ticket.id);
    run(db, `UPDATE support_tickets SET ${fields.join(', ')} WHERE id = ?`, ...values);
    audit(db, user.id, 'ticket.update', `ticket:${ticket.id}`, { fields: Object.keys(body) });
    if (body.status !== undefined) {
      notify(db, ticket.user_id, {
        kind: 'ticket',
        title: 'Your support request was updated',
        body: `The status of your request changed to ${String(body.status).replace('_', ' ')}.`,
        href: '/app/support/requests'
      });
    }
    return { body: { ticket: anonymousTicketPayload(get(db, 'SELECT * FROM support_tickets WHERE id = ?', ticket.id)) } };
  }, STAFF);

  router.post('/api/admin/tickets/:id/messages', async ({ params, body, user }) => {
    const ticket = get(db, 'SELECT * FROM support_tickets WHERE id = ?', Number(params.id));
    if (!ticket) throw new HttpError(404, 'Ticket not found');
    const message = text(body.body, 'Message', { min: 2, max: 4000 });
    run(
      db,
      'INSERT INTO support_messages (ticket_id, author_id, author_role, body, created_at) VALUES (?, ?, ?, ?, ?)',
      ticket.id,
      user.id,
      user.role,
      message,
      now()
    );
    run(db, "UPDATE support_tickets SET status = CASE WHEN status = 'open' THEN 'in_review' ELSE status END, updated_at = ? WHERE id = ?", now(), ticket.id);
    audit(db, user.id, 'ticket.reply', `ticket:${ticket.id}`);
    notify(db, ticket.user_id, {
      kind: 'ticket',
      title: 'Support replied to your request',
      body: 'A reply is waiting in your support requests.',
      href: '/app/support/requests'
    });
    return { body: { ticket: anonymousTicketPayload(get(db, 'SELECT * FROM support_tickets WHERE id = ?', ticket.id)) } };
  }, STAFF);

  /* --------------------------------------------------------------- settings */

  router.get('/api/admin/settings', async () => ({
    body: {
      settings: {
        retentionMonths: Number(getSetting(db, 'privacy.retentionMonths', 24)),
        supportEmail: getSetting(db, 'support.email', ''),
        notice: getSetting(db, 'system.notice', ''),
        requirements: normalizeRequirements(getSetting(db, 'graduation.requirements', DEFAULT_REQUIREMENTS))
      },
      questionnaire: get(db, "SELECT version, status, activated_at FROM questionnaires WHERE status='active'"),
      staff: all(db, "SELECT id, name, email, role FROM users WHERE role = 'admin' ORDER BY name")
    }
  }), ADMIN);

  router.put('/api/admin/settings', async ({ body, user }) => {
    const changes = [];
    if (body.retentionMonths !== undefined) {
      const months = Number(body.retentionMonths);
      if (!Number.isFinite(months) || months < 1 || months > 120) throw new HttpError(400, 'Retention must be between 1 and 120 months');
      setSetting(db, 'privacy.retentionMonths', Math.round(months));
      changes.push('privacy.retentionMonths');
    }
    if (body.supportEmail !== undefined) {
      setSetting(db, 'support.email', text(body.supportEmail, 'Support email', { max: 160 }));
      changes.push('support.email');
    }
    if (body.notice !== undefined) {
      setSetting(db, 'system.notice', text(body.notice ?? '', 'Notice', { max: 500 }));
      changes.push('system.notice');
    }
    if (body.requirements !== undefined) {
      if (!body.requirements || typeof body.requirements !== 'object') throw new HttpError(400, 'Requirements must be an object');
      setSetting(db, 'graduation.requirements', normalizeRequirements(body.requirements));
      changes.push('graduation.requirements');
    }
    if (!changes.length) throw new HttpError(400, 'Nothing to update');
    audit(db, user.id, 'settings.update', 'settings', { changes });
    return { body: { ok: true, changes } };
  }, ADMIN);

  router.get('/api/admin/logs', async ({ query }) => {
    const limit = Math.min(200, Math.max(1, Number(query.get('limit') ?? 100)));
    return {
      body: {
        logs: all(
          db,
          `SELECT l.id, l.action, l.target, l.details, l.created_at, u.name AS actor, u.role AS actor_role
           FROM admin_logs l LEFT JOIN users u ON u.id = l.actor_id ORDER BY l.id DESC LIMIT ?`,
          limit
        ).map((row) => ({
          id: Number(row.id),
          action: row.action,
          target: row.target,
          details: parseJson(row.details, null),
          createdAt: row.created_at,
          actor: row.actor ?? 'system',
          actorRole: row.actor_role ?? null
        }))
      }
    };
  }, ADMIN);

}
