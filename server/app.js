import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { all, get, run, tx, now, parseJson, audit, getSetting, setSetting, recordEvaluationHistory } from './db.js';
import { seed } from './seed.js';
import { createRouter, HttpError } from './router.js';
import { readJson, sendJson, sendError, securityHeaders, serveStatic } from './http.js';
import { sessionUser, pruneSessions, readCookies, createRateLimiter } from './auth.js';
import { scoreAssessment, compareResults, ALGORITHM_VERSION, labelFor } from '../shared/engine.js';
import { CATEGORIES, CATEGORY_KEYS } from '../shared/content.js';
import {
  ATTACHMENT_LIMITS,
  calculateProgress,
  deriveActivityStatus,
  isAllowedAttachmentType
} from '../shared/program.js';
import { accountExpiration, canChangeGrade, enrollmentYear, normalizeGrade } from '../shared/grades.js';
import { gradeStage, normalizeGradeLevel } from '../shared/grade-levels.js';
import {
  GRADE_LEVELS as ACADEMIC_GRADES,
  GRADE_SOURCES,
  SUBJECTS,
  growthTimeline,
  normalizeAcademicRecord,
  recordAverage,
  summarizeAcademics,
  validateAcademicRecord
} from '../shared/academics.js';
import {
  CERTIFICATE_DISCLAIMER,
  CERTIFICATE_TITLE,
  DEFAULT_REQUIREMENTS,
  certificateStatus,
  createCertificateCode,
  evaluateCompletion,
  normalizeRequirements
} from '../shared/certification.js';
import { EVALUATION_VERSION, evaluateSubmission, summarizeEvaluations } from '../shared/evaluation.js';
import { maskName, redactFeedback } from '../shared/privacy.js';
import { notify, notifyAdmins } from './notify.js';
import { registerAdminRoutes } from './routes/admin.js';
import { registerKnowledgeRoutes } from './routes/knowledge.js';
import { registerAnnouncementRoutes } from './routes/announcements.js';
import { registerAuthRoutes } from './routes/auth.js';
import { createMailer } from './mailer.js';

const VALIDATION_NOTICE =
  'This questionnaire is a technical draft reviewed for clarity and strand coverage. It has not been pilot-tested or statistically validated, so results should be read as structured guidance rather than a diagnosis or a prediction.';

/* ------------------------------------------------------------------ helpers */

const str = (value, { min = 0, max = 2000, field = 'value' } = {}) => {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') throw new HttpError(400, `${field} must be text`);
  const trimmed = value.trim();
  if (trimmed.length < min) throw new HttpError(400, `${field} must be at least ${min} characters`);
  if (trimmed.length > max) throw new HttpError(400, `${field} must be at most ${max} characters`);
  return trimmed;
};

const optionalStr = (value, max = 2000) => (value === undefined || value === null ? null : str(value, { max }));

function publicUser(user, theme = null) {
  const verifiedAt = user.email_verified_at ?? user.emailVerifiedAt ?? null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    emailVerified: Boolean(verifiedAt ?? user.emailVerified),
    emailVerifiedAt: verifiedAt,
    mustChangePassword: Boolean(user.must_change_password ?? user.mustChangePassword),
    theme: theme || user.theme || 'green'
  };
}

function getProfile(db, userId) {
  const row = get(db, 'SELECT * FROM profiles WHERE user_id = ?', userId);
  if (!row) return null;
  return {
    gradeLevel: row.grade_level,
    gradeConfirmedAt: row.grade_confirmed_at,
    gradeEnrolledYear: row.grade_enrolled_year,
    grade9EnrolledYear: row.grade9_enrolled_year,
    accountExpiresAt: row.account_expires_at,
    school: row.school,
    city: row.city,
    interests: row.interests,
    strengths: row.strengths,
    goals: row.goals,
    learningPreference: row.learning_preference,
    careerInterest: row.career_interest,
    selectedStrand: row.selected_strand,
    avatarData: row.avatar_data ?? null,
    theme: row.theme || 'green',
    consentAt: row.consent_at,
    updatedAt: row.updated_at
  };
}

function strandFromRow(row) {
  if (!row) return null;
  return {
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
  };
}

function activeStrands(db) {
  return all(db, 'SELECT * FROM strands WHERE active = 1 ORDER BY code').map(strandFromRow);
}

function questionnaireQuestions(db, questionnaireId) {
  return all(db, 'SELECT * FROM questions WHERE questionnaire_id = ? ORDER BY order_index', questionnaireId).map(
    (question) => ({
      id: Number(question.id),
      questionnaireId: Number(question.questionnaire_id),
      code: question.code,
      section: question.section,
      dimension: question.dimension,
      prompt: question.prompt,
      helper: question.helper,
      kind: question.kind,
      maxChoices: question.max_choices,
      weight: Number(question.weight),
      enabled: Boolean(question.enabled),
      orderIndex: Number(question.order_index),
      validationStatus: question.validation_status,
      options: all(
        db,
        'SELECT * FROM question_options WHERE question_id = ? ORDER BY order_index',
        question.id
      ).map((option) => ({
        id: Number(option.id),
        code: option.code,
        label: option.label,
        hint: option.hint,
        scores: parseJson(option.scores, {}),
        orderIndex: Number(option.order_index)
      }))
    })
  );
}

function activeQuestionnaire(db, grade = null) {
  const normalized = normalizeGradeLevel(grade);
  let q = normalized
    ? get(db, "SELECT * FROM questionnaires WHERE status = 'active' AND grade_level = ? LIMIT 1", normalized)
    : null;
  if (!q) q = get(db, "SELECT * FROM questionnaires WHERE status = 'active' AND grade_level IS NULL LIMIT 1");
  if (!q) q = get(db, "SELECT * FROM questionnaires WHERE status = 'active' ORDER BY grade_level LIMIT 1");
  if (!q) throw new HttpError(503, 'No active questionnaire is configured.', { code: 'NO_QUESTIONNAIRE' });
  const stage = gradeStage(q.grade_level ?? normalized ?? 'Grade 8');
  return {
    id: Number(q.id),
    version: q.version,
    title: q.title,
    notes: q.notes,
    gradeLevel: q.grade_level,
    stage: stage.stage,
    intro: stage.intro,
    readingLevel: stage.readingLevel,
    questions: questionnaireQuestions(db, q.id)
  };
}

function academicPayload(row) {
  return {
    id: Number(row.id),
    schoolYear: row.school_year,
    gradeLevel: row.grade_level,
    subject: row.subject,
    firstGrading: row.first_grading === null ? null : Number(row.first_grading),
    secondGrading: row.second_grading === null ? null : Number(row.second_grading),
    thirdGrading: row.third_grading === null ? null : Number(row.third_grading),
    fourthGrading: row.fourth_grading === null ? null : Number(row.fourth_grading),
    finalGrade: row.final_grade === null ? null : Number(row.final_grade),
    source: row.source,
    verificationStatus: row.verification_status,
    reference: row.reference,
    average: recordAverage({
      firstGrading: row.first_grading,
      secondGrading: row.second_grading,
      thirdGrading: row.third_grading,
      fourthGrading: row.fourth_grading,
      finalGrade: row.final_grade
    }),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/** The student's own completion state. Never exposed as an individual record to administrators. */
function studentCompletion(db, userId) {
  const requirements = normalizeRequirements(getSetting(db, 'graduation.requirements', DEFAULT_REQUIREMENTS));
  const submittedQuestionnaires = Number(
    get(db, "SELECT COUNT(*) AS n FROM assessments WHERE user_id = ? AND status = 'submitted'", userId)?.n ?? 0
  );
  const approvedActivities = Number(
    get(db, "SELECT COUNT(*) AS n FROM activity_submissions WHERE user_id = ? AND status = 'approved'", userId)?.n ?? 0
  );
  const academicRecords = Number(get(db, 'SELECT COUNT(*) AS n FROM academic_records WHERE user_id = ?', userId)?.n ?? 0);
  return evaluateCompletion({ submittedQuestionnaires, approvedActivities, academicRecords }, requirements);
}

function issueCertificate(db, user) {
  const existing = get(
    db,
    'SELECT * FROM certificates WHERE user_id = ? AND revoked_at IS NULL ORDER BY issued_at DESC LIMIT 1',
    user.id
  );
  if (existing) return existing;
  const completion = studentCompletion(db, user.id);
  if (!completion.met) return null;
  const profile = getProfile(db, user.id);
  const stamp = now();
  const code = createCertificateCode(`${user.id}:${stamp}:${Math.random()}`);
  const { id } = run(
    db,
    `INSERT INTO certificates (user_id, code, title, program, grade_level, requirements, issued_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    user.id,
    code,
    CERTIFICATE_TITLE,
    `${profile?.gradeLevel ?? 'Grades 6-9'} STRANDPATH programme`,
    profile?.gradeLevel ?? null,
    JSON.stringify(completion.requirements),
    stamp
  );
  run(
    db,
    'INSERT INTO certificate_events (certificate_id, action, note, created_at) VALUES (?, ?, ?, ?)',
    id,
    'issued',
    'Requirements met from the student’s own approved records.',
    stamp
  );
  notify(db, user.id, {
    kind: 'certificate',
    title: 'Your certificate is available',
    body: 'All requirements are met from your own approved records. Open My certificates to view and share it.',
    href: '/app/certificates'
  });
  return get(db, 'SELECT * FROM certificates WHERE id = ?', id);
}

/** Remove a certificate when re-evaluation shows the requirements are no longer met. */
function revokeInvalidCertificate(db, user) {
  const completion = studentCompletion(db, user.id);
  if (completion.met) return null;
  const active = get(db, 'SELECT * FROM certificates WHERE user_id = ? AND revoked_at IS NULL', user.id);
  if (!active) return null;
  const stamp = now();
  const reason = 'An activity approval was re-evaluated and no longer meets the certificate requirements.';
  run(db, 'UPDATE certificates SET revoked_at = ?, revoke_reason = ? WHERE id = ?', stamp, reason, active.id);
  run(
    db,
    'INSERT INTO certificate_events (certificate_id, action, note, created_at) VALUES (?, ?, ?, ?)',
    active.id,
    'revoked',
    reason,
    stamp
  );
  return active.id;
}

function certificatePayload(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    code: row.code,
    title: row.title,
    program: row.program,
    gradeLevel: row.grade_level,
    requirements: parseJson(row.requirements, DEFAULT_REQUIREMENTS),
    issuedAt: row.issued_at,
    revokedAt: row.revoked_at,
    status: certificateStatus(row),
    verifyUrl: `/verify/${row.code}`,
    disclaimer: CERTIFICATE_DISCLAIMER
  };
}

function assessmentRow(db, id, userId = null) {
  const row = get(db, 'SELECT * FROM assessments WHERE id = ?', id);
  if (!row) throw new HttpError(404, 'Assessment not found');
  if (userId !== null && Number(row.user_id) !== Number(userId)) throw new HttpError(404, 'Assessment not found');
  return row;
}

function assessmentSummary(db, row) {
  const result = parseJson(row.result, null);
  const top = result?.ranked?.[0] ?? null;
  const strandCount = result?.ranked?.length ?? 0;
  return {
    id: Number(row.id),
    type: row.type,
    status: row.status,
    startedAt: row.started_at,
    submittedAt: row.submitted_at,
    questionnaireVersion: get(db, 'SELECT version FROM questionnaires WHERE id = ?', row.questionnaire_id)?.version ?? null,
    algorithmVersion: row.algorithm_version,
    selectedStrand: row.selected_strand,
    algorithm: result?.algorithmVersion ?? row.algorithm_version,
    topStrand: top ? { slug: top.slug, code: top.code, name: top.name, score: top.score, level: top.level } : null,
    ranked: result?.ranked?.map((r) => ({ rank: r.rank, slug: r.slug, code: r.code, score: r.score })) ?? [],
    strandCount,
    answeredCount: result?.answeredCount ?? null,
    total: result?.total ?? null,
    hasResult: Boolean(result)
  };
}

function assessmentPayload(db, row, { includeComparison = true } = {}) {
  const result = parseJson(row.result, null);
  const questionnaire = get(db, 'SELECT version, title FROM questionnaires WHERE id = ?', row.questionnaire_id);
  const payload = {
    id: Number(row.id),
    type: row.type,
    status: row.status,
    startedAt: row.started_at,
    submittedAt: row.submitted_at,
    algorithmVersion: row.algorithm_version,
    questionnaireVersion: questionnaire?.version ?? null,
    questionnaireTitle: questionnaire?.title ?? null,
    answers: parseJson(row.answers, {}),
    selectedStrand: row.selected_strand,
    selectedAt: row.selected_at,
    baselineAssessmentId: row.baseline_assessment_id ? Number(row.baseline_assessment_id) : null,
    ...(result ?? {})
  };
  if (includeComparison && row.type === 'post' && row.baseline_assessment_id) {
    const baseline = get(db, 'SELECT * FROM assessments WHERE id = ? AND user_id = ?', row.baseline_assessment_id, row.user_id);
    if (baseline) {
      payload.comparison = compareResults(
        { assessmentId: Number(baseline.id), ...parseJson(baseline.result, {}), submittedAt: baseline.submitted_at },
        { assessmentId: Number(row.id), ...(result ?? {}), submittedAt: row.submitted_at }
      );
    }
  }
  return payload;
}

function latestSubmitted(db, userId, type = null) {
  const row = type
    ? get(
        db,
        "SELECT * FROM assessments WHERE user_id = ? AND status = 'submitted' AND type = ? ORDER BY submitted_at DESC, id DESC LIMIT 1",
        userId,
        type
      )
    : get(
        db,
        "SELECT * FROM assessments WHERE user_id = ? AND status = 'submitted' ORDER BY submitted_at DESC, id DESC LIMIT 1",
        userId
      );
  return row ?? null;
}

function submissionEvents(db, submissionId) {
  return all(
    db,
    'SELECT * FROM activity_submission_events WHERE submission_id = ? ORDER BY created_at, id',
    submissionId
  ).map((row) => ({
    id: Number(row.id),
    action: row.action,
    actorRole: row.actor_role,
    actorName: row.actor_name,
    note: row.note,
    createdAt: row.created_at
  }));
}

function evaluationHistory(db, submissionId) {
  return all(
    db,
    'SELECT * FROM activity_evaluation_history WHERE submission_id = ? ORDER BY created_at DESC, id DESC',
    submissionId
  ).map((row) => ({
    id: Number(row.id),
    version: row.version,
    rubricVersion: row.rubric_version,
          evaluationStatus: row.evaluation_status,
      score: row.score,
      maxScore: row.max_score,
      percent: row.percent,
      previousStatus: row.previous_status ?? null,
      reason: row.reason ?? null,
      createdAt: row.created_at
  }));
}

/** Submission metadata for list views; attachment bytes stay out of lists. */
function submissionPayload(db, row, { includeAttachment = false } = {}) {
  if (!row) return null;
  return {
    id: Number(row.id),
    status: row.status,
    revision: Number(row.revision),
    answer: row.answer,
    attachment: row.attachment_name
      ? {
          name: row.attachment_name,
          type: row.attachment_type,
          size: Number(row.attachment_size),
          ...(includeAttachment ? { data: row.attachment_data } : {})
        }
      : null,
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at,
    reviewerName: row.reviewer_name,
    feedback: row.feedback,
    evaluation: parseJson(row.evaluation_json, null),
    updatedAt: row.updated_at,
    ...(includeAttachment
      ? { events: submissionEvents(db, row.id), history: evaluationHistory(db, row.id) }
      : {})
  };
}

function programPayload(db, program) {
  const submissions = all(db, 'SELECT * FROM activity_submissions WHERE program_id = ?', program.id);
  const byProgramActivity = new Map(submissions.map((row) => [Number(row.program_activity_id), row]));
  const activities = all(
    db,
    `SELECT pa.*, a.slug, a.title, a.type, a.target_category, a.strand_slug, a.tier, a.difficulty, a.minutes,
            a.objectives, a.instructions, a.completion_criteria, a.check_questions
     FROM program_activities pa JOIN activities a ON a.id = pa.activity_id
     WHERE pa.program_id = ? ORDER BY pa.sequence`,
    program.id
  ).map((row) => {
    const submission = byProgramActivity.get(Number(row.id)) ?? null;
    return {
      id: Number(row.id),
      activityId: Number(row.activity_id),
      slug: row.slug,
      title: row.title,
      type: row.type,
      strandSlug: row.strand_slug ?? null,
      targetCategory: row.target_category,
      targetCategoryLabel: labelFor(row.target_category),
      tier: row.tier,
      difficulty: Number(row.difficulty),
      minutes: Number(row.minutes),
      objectives: parseJson(row.objectives, []),
      instructions: row.instructions,
      completionCriteria: row.completion_criteria,
      check: parseJson(row.check_questions, null),
      sequence: Number(row.sequence),
      status: deriveActivityStatus(row.status, submission),
      startedAt: row.started_at,
      completedAt: row.completed_at,
      checkScore: row.check_score,
      reflection: row.reflection,
      submission: submissionPayload(db, submission)
    };
  });
  return {
    id: Number(program.id),
    name: program.name,
    goal: program.goal,
    strandSlug: program.strand_slug,
    targetCategories: parseJson(program.target_categories, []).map((key) => ({
      key,
      label: labelFor(key),
      description: CATEGORIES[key]?.description ?? ''
    })),
    status: program.status,
    reassessmentAfterDays: Number(program.reassessment_after_days),
    createdAt: program.created_at,
    updatedAt: program.updated_at,
    assessmentId: Number(program.assessment_id),
    activities,
    progress: calculateProgress(activities.map((activity) => activity.status)),
    scores: {
      ...summarizeEvaluations(activities.map((activity) => activity.submission?.evaluation)),
      awaitingEvaluation: activities.filter((activity) =>
        ['submitted', 'under_review'].includes(activity.status)
      ).length
    }
  };
}

function getProgram(db, id, userId = null) {
  const program = get(db, 'SELECT * FROM programs WHERE id = ?', id);
  if (!program) throw new HttpError(404, 'Programme not found');
  if (userId !== null && Number(program.user_id) !== Number(userId)) throw new HttpError(404, 'Programme not found');
  return program;
}

function currentProgram(db, userId) {
  return get(
    db,
    "SELECT * FROM programs WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC, id DESC LIMIT 1",
    userId
  );
}

function supportTicketPayload(db, ticket) {
  return {
    id: Number(ticket.id),
    subject: ticket.subject,
    category: ticket.category,
    status: ticket.status,
    priority: ticket.priority,
    createdAt: ticket.created_at,
    updatedAt: ticket.updated_at,
    assignedTo: ticket.assigned_to ? Number(ticket.assigned_to) : null,
    messages: all(
      db,
      `SELECT m.id, m.body, m.author_role, m.created_at, u.name AS author_name
       FROM support_messages m LEFT JOIN users u ON u.id = m.author_id
       WHERE m.ticket_id = ? ORDER BY m.created_at, m.id`,
      ticket.id
    ).map((m) => ({
      id: Number(m.id),
      body: m.body,
      authorRole: m.author_role,
      authorName: m.author_name ?? 'STRANDPATH',
      createdAt: m.created_at
    }))
  };
}

function addTicketMessage(db, ticketId, authorId, authorRole, body) {
  run(
    db,
    'INSERT INTO support_messages (ticket_id, author_id, author_role, body, created_at) VALUES (?, ?, ?, ?, ?)',
    ticketId,
    authorId,
    authorRole,
    body,
    now()
  );
  run(db, 'UPDATE support_tickets SET updated_at = ? WHERE id = ?', now(), ticketId);
}

/* --------------------------------------------------------------- app setup */

export function createApp({ db, distDir = resolve('dist'), serveClient = true, mailer = createMailer() } = {}) {
  const router = createRouter();
  const limit = createRateLimiter();

  router.get('/api/health', () => ({
    body: {
      ok: true,
      version: ALGORITHM_VERSION,
      questionnaire: get(db, "SELECT version FROM questionnaires WHERE status='active'")?.version ?? null,
      email: mailer.config.configured ? 'smtp' : 'unconfigured',
      google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
    }
  }));

  /* ---------------------------------------------------------------- auth */

  registerAuthRoutes(router, { db, mailer, limit, publicUser, getProfile });

  /* ------------------------------------------------------------- profile */

  router.get('/api/profile', async ({ user }) => ({
    body: { user: publicUser(user), profile: getProfile(db, user.id), selectedStrand: getProfile(db, user.id)?.selectedStrand ?? null }
  }), { auth: true });

  router.put('/api/profile', async ({ user, body }) => {
    const name = body.name !== undefined ? str(body.name, { min: 2, max: 80, field: 'Name' }) : user.name;
    const existing = getProfile(db, user.id);
    // Profile picture is optional and self-only. Accept a small image data URL
    // or null to remove it. Other fields stay protected by this whitelist.
    let avatarData = existing?.avatarData ?? null;
    if (body.avatar !== undefined) {
      if (body.avatar === null || body.avatar === '') {
        avatarData = null;
      } else if (typeof body.avatar === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(body.avatar)) {
        if (body.avatar.length > 400000) throw new HttpError(400, 'Profile pictures must be 300 KB or smaller.');
        avatarData = body.avatar;
      } else {
        throw new HttpError(400, 'Upload a PNG, JPEG or WebP image for your profile picture.');
      }
    }

    // Grade changes only move forward one level at a time (Grade 6 -> 9). A
    // confirmed grade can be kept, but never reset, so expiry cannot be bypassed.
    let gradeLevel = existing?.gradeLevel ?? null;
    if (body.gradeLevel !== undefined && body.gradeLevel !== null && body.gradeLevel !== '') {
      const requested = normalizeGrade(body.gradeLevel);
      if (!requested) throw new HttpError(400, 'Choose Grade 6, 7, 8 or 9.');
      if (normalizeGrade(existing?.gradeLevel) && !canChangeGrade(existing.gradeLevel, requested)) {
        throw new HttpError(400, 'Grades only move forward one level at a time, and Grade 9 is the final grade.');
      }
      if (existing?.gradeLevel !== requested) {
        gradeLevel = requested;
        const year = enrollmentYear();
        run(
          db,
          `UPDATE profiles SET grade_level = ?, grade_confirmed_at = ?, grade_enrolled_year = ?,
             grade9_enrolled_year = COALESCE(grade9_enrolled_year, ?), account_expires_at = ?, updated_at = ?
           WHERE user_id = ?`,
          requested,
          now(),
          year,
          requested === 'Grade 9' ? year : null,
          accountExpiration(requested, year),
          now(),
          user.id
        );
      }
    }
    // Only write once the grade change has been accepted, so an invalid grade
    // does not leave a half-applied profile update.
    run(db, 'UPDATE users SET name = ? WHERE id = ?', name, user.id);
    run(
      db,
      `INSERT INTO profiles
         (user_id, grade_level, grade_confirmed_at, school, city, interests, strengths, goals,
          learning_preference, career_interest, avatar_data, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         grade_level = excluded.grade_level,
         grade_confirmed_at = COALESCE(profiles.grade_confirmed_at, excluded.grade_confirmed_at),
         school = excluded.school, city = excluded.city,
         interests = excluded.interests, strengths = excluded.strengths, goals = excluded.goals,
         learning_preference = excluded.learning_preference, career_interest = excluded.career_interest,
         avatar_data = excluded.avatar_data,
         updated_at = excluded.updated_at`,
      user.id,
      gradeLevel,
      gradeLevel ? now() : null,
      optionalStr(body.school, 120),
      optionalStr(body.city, 120),
      optionalStr(body.interests, 500),
      optionalStr(body.strengths, 500),
      optionalStr(body.goals, 500),
      optionalStr(body.learningPreference, 120),
      optionalStr(body.careerInterest, 200),
      avatarData,
      now()
    );
    const updated = get(db, 'SELECT * FROM users WHERE id = ?', user.id);
    const nextProfile = getProfile(db, user.id);
    return { body: { user: publicUser(updated, nextProfile?.theme), profile: nextProfile } };
  }, { auth: true });

  router.get('/api/profile/export', async ({ user }) => {
    const assessments = all(db, 'SELECT id, type, status, started_at, submitted_at, result, selected_strand FROM assessments WHERE user_id = ? ORDER BY started_at', user.id);
    const academicRecords = all(db, 'SELECT * FROM academic_records WHERE user_id = ? ORDER BY school_year, grade_level, subject', user.id);
    const certificates = all(db, 'SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC', user.id);
    const submissions = all(db, 'SELECT * FROM activity_submissions WHERE user_id = ? ORDER BY created_at', user.id).map((row) => ({
      id: Number(row.id),
      status: row.status,
      revision: Number(row.revision),
      answer: row.answer,
      feedback: row.feedback,
      submittedAt: row.submitted_at,
      reviewedAt: row.reviewed_at
    }));
    return {
      body: {
        exportedAt: now(),
        account: publicUser(user),
        profile: getProfile(db, user.id),
        academics: academicRecords.map(academicPayload),
        certificates: certificates.map(certificatePayload),
        submissions,
        assessments: assessments.map((a) => ({
          id: Number(a.id),
          type: a.type,
          status: a.status,
          startedAt: a.started_at,
          submittedAt: a.submitted_at,
          selectedStrand: a.selected_strand,
          result: parseJson(a.result, null)
        })),
        note: 'This export contains your own STRANDPATH records. It does not include sessions or password data.'
      }
    };
  }, { auth: true });

  /* -------------------------------------------- student academic records */

  router.get('/api/academics', async ({ user }) => {
    const records = all(
      db,
      'SELECT * FROM academic_records WHERE user_id = ? ORDER BY school_year DESC, grade_level, subject',
      user.id
    ).map(academicPayload);
    return {
      body: {
        records,
        summary: summarizeAcademics(records),
        subjects: SUBJECTS,
        gradeLevels: ACADEMIC_GRADES,
        sources: GRADE_SOURCES,
        note: 'Only you can see these records. Self-reported grades are labelled; STRANDPATH never marks a student-entered grade as verified.'
      }
    };
  }, { auth: true });

  router.post('/api/academics', async ({ user, body }) => {
    const problems = validateAcademicRecord(body);
    if (problems.length) throw new HttpError(400, problems[0]);
    const record = normalizeAcademicRecord(body);
    const duplicate = get(
      db,
      `SELECT id FROM academic_records WHERE user_id = ? AND school_year = ? AND grade_level = ? AND subject = ?`,
      user.id,
      record.schoolYear,
      record.gradeLevel,
      record.subject
    );
    if (duplicate) throw new HttpError(409, 'You already recorded this subject for that school year and grade. Edit the existing record instead.');
    const stamp = now();
    const { id } = run(
      db,
      `INSERT INTO academic_records (user_id, school_year, grade_level, subject, first_grading, second_grading,
         third_grading, fourth_grading, final_grade, source, verification_status, reference, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'self_reported', ?, ?, ?)`,
      user.id,
      record.schoolYear,
      record.gradeLevel,
      record.subject,
      record.firstGrading,
      record.secondGrading,
      record.thirdGrading,
      record.fourthGrading,
      record.finalGrade,
      record.source,
      record.reference,
      stamp,
      stamp
    );
    return {
      status: 201,
      body: {
        record: academicPayload(get(db, 'SELECT * FROM academic_records WHERE id = ?', id)),
        note: 'Saved as self-reported. Only a school-issued verification process could change that label.'
      }
    };
  }, { auth: true });

  router.put('/api/academics/:id', async ({ user, params, body }) => {
    const existing = get(db, 'SELECT * FROM academic_records WHERE id = ? AND user_id = ?', Number(params.id), user.id);
    if (!existing) throw new HttpError(404, 'Academic record not found');
    const problems = validateAcademicRecord(body);
    if (problems.length) throw new HttpError(400, problems[0]);
    const record = normalizeAcademicRecord(body);
    // Verification state is never writable by the student or an administrator.
    run(
      db,
      `UPDATE academic_records SET school_year = ?, grade_level = ?, subject = ?, first_grading = ?, second_grading = ?,
         third_grading = ?, fourth_grading = ?, final_grade = ?, source = ?, reference = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      record.schoolYear,
      record.gradeLevel,
      record.subject,
      record.firstGrading,
      record.secondGrading,
      record.thirdGrading,
      record.fourthGrading,
      record.finalGrade,
      record.source,
      record.reference,
      now(),
      existing.id,
      user.id
    );
    return { body: { record: academicPayload(get(db, 'SELECT * FROM academic_records WHERE id = ?', existing.id)) } };
  }, { auth: true });

  router.delete('/api/academics/:id', async ({ user, params }) => {
    const existing = get(db, 'SELECT * FROM academic_records WHERE id = ? AND user_id = ?', Number(params.id), user.id);
    if (!existing) throw new HttpError(404, 'Academic record not found');
    run(db, 'DELETE FROM academic_records WHERE id = ? AND user_id = ?', existing.id, user.id);
    return { body: { ok: true } };
  }, { auth: true });

  /* ------------------------------------------------ anonymous feedback */

  router.post('/api/feedback', async ({ user, body }) => {
    if (user.role !== 'student') throw new HttpError(403, 'Student feedback is collected from student accounts only.');
    const rating = Number(body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, 'Choose a star rating from 1 to 5.');
    const message = optionalStr(body.message, 2000) ?? '';
    // No account id, name, email or request metadata is stored with feedback.
    // Only the redacted text is kept, so raw free text that could contain a
    // student's email, phone number or handle is never retained at rest.
    const redacted = redactFeedback(message);
    run(
      db,
      'INSERT INTO feedback_entries (rating, message, redacted_message, created_at) VALUES (?, ?, ?, ?)',
      rating,
      redacted,
      redacted,
      now()
    );
    // Staff see that new anonymous feedback arrived, never who wrote it.
    notifyAdmins(db, {
      kind: 'feedback',
      title: 'New anonymous feedback',
      body: `A ${rating}-star rating was submitted. Open the feedback list to read the redacted comment.`,
      href: '/admin/feedback'
    });
    return {
      status: 201,
      body: {
        ok: true,
        message:
          'Thank you. Your rating and review are stored without your name or account, so administrators see only anonymous feedback.'
      }
    };
  }, { auth: true });

  /* --------------------------------------------------- certificates */

  router.get('/api/certificates', async ({ user }) => {
    reconcileLegacyEvaluations(user);
    const completion = studentCompletion(db, user.id);
    const rows = all(db, 'SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC', user.id);
    return {
      body: {
        certificates: rows.map(certificatePayload),
        completion,
        disclaimer: CERTIFICATE_DISCLAIMER
      }
    };
  }, { auth: true });

  router.post('/api/certificates/issue', async ({ user }) => {
    const completion = studentCompletion(db, user.id);
    if (!completion.met) {
      throw new HttpError(409, 'Complete every configured requirement before a certificate can be issued.');
    }
    const row = issueCertificate(db, user);
    return { status: 201, body: { certificate: certificatePayload(row), completion } };
  }, { auth: true });

  router.post('/api/certificates/:id/revoke', async ({ user, params, body }) => {
    const row = get(db, 'SELECT * FROM certificates WHERE id = ? AND user_id = ?', Number(params.id), user.id);
    if (!row) throw new HttpError(404, 'Certificate not found');
    if (row.revoked_at) return { body: { certificate: certificatePayload(row) } };
    const reason = optionalStr(body.reason, 300) ?? 'Revoked by the certificate holder.';
    run(db, 'UPDATE certificates SET revoked_at = ?, revoke_reason = ? WHERE id = ?', now(), reason, row.id);
    run(db, 'INSERT INTO certificate_events (certificate_id, action, note, created_at) VALUES (?, ?, ?, ?)', row.id, 'revoked', reason, now());
    return { body: { certificate: certificatePayload(get(db, 'SELECT * FROM certificates WHERE id = ?', row.id)) } };
  }, { auth: true });

  // Public verification returns no account, email or full name. The holder is masked.
  router.get('/api/certificates/verify/:code', async ({ params }) => {
    const row = get(db, 'SELECT * FROM certificates WHERE code = ?', String(params.code).toUpperCase());
    if (!row) {
      return { body: { status: 'not_found', valid: false, message: 'No STRANDPATH certificate matches that code.' } };
    }
    const holder = get(db, 'SELECT name FROM users WHERE id = ?', row.user_id);
    return {
      body: {
        status: certificateStatus(row),
        valid: certificateStatus(row) === 'valid',
        certificate: {
          title: row.title,
          code: row.code,
          program: row.program,
          gradeLevel: row.grade_level,
          issuedAt: row.issued_at,
          revokedAt: row.revoked_at,
          holder: maskName(holder?.name)
        },
        disclaimer: CERTIFICATE_DISCLAIMER
      }
    };
  });

  /* -------------------------------------------------------- public content */

  router.get('/api/strands', async () => ({ body: { strands: activeStrands(db), algorithmVersion: ALGORITHM_VERSION } }));

  router.get('/api/strands/:slug', async ({ params }) => {
    const strand = strandFromRow(get(db, 'SELECT * FROM strands WHERE slug = ?', params.slug));
    if (!strand) throw new HttpError(404, 'Strand not found');
    return { body: { strand } };
  });

  registerKnowledgeRoutes(router, { db });
  registerAnnouncementRoutes(router, { db });

  router.get('/api/careers', async () => {
    const strands = activeStrands(db);
    const fields = [];
    for (const strand of strands) {
      for (const field of strand.collegeFields) {
        fields.push({ strandSlug: strand.slug, strandCode: strand.code, field, careers: strand.careerAreas });
      }
    }
    return { body: { fields, strands } };
  });

  router.get('/api/questionnaire/active', async ({ query }) => {
    const questionnaire = activeQuestionnaire(db, query.get('grade'));
    return {
      body: {
        version: questionnaire.version,
        title: questionnaire.title,
        notes: questionnaire.notes,
        gradeLevel: questionnaire.gradeLevel,
        stage: questionnaire.stage,
        intro: questionnaire.intro,
        readingLevel: questionnaire.readingLevel,
        algorithmVersion: ALGORITHM_VERSION,
        validationNotice: VALIDATION_NOTICE,
        categories: CATEGORY_KEYS.map((key) => ({ key, ...CATEGORIES[key] })),
        sections: [...new Set(questionnaire.questions.map((q) => q.section))],
        questions: questionnaire.questions.filter((q) => q.enabled)
      }
    };
  });

  /* --------------------------------------------------------- assessments */

  router.post('/api/assessments', async ({ user, body }) => {
    const type = body.type === 'post' ? 'post' : 'pre';
    const pre = latestSubmitted(db, user.id, 'pre');
    if (type === 'post' && !pre) throw new HttpError(409, 'Complete a pre-assessment before starting a follow-up assessment.');
    const existing = get(
      db,
      "SELECT * FROM assessments WHERE user_id = ? AND type = ? AND status = 'in_progress' ORDER BY started_at DESC LIMIT 1",
      user.id,
      type
    );
    if (existing) {
      return { body: { assessment: assessmentPayload(db, existing, { includeComparison: false }) } };
    }
    const questionnaire = activeQuestionnaire(db, getProfile(db, user.id)?.gradeLevel);
    const { id } = run(
      db,
      `INSERT INTO assessments (user_id, type, questionnaire_id, algorithm_version, status, answers, started_at)
       VALUES (?, ?, ?, ?, 'in_progress', '{}', ?)`,
      user.id,
      type,
      questionnaire.id,
      ALGORITHM_VERSION,
      now()
    );
    const row = assessmentRow(db, id, user.id);
    return { status: 201, body: { assessment: assessmentPayload(db, row, { includeComparison: false }) } };
  }, { auth: true });

  router.get('/api/assessments', async ({ user }) => {
    const rows = all(db, 'SELECT * FROM assessments WHERE user_id = ? ORDER BY started_at DESC, id DESC', user.id);
    return { body: { assessments: rows.map((row) => assessmentSummary(db, row)) } };
  }, { auth: true });

  router.get('/api/assessments/:id', async ({ user, params }) => {
    const row = assessmentRow(db, Number(params.id), user.id);
    return { body: { assessment: assessmentPayload(db, row) } };
  }, { auth: true });

  router.get('/api/assessments/:id/questions', async ({ user, params }) => {
    const row = assessmentRow(db, Number(params.id), user.id);
    return {
      body: {
        questionnaireVersion: get(db, 'SELECT version FROM questionnaires WHERE id = ?', row.questionnaire_id)?.version ?? null,
        questions: questionnaireQuestions(db, row.questionnaire_id).filter((q) => q.enabled)
      }
    };
  }, { auth: true });

  router.patch('/api/assessments/:id/answers', async ({ user, params, body }) => {
    const row = assessmentRow(db, Number(params.id), user.id);
    if (row.status !== 'in_progress') throw new HttpError(409, 'This assessment has already been submitted.');
    if (!body.answers || typeof body.answers !== 'object') throw new HttpError(400, 'Answers are required');
    const questions = questionnaireQuestions(db, row.questionnaire_id);
    // Validate shape but allow incomplete progress saves.
    const codes = new Set(questions.filter((q) => q.enabled).flatMap((q) => q.options.map((o) => o.code)));
    const cleaned = {};
    for (const [code, selected] of Object.entries(body.answers)) {
      if (!Array.isArray(selected)) throw new HttpError(400, 'Each answer must be a list of option codes');
      const valid = selected.filter((v) => typeof v === 'string' && codes.has(v));
      if (valid.length !== selected.length) throw new HttpError(400, 'An answer contains an unknown option');
      if (valid.length) cleaned[code] = [...new Set(valid)];
    }
    run(db, 'UPDATE assessments SET answers = ? WHERE id = ?', JSON.stringify(cleaned), row.id);
    return { body: { ok: true, answers: cleaned } };
  }, { auth: true });

  router.post('/api/assessments/:id/submit', async ({ user, params, body }) => {
    const row = assessmentRow(db, Number(params.id), user.id);
    if (row.status !== 'in_progress') throw new HttpError(409, 'This assessment has already been submitted.');
    const answers = body.answers && typeof body.answers === 'object' ? body.answers : parseJson(row.answers, {});
    const questions = questionnaireQuestions(db, row.questionnaire_id).filter((q) => q.enabled);
    const strands = activeStrands(db);
    if (!strands.length) throw new HttpError(503, 'No strands are configured.');

    let result;
    try {
      result = scoreAssessment({ questions, strands, answers });
    } catch (error) {
      if (error.missing) throw new HttpError(400, `Answer every question before submitting. Missing: ${error.missing.join(', ')}`, { missing: error.missing });
      throw error;
    }

    const baseline = row.type === 'post' ? latestSubmitted(db, user.id, 'pre') : null;
    tx(db, () => {
      run(
        db,
        `UPDATE assessments SET status = 'submitted', answers = ?, result = ?, submitted_at = ?, baseline_assessment_id = ?
         WHERE id = ?`,
        JSON.stringify(result.answers),
        JSON.stringify(result),
        now(),
        baseline?.id ?? null,
        row.id
      );
      run(db, 'DELETE FROM assessment_scores WHERE assessment_id = ?', row.id);
      run(db, 'DELETE FROM recommendations WHERE assessment_id = ?', row.id);
      for (const category of result.categoryScores) {
        run(
          db,
          'INSERT INTO assessment_scores (assessment_id, category, raw, maximum, normalized) VALUES (?, ?, ?, ?, ?)',
          row.id,
          category.key,
          category.raw,
          category.maximum,
          category.normalized
        );
      }
      for (const rec of result.ranked) {
        run(
          db,
          `INSERT INTO recommendations (assessment_id, strand_slug, rank, score, match_level, explanation, evidence)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          row.id,
          rec.slug,
          rec.rank,
          rec.score,
          rec.level,
          rec.explanation,
          JSON.stringify(rec.evidence)
        );
      }
      // A new baseline supersedes programmes built on an older attempt. A post-assessment
      // measures the programme, so it must not archive it.
      if (row.type === 'pre') {
        run(
          db,
          "UPDATE programs SET status = 'archived', updated_at = ? WHERE user_id = ? AND status = 'active' AND assessment_id != ?",
          now(),
          user.id,
          row.id
        );
      }
    });

    const top = result.ranked?.[0];
    notify(db, user.id, {
      kind: 'assessment',
      title: row.type === 'post' ? 'Follow-up results are ready' : 'Your assessment results are ready',
      body: top
        ? `${top.code} is your closest match so far. Open your results to read the reasoning and compare strands.`
        : 'Open your results to read the reasoning behind each strand match.',
      href: `/app/results/${row.id}`
    });

    return { body: { assessment: assessmentPayload(db, assessmentRow(db, row.id, user.id)) } };
  }, { auth: true });

  router.post('/api/assessments/:id/selection', async ({ user, params, body }) => {
    const row = assessmentRow(db, Number(params.id), user.id);
    if (row.status !== 'submitted') throw new HttpError(409, 'Submit the assessment before choosing a strand.');
    const slug = str(body.strandSlug, { min: 1, max: 60, field: 'Strand' });
    const strand = get(db, 'SELECT * FROM strands WHERE slug = ? AND active = 1', slug);
    if (!strand) throw new HttpError(404, 'Strand not found');
    const rationale = optionalStr(body.rationale, 1000);
    run(db, 'UPDATE assessments SET selected_strand = ?, selected_at = ? WHERE id = ?', slug, now(), row.id);
    run(db, 'UPDATE profiles SET selected_strand = ?, updated_at = ? WHERE user_id = ?', slug, now(), user.id);
    return {
      body: {
        ok: true,
        selectedStrand: slug,
        strand: strandFromRow(strand),
        rationale,
        note: 'Your selection is yours to make. STRANDPATH will use it to build a preparation programme, not to override your choice.'
      }
    };
  }, { auth: true });

  /* ----------------------------------------------------------- dashboard */

  router.get('/api/dashboard', async ({ user }) => {
    reconcileLegacyEvaluations(user);
    const profile = getProfile(db, user.id);
    const submitted = all(db, "SELECT * FROM assessments WHERE user_id = ? AND status = 'submitted' ORDER BY submitted_at DESC, id DESC", user.id);
    const inProgress = get(
      db,
      "SELECT * FROM assessments WHERE user_id = ? AND status = 'in_progress' ORDER BY started_at DESC LIMIT 1",
      user.id
    );
    const latestPre = submitted.find((a) => a.type === 'pre') ?? null;
    const latestPost = submitted.find((a) => a.type === 'post') ?? null;
    const program = currentProgram(db, user.id);
    const openTickets = get(db, "SELECT COUNT(*) AS n FROM support_tickets WHERE user_id = ? AND status IN ('open','in_review')", user.id);
    const selectedStrand = latestPre?.selected_strand ?? profile?.selectedStrand ?? null;

    let reassessment = null;
    if (program) {
      const due = new Date(program.created_at);
      due.setDate(due.getDate() + Number(program.reassessment_after_days));
      const hasPostAfter = latestPost && new Date(latestPost.submitted_at) > new Date(program.created_at);
      reassessment = {
        recommendedAt: due.toISOString(),
        due: !hasPostAfter && Date.now() > due.getTime(),
        completed: Boolean(hasPostAfter)
      };
    }

    // Student-private growth data. This is never joined into an administrator query.
    const academicRecords = all(
      db,
      'SELECT * FROM academic_records WHERE user_id = ? ORDER BY school_year DESC, grade_level, subject',
      user.id
    ).map(academicPayload);
    const completedRows = all(
      db,
      `SELECT pa.completed_at, a.title FROM program_activities pa
       JOIN programs p ON p.id = pa.program_id JOIN activities a ON a.id = pa.activity_id
       WHERE p.user_id = ? AND pa.status = 'completed' ORDER BY pa.completed_at DESC LIMIT 40`,
      user.id
    );
    const certificates = all(db, 'SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC', user.id);
    const growth = growthTimeline({
      records: academicRecords,
      stageFor: gradeStage,
      completedActivities: completedRows.map((row) => ({ gradeLevel: profile?.gradeLevel ?? null, title: row.title })),
      assessments: submitted.map((row) => ({ gradeLevel: profile?.gradeLevel ?? null, type: row.type }))
    });

    return {
      body: {
        user: publicUser(user),
        profile,
        stage: gradeStage(profile?.gradeLevel),
        assessment: {
          preSubmitted: submitted.filter((a) => a.type === 'pre').length,
          postSubmitted: submitted.filter((a) => a.type === 'post').length,
          latestPre: latestPre ? assessmentSummary(db, latestPre) : null,
          latestPost: latestPost ? assessmentSummary(db, latestPost) : null,
          inProgress: inProgress ? assessmentSummary(db, inProgress) : null
        },
        selectedStrand,
        program: program ? programPayload(db, program) : null,
        reassessment,
        openTickets: Number(openTickets?.n ?? 0),
        academics: summarizeAcademics(academicRecords),
        academicRecords,
        certificates: certificates.map(certificatePayload),
        completion: studentCompletion(db, user.id),
        growth
      }
    };
  }, { auth: true });

  /* ----------------------------------------------------------- programmes */

  const STRAND_CATEGORY_MIN = 0.06;

  function ownedActivity(user, id) {
    reconcileLegacyEvaluations(user);
    const row = get(
      db,
      "SELECT pa.*, p.user_id, p.id AS program_id, p.strand_slug FROM program_activities pa JOIN programs p ON p.id = pa.program_id WHERE pa.id = ?",
      Number(id)
    );
    if (!row || Number(row.user_id) !== Number(user.id)) throw new HttpError(404, 'Activity not found');
    return row;
  }

  function parseAttachment(body) {
    if (body.attachment === undefined) return undefined;
    if (body.attachment === null) return null;
    const input = body.attachment;
    if (typeof input !== 'object') throw new HttpError(400, 'Attachment must be a file.');
    const name = str(input.name, { min: 1, max: 160, field: 'Attachment name' });
    const type = str(input.type, { min: 3, max: 120, field: 'Attachment type' });
    const size = Number(input.size);
    const data = typeof input.data === 'string' ? input.data : '';
    if (!isAllowedAttachmentType(type)) {
      throw new HttpError(400, 'Attach a PDF, PNG, JPEG, WebP image or plain text file.');
    }
    if (!Number.isFinite(size) || size <= 0 || size > ATTACHMENT_LIMITS.maxBytes) {
      throw new HttpError(400, 'Attachments must be 2 MB or smaller.');
    }
    if (!data.startsWith('data:' + type + ';base64,')) {
      throw new HttpError(400, 'The attachment could not be read. Choose the file again.');
    }
    return { name, type, size, data };
  }

  function addSubmissionEvent(submissionId, action, actor, note) {
    run(
      db,
      'INSERT INTO activity_submission_events (submission_id, action, actor_id, actor_role, actor_name, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      submissionId,
      action,
      actor.id,
      actor.role,
      actor.name,
      note,
      now()
    );
  }

  /** Save a draft or submit for review. Ownership is checked by ownedActivity. */
  function saveSubmission(user, row, body, submit) {
    const existing = get(db, 'SELECT * FROM activity_submissions WHERE program_activity_id = ?', row.id);
    if (existing && existing.status === 'approved') {
      throw new HttpError(409, 'This activity has already passed and cannot be changed.');
    }
    if (existing && (existing.status === 'submitted' || existing.status === 'under_review')) {
      throw new HttpError(409, 'This work is already waiting for review.');
    }
    const answer = str(body.answer, { min: submit ? 20 : 0, max: 6000, field: 'Your answer' });
    const attachment = parseAttachment(body);
    const stamp = now();
    let submissionId;

    if (existing) {
      submissionId = Number(existing.id);
      run(
        db,
        "UPDATE activity_submissions SET answer = ?, attachment_name = ?, attachment_type = ?, attachment_size = ?, attachment_data = ?, status = ?, revision = ?, submitted_at = ?, reviewed_at = NULL, reviewer_id = NULL, reviewer_name = NULL, feedback = NULL, updated_at = ? WHERE id = ?",
        answer,
        attachment === null ? null : attachment ? attachment.name : existing.attachment_name,
        attachment === null ? null : attachment ? attachment.type : existing.attachment_type,
        attachment === null ? null : attachment ? attachment.size : existing.attachment_size,
        attachment === null ? null : attachment ? attachment.data : existing.attachment_data,
        submit ? 'submitted' : 'draft',
        submit ? Number(existing.revision) + 1 : Number(existing.revision),
        submit ? stamp : existing.submitted_at,
        stamp,
        submissionId
      );
    } else {
      const inserted = run(
        db,
        "INSERT INTO activity_submissions (program_activity_id, program_id, user_id, activity_id, strand_slug, status, answer, attachment_name, attachment_type, attachment_size, attachment_data, revision, submitted_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        row.id,
        row.program_id,
        user.id,
        row.activity_id,
        row.strand_slug,
        submit ? 'submitted' : 'draft',
        answer,
        attachment ? attachment.name : null,
        attachment ? attachment.type : null,
        attachment ? attachment.size : null,
        attachment ? attachment.data : null,
        submit ? 1 : 0,
        submit ? stamp : null,
        stamp,
        stamp
      );
      submissionId = inserted.id;
    }

    if (submit) {
      const responses = Array.isArray(body.responses) ? body.responses : [];
      applyAutomaticEvaluation(user, row, submissionId, {
        answer,
        attachment: attachment ?? null,
        responses,
        previousStatus: existing?.status ?? 'draft',
        reason: 'submission'
      });
    } else {
      addSubmissionEvent(submissionId, 'draft_saved', user, null);
      run(
        db,
        "UPDATE program_activities SET status = CASE WHEN status = 'completed' THEN status ELSE 'in_progress' END, started_at = COALESCE(started_at, ?) WHERE id = ?",
        stamp,
        row.id
      );
      run(db, 'UPDATE programs SET updated_at = ? WHERE id = ?', stamp, row.program_id);
    }

    const savedSubmission = get(db, 'SELECT * FROM activity_submissions WHERE id = ?', submissionId);
    return {
      submission: submissionPayload(db, savedSubmission, { includeAttachment: true }),
      checkScore: get(db, 'SELECT check_score FROM program_activities WHERE id = ?', row.id)?.check_score ?? null,
      checkFeedback: savedSubmission?.feedback ?? null,
      evaluation: parseJson(savedSubmission?.evaluation_json, null)
    };
  }

  /**
   * Run the built-in rubric check on stored work and save the result. The work
   * is always kept: if the check throws, the submission is returned with a
   * failed evaluation and can be retried without typing the answer again.
   */
  function applyAutomaticEvaluation(
    user,
    row,
    submissionId,
    { answer, attachment, responses, previousStatus = null, reason = 'submission', silentIfApproved = false }
  ) {
    const activity = get(
      db,
      'SELECT slug, title, objectives, instructions, completion_criteria, check_questions, strand_slug FROM activities WHERE id = ?',
      row.activity_id
    );
    const check = parseJson(activity?.check_questions, null);
    let result;
    try {
      result = evaluateSubmission({
        answer,
        attachment,
        check,
        responses,
        activity: activity
          ? {
              slug: activity.slug,
              title: activity.title,
              objectives: parseJson(activity.objectives, []),
              instructions: activity.instructions,
              completionCriteria: activity.completion_criteria,
              strand: activity.strand_slug
            }
          : null,
        strand: row.strand_slug
      });
    } catch {
      result = {
        status: 'needs_revision',
        checkScore: null,
        feedback: 'The built-in check could not run. Your work is saved. Use Try the evaluation again to retry.',
        evaluation: {
          version: 'built-in-failed',
          method: 'built-in-text-analysis',
          activitySlug: activity?.slug ?? '',
          activityTitle: activity?.title ?? '',
          strand: row.strand_slug,
          criteria: [],
          score: 0,
          maxScore: 0,
          percent: 0,
          relevance: 0,
          confidence: 0,
          reviewRequired: false,
          reviewReasons: ['The built-in check stopped before it could read this work.'],
          strengths: [],
          missing: [],
          improvements: ['Try the evaluation again. If it still fails, send a support request.'],
          classification: 'needs_review',
          calculationErrors: [],
          mandatoryMissing: [],
          rubricStatus: 'failed',
          evaluationStatus: 'failed'
        }
      };
    }
    let evaluation = result.evaluation ?? null;
    const reviewedAt = now();
    if (!evaluation) {
      // A self-check failure stops before rubric scoring. Store a versioned
      // record so the same saved work is not re-evaluated on every page load.
      evaluation = {
        version: EVALUATION_VERSION,
        method: 'built-in-text-analysis',
        activitySlug: activity?.slug ?? '',
        activityTitle: activity?.title ?? '',
        strand: row.strand_slug,
        criteria: [],
        score: 0,
        maxScore: 0,
        percent: 0,
        relevance: 0,
        confidence: 0,
        reviewRequired: false,
        reviewReasons: ['The self-check was not complete, so the written work was not scored yet.'],
        strengths: [],
        missing: [],
        improvements: ['Complete the self-check correctly, then submit again.'],
        classification: result.checkScore !== null ? 'incorrect' : 'incomplete',
        calculationErrors: [],
        mandatoryMissing: [],
        rubricStatus: 'not_scored',
        rubricVersion: null,
        evaluationStatus: 'evaluated'
      };
    }
    evaluation.evaluatedAt = reviewedAt;
    if (!evaluation.evaluationStatus) {
      evaluation.evaluationStatus = evaluation.reviewRequired ? 'requires_review' : 'evaluated';
    }
    if (reason === 'legacy-reevaluation') {
      evaluation.previousStatus = previousStatus ?? null;
      evaluation.reEvaluationReason = 'legacy-approval';
    }
    const approved = result.status === 'approved';
    tx(db, () => {
      run(
        db,
        `UPDATE activity_submissions SET status = ?, reviewed_at = ?, reviewer_id = NULL,
           reviewer_name = 'Built-in rubric evaluation', feedback = ?, evaluation_json = ?, updated_at = ? WHERE id = ?`,
        result.status,
        approved ? reviewedAt : null,
        result.feedback,
        JSON.stringify(evaluation),
        reviewedAt,
        submissionId
      );
      run(
        db,
        'UPDATE program_activities SET status = ?, completed_at = ?, reflection = ?, check_score = ?, response = ? WHERE id = ?',
        approved ? 'completed' : 'in_progress',
        approved ? reviewedAt : null,
        answer,
        result.checkScore,
        JSON.stringify(responses ?? []),
        row.id
      );
      const current = get(db, 'SELECT status FROM programs WHERE id = ?', row.program_id);
      if (approved) {
        const remaining = get(
          db,
          "SELECT COUNT(*) AS n FROM program_activities WHERE program_id = ? AND status != 'completed'",
          row.program_id
        );
        const nextStatus =
          current?.status === 'archived' ? 'archived' : Number(remaining.n) === 0 ? 'completed' : 'active';
        run(db, 'UPDATE programs SET status = ?, updated_at = ? WHERE id = ?', nextStatus, reviewedAt, row.program_id);
        issueCertificate(db, user);
      } else {
        const nextStatus = current?.status === 'completed' ? 'active' : current?.status ?? 'active';
        run(db, 'UPDATE programs SET status = ?, updated_at = ? WHERE id = ?', nextStatus, reviewedAt, row.program_id);
        revokeInvalidCertificate(db, user);
      }
      recordEvaluationHistory(db, {
        submissionId,
        userId: user.id,
        evaluation,
        createdAt: reviewedAt,
        previousStatus,
        reason
      });
    });
    const actor = { id: null, role: 'system', name: 'Built-in rubric evaluation' };
    const eventNote =
      reason === 'legacy-reevaluation'
        ? `Re-evaluated with rubric ${evaluation?.version ?? EVALUATION_VERSION}. Previous status: ${previousStatus ?? 'unknown'}. ${result.feedback}`
        : result.feedback;
    addSubmissionEvent(submissionId, approved ? 'approved' : 'returned', actor, eventNote);
    const failed = evaluation?.evaluationStatus === 'failed';
    const review = evaluation?.evaluationStatus === 'requires_review';
    const quiet = silentIfApproved && approved;
    if (!quiet) {
      const earlierApprovalLost = reason === 'legacy-reevaluation' && previousStatus === 'approved' && !approved;
      notify(db, user.id, {
        kind: 'evaluation',
        title: failed
          ? 'The built-in check could not finish'
          : earlierApprovalLost
            ? 'An earlier activity approval needs revision'
            : approved
              ? 'Your activity passed'
              : 'Your activity needs another pass',
        body: failed
          ? 'Your work is saved. Open the activity and try the evaluation again.'
          : earlierApprovalLost
            ? 'An older approval was checked against the current rubric and did not pass. Your work is saved. Open the activity to read the feedback and revise it.'
            : approved
              ? `The rubric check passed your work${evaluation ? ` with ${evaluation.score} of ${evaluation.maxScore} (${evaluation.percent}%)` : ''}. Open the activity to read the criterion-by-criterion feedback.`
              : review
                ? 'The check was not certain about this work. Read the feedback and ask your teacher if needed.'
                : 'The rubric check found parts to strengthen. Open the activity to see what to add.',
        href: `/app/program/activities/${row.id}`
      });
    }
    return { status: result.status, checkScore: result.checkScore, checkFeedback: result.feedback, evaluation };
  }

  /** A saved result is current only when it was produced by this evaluator. */
  function evaluationIsCurrent(submission) {
    if (!submission) return true;
    if (!['approved', 'needs_revision'].includes(submission.status)) return true;
    const value = parseJson(submission.evaluation_json, null);
    // A failed check waits for the student to use the retry button. It is not
    // re-run on every page load.
    if (value?.evaluationStatus === 'failed') return true;
    if (!value || value.version !== EVALUATION_VERSION) return false;
    if (submission.status === 'approved' && !['correct', 'partially_correct'].includes(value.classification)) {
      return false;
    }
    return true;
  }

  /**
   * Re-evaluate old approvals and old completion-only checks from the student's
   * saved answer. History is append-only and the prior status is recorded.
   */
  function reconcileLegacyEvaluations(user) {
    const rows = all(
      db,
      `SELECT s.*, pa.id AS pa_id, pa.program_id AS pa_program_id, pa.activity_id AS pa_activity_id,
              pa.response AS pa_response
       FROM activity_submissions s
       JOIN program_activities pa ON pa.id = s.program_activity_id
       JOIN programs p ON p.id = pa.program_id
       WHERE p.user_id = ?`,
      user.id
    );
    let changed = 0;
    for (const saved of rows) {
      if (evaluationIsCurrent(saved)) continue;
      const attachment = saved.attachment_name
        ? {
            name: saved.attachment_name,
            type: saved.attachment_type,
            size: Number(saved.attachment_size),
            data: saved.attachment_data
          }
        : null;
      const row = {
        id: Number(saved.pa_id),
        program_id: Number(saved.pa_program_id),
        activity_id: Number(saved.pa_activity_id),
        strand_slug: saved.strand_slug
      };
      applyAutomaticEvaluation(user, row, Number(saved.id), {
        answer: saved.answer ?? '',
        attachment,
        responses: parseJson(saved.pa_response, []),
        previousStatus: saved.status,
        reason: 'legacy-reevaluation',
        silentIfApproved: true
      });
      changed += 1;
    }
    return changed;
  }

  function pickActivitiesFor(category, percent, exclude = [], strandSlug) {
    // Strand-specific only: a dimension-first activity is never presented as
    // practice for a strand it was not written for.
    const candidates = all(
      db,
      'SELECT * FROM activities WHERE active = 1 AND target_category = ? AND strand_slug = ? ORDER BY difficulty, id',
      category,
      strandSlug
    ).filter((a) => !exclude.includes(Number(a.id)));
    if (!candidates.length) return [];
    const preferredTier = percent < 35 ? 'foundation' : 'core';
    const first = candidates.find((a) => a.tier === preferredTier) ?? candidates[0];
    const rest = candidates.filter((a) => a.id !== first.id);
    const second = rest.find((a) => a.tier !== first.tier) ?? rest[0];
    return [first, second].filter(Boolean);
  }

  router.post('/api/programs/generate', async ({ user, body }) => {
    const requested = body.assessmentId ? assessmentRow(db, Number(body.assessmentId), user.id) : latestSubmitted(db, user.id, 'pre');
    if (!requested || requested.status !== 'submitted') {
      throw new HttpError(409, 'Complete a pre-assessment before generating a programme.');
    }
    const result = parseJson(requested.result, null);
    if (!result) throw new HttpError(409, 'This assessment has no stored result.');
    const selected = requested.selected_strand ?? getProfile(db, user.id)?.selectedStrand;
    if (!selected) throw new HttpError(409, 'Choose a strand on your results page first.');
    const strand = strandFromRow(get(db, 'SELECT * FROM strands WHERE slug = ?', selected));
    if (!strand) throw new HttpError(409, 'The selected strand is no longer available. Choose another strand.');

    const existing = get(
      db,
      "SELECT * FROM programs WHERE user_id = ? AND assessment_id = ? AND strand_slug = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1",
      user.id,
      requested.id,
      strand.slug
    );
    if (existing) return { body: { program: programPayload(db, existing), reused: true } };

    const byKey = new Map(result.categoryScores.map((c) => [c.key, c]));
    const availableRows = all(
      db,
      'SELECT DISTINCT target_category FROM activities WHERE active = 1 AND strand_slug = ?',
      strand.slug
    );
    const available = new Set(availableRows.map((row) => row.target_category));
    if (!available.size) {
      throw new HttpError(
        409,
        `No improvement activities have been published for ${strand.code} yet. Ask your guidance office to add them for this strand.`
      );
    }
    const targets = [];
    for (const area of result.development ?? []) {
      if (available.has(area.key) && !targets.includes(area.key)) targets.push(area.key);
      if (targets.length >= 2) break;
    }
    const strandCategories = Object.entries(strand.weights ?? {})
      .filter(([, w]) => w >= STRAND_CATEGORY_MIN)
      .sort((a, b) => b[1] - a[1]);
    for (const [key] of strandCategories) {
      if (targets.length >= 3) break;
      const percent = byKey.get(key)?.percent ?? 0;
      if (available.has(key) && percent < 65 && !targets.includes(key)) targets.push(key);
    }
    // Guarantee at least two areas when the strand library supports them.
    for (const [key] of strandCategories) {
      if (targets.length >= 2) break;
      if (available.has(key) && !targets.includes(key)) targets.push(key);
    }

    const chosenActivities = [];
    for (const category of targets) {
      const percent = byKey.get(category)?.percent ?? 0;
      const picks = pickActivitiesFor(category, percent, chosenActivities.map((a) => Number(a.id)), strand.slug);
      for (const pick of picks) {
        if (!chosenActivities.some((a) => a.id === pick.id)) chosenActivities.push(pick);
      }
    }
    if (!chosenActivities.length) {
      throw new HttpError(
        409,
        `No improvement activities have been published for ${strand.code} yet. Ask your guidance office to add them for this strand.`
      );
    }

    const goal =
      `Build the foundations for ${strand.code} (${strand.name}) in ${targets.map(labelFor).join(', ')}, ` +
      `starting from your ${new Date(requested.submitted_at).toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric' })} assessment.`;

    const programId = tx(db, () => {
      run(
        db,
        "UPDATE programs SET status = 'archived', updated_at = ? WHERE user_id = ? AND status = 'active'",
        now(),
        user.id
      );
      const { id } = run(
        db,
        `INSERT INTO programs (user_id, assessment_id, name, goal, strand_slug, target_categories, status, reassessment_after_days, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'active', 28, ?, ?)`,
        user.id,
        requested.id,
        `${strand.code} Preparation Programme`,
        goal,
        strand.slug,
        JSON.stringify(targets),
        now(),
        now()
      );
      chosenActivities.forEach((activity, index) => {
        run(
          db,
          'INSERT INTO program_activities (program_id, activity_id, sequence, status) VALUES (?, ?, ?, ?)',
          id,
          activity.id,
          index + 1,
          'not_started'
        );
      });
      return id;
    });

    notify(db, user.id, {
      kind: 'program',
      title: 'New learning activities are available',
      body: `${chosenActivities.length} activities were added to your ${strand.code} preparation programme.`,
      href: `/app/program`
    });

    return { status: 201, body: { program: programPayload(db, getProgram(db, programId, user.id)) } };
  }, { auth: true });

  router.get('/api/programs/current', async ({ user }) => {
    reconcileLegacyEvaluations(user);
    const program = currentProgram(db, user.id);
    return { body: { program: program ? programPayload(db, program) : null } };
  }, { auth: true });

  router.get('/api/programs/:id', async ({ user, params }) => {
    reconcileLegacyEvaluations(user);
    return { body: { program: programPayload(db, getProgram(db, Number(params.id), user.id)) } };
  }, { auth: true });

  router.patch('/api/programs/:id', async ({ user, params, body }) => {
    const program = getProgram(db, Number(params.id), user.id);
    const status = body.status;
    if (!['active', 'completed', 'archived'].includes(status)) throw new HttpError(400, 'Unknown programme status');
    run(db, 'UPDATE programs SET status = ?, updated_at = ? WHERE id = ?', status, now(), program.id);
    return { body: { program: programPayload(db, getProgram(db, program.id, user.id)) } };
  }, { auth: true });

  router.get('/api/program-activities/:id', async ({ user, params }) => {
    const row = ownedActivity(user, params.id);
    const program = programPayload(db, getProgram(db, row.program_id, user.id));
    const activity = program.activities.find((a) => a.id === Number(row.id));
    const submission = get(db, 'SELECT * FROM activity_submissions WHERE program_activity_id = ?', row.id);
    return {
      body: {
        activity,
        submission: submission ? submissionPayload(db, submission, { includeAttachment: true }) : null,
        program: { id: program.id, name: program.name, progress: program.progress }
      }
    };
  }, { auth: true });

  router.post('/api/program-activities/:id/start', async ({ user, params }) => {
    const row = ownedActivity(user, params.id);
    const submission = get(db, 'SELECT * FROM activity_submissions WHERE program_activity_id = ?', row.id);
    if (!submission && row.status === 'not_started') {
      run(db, "UPDATE program_activities SET status = 'in_progress', started_at = ? WHERE id = ?", now(), row.id);
      return { body: { ok: true, status: 'in_progress' } };
    }
    return { body: { ok: true, status: deriveActivityStatus(row.status, submission) } };
  }, { auth: true });

  router.post('/api/program-activities/:id/draft', async ({ user, params, body }) => {
    const row = ownedActivity(user, params.id);
    const result = saveSubmission(user, row, body, false);
    return { body: { submission: result.submission, checkScore: result.checkScore, checkFeedback: result.checkFeedback } };
  }, { auth: true });

  router.post('/api/program-activities/:id/submit', async ({ user, params, body }) => {
    const row = ownedActivity(user, params.id);
    const result = saveSubmission(user, row, body, true);
    return {
      body: {
        submission: result.submission,
        checkScore: result.checkScore,
        checkFeedback: result.checkFeedback,
        evaluation: result.evaluation
      }
    };
  }, { auth: true });

  // Retry the automatic check on saved work without making the student type it
  // again. Owner-only; approved work stays locked.
  router.post('/api/program-activities/:id/retry-evaluation', async ({ user, params }) => {
    const row = ownedActivity(user, params.id);
    const submission = get(db, 'SELECT * FROM activity_submissions WHERE program_activity_id = ?', row.id);
    if (!submission) throw new HttpError(404, 'No saved work to check yet.');
    if (submission.status === 'approved') throw new HttpError(409, 'This activity is already approved.');
    const attachment = submission.attachment_name
      ? {
          name: submission.attachment_name,
          type: submission.attachment_type,
          size: Number(submission.attachment_size),
          data: submission.attachment_data
        }
      : null;
    const stored = get(db, 'SELECT response FROM program_activities WHERE id = ?', row.id);
    const responses = parseJson(stored?.response, []);
    const result = applyAutomaticEvaluation(user, row, Number(submission.id), {
      answer: submission.answer ?? '',
      attachment,
      responses
    });
    return {
      body: {
        submission: submissionPayload(db, get(db, 'SELECT * FROM activity_submissions WHERE id = ?', submission.id), {
          includeAttachment: true
        }),
        status: result.status,
        checkScore: result.checkScore,
        checkFeedback: result.checkFeedback,
        evaluation: result.evaluation
      }
    };
  }, { auth: true });

  router.get('/api/program-activities/:id/alternatives', async ({ user, params }) => {
    const row = get(
      db,
      `SELECT pa.*, p.user_id, p.strand_slug, a.target_category FROM program_activities pa
       JOIN programs p ON p.id = pa.program_id JOIN activities a ON a.id = pa.activity_id
       WHERE pa.id = ?`,
      Number(params.id)
    );
    if (!row || Number(row.user_id) !== user.id) throw new HttpError(404, 'Activity not found');
    const alternatives = all(
      db,
      `SELECT id, slug, title, tier, minutes, difficulty FROM activities
       WHERE active = 1 AND target_category = ? AND strand_slug = ? AND id != ?
         AND id NOT IN (SELECT activity_id FROM program_activities WHERE program_id = ?)
       ORDER BY difficulty, id LIMIT 6`,
      row.target_category,
      row.strand_slug,
      row.activity_id,
      row.program_id
    ).map((a) => ({ id: Number(a.id), slug: a.slug, title: a.title, tier: a.tier, minutes: Number(a.minutes) }));
    return { body: { alternatives, category: row.target_category } };
  }, { auth: true });

  /* ------------------------------------------------------------- progress */

  router.get('/api/progress', async ({ user }) => {
    reconcileLegacyEvaluations(user);
    const rows = all(
      db,
      "SELECT * FROM assessments WHERE user_id = ? AND status = 'submitted' ORDER BY submitted_at",
      user.id
    );
    const series = rows.map((row) => {
      const result = parseJson(row.result, {});
      return {
        id: Number(row.id),
        type: row.type,
        submittedAt: row.submitted_at,
        categories: (result.categoryScores ?? []).map((c) => ({ key: c.key, label: c.label, percent: c.percent })),
        topStrand: result.ranked?.[0] ? { code: result.ranked[0].code, score: result.ranked[0].score } : null,
        selectedStrand: row.selected_strand
      };
    });

    const comparisons = [];
    for (const row of rows.filter((r) => r.type === 'post' && r.baseline_assessment_id)) {
      const baseline = rows.find((r) => Number(r.id) === Number(row.baseline_assessment_id));
      if (!baseline) continue;
      comparisons.push({
        currentAssessmentId: Number(row.id),
        comparison: compareResults(
          { assessmentId: Number(baseline.id), ...parseJson(baseline.result, {}), submittedAt: baseline.submitted_at },
          { assessmentId: Number(row.id), ...parseJson(row.result, {}), submittedAt: row.submitted_at }
        )
      });
    }

    const programs = all(db, 'SELECT * FROM programs WHERE user_id = ? ORDER BY created_at DESC', user.id).map((p) =>
      programPayload(db, p)
    );
    const completedActivities = programs.flatMap((p) =>
      p.activities
        .filter((a) => a.status === 'completed')
        .map((a) => ({
          programId: p.id,
          programName: p.name,
          title: a.title,
          category: a.targetCategoryLabel,
          completedAt: a.completedAt,
          checkScore: a.checkScore
        }))
    );

    return {
      body: {
        series,
        comparisons,
        programs,
        completedActivities,
        summary: {
          assessments: rows.length,
          preAssessments: rows.filter((r) => r.type === 'pre').length,
          postAssessments: rows.filter((r) => r.type === 'post').length,
          activitiesCompleted: completedActivities.length,
          programsCompleted: programs.filter((p) => p.status === 'completed').length
        }
      }
    };
  }, { auth: true });

  router.get('/api/progress/compare', async ({ user, query }) => {
    const fromId = Number(query.get('from'));
    const toId = Number(query.get('to'));
    if (!fromId || !toId) throw new HttpError(400, 'Provide two assessment ids');
    const from = assessmentRow(db, fromId, user.id);
    const to = assessmentRow(db, toId, user.id);
    if (from.status !== 'submitted' || to.status !== 'submitted') throw new HttpError(409, 'Both assessments must be submitted');
    return {
      body: {
        comparison: compareResults(
          { assessmentId: Number(from.id), ...parseJson(from.result, {}), submittedAt: from.submitted_at },
          { assessmentId: Number(to.id), ...parseJson(to.result, {}), submittedAt: to.submitted_at }
        )
      }
    };
  }, { auth: true });

  /* -------------------------------------------------------------- support */

  router.get('/api/support/tickets', async ({ user }) => {
    const rows = all(db, 'SELECT * FROM support_tickets WHERE user_id = ? ORDER BY updated_at DESC', user.id);
    return { body: { tickets: rows.map((t) => supportTicketPayload(db, t)) } };
  }, { auth: true });

  router.post('/api/support/tickets', async ({ user, body }) => {
    const subject = str(body.subject, { min: 4, max: 160, field: 'Subject' });
    const category = str(body.category, { min: 2, max: 60, field: 'Category' });
    const message = str(body.message, { min: 10, max: 4000, field: 'Message' });
    const priority = ['low', 'normal', 'high'].includes(body.priority) ? body.priority : 'normal';
    const ticketId = tx(db, () => {
      const { id } = run(
        db,
        `INSERT INTO support_tickets (user_id, subject, category, status, priority, created_at, updated_at)
         VALUES (?, ?, ?, 'open', ?, ?, ?)`,
        user.id,
        subject,
        category,
        priority,
        now(),
        now()
      );
      addTicketMessage(db, id, user.id, 'student', message);
      return id;
    });
    const ticket = get(db, 'SELECT * FROM support_tickets WHERE id = ?', ticketId);
    notifyAdmins(db, {
      kind: 'ticket',
      title: 'New support request',
      body: `A ${category} request needs attention in the support inbox.`,
      href: '/admin/tickets'
    });
    return { status: 201, body: { ticket: supportTicketPayload(db, ticket) } };
  }, { auth: true });

  router.post('/api/support/tickets/:id/messages', async ({ user, params, body }) => {
    const ticket = get(db, 'SELECT * FROM support_tickets WHERE id = ?', Number(params.id));
    if (!ticket) throw new HttpError(404, 'Ticket not found');
    const isOwner = Number(ticket.user_id) === user.id;
    if (!isOwner) throw new HttpError(404, 'Ticket not found');
    const message = str(body.body, { min: 2, max: 4000, field: 'Message' });
    addTicketMessage(db, ticket.id, user.id, user.role === 'student' ? 'student' : user.role, message);
    if (ticket.status === 'resolved') {
      run(db, "UPDATE support_tickets SET status = 'open', updated_at = ? WHERE id = ?", now(), ticket.id);
    }
    return { body: { ticket: supportTicketPayload(db, get(db, 'SELECT * FROM support_tickets WHERE id = ?', ticket.id)) } };
  }, { auth: true });

  /* ---------------------------------------------------------------- admin */

  registerAdminRoutes(router, {
    db,
    audit,
    getSetting,
    setSetting,
    programPayload,
    assessmentSummary,
    supportTicketPayload,
    submissionPayload,
    academicPayload,
    studentCompletion,
    certificatePayload,
    issueCertificate
  });

  /* ------------------------------------------------------------- dispatch */

  return async function handler(req, res) {
    securityHeaders(res);
    let pathname = '/';
    try {
      pathname = new URL(req.url, 'http://localhost').pathname;
    } catch {
      sendJson(res, 400, { error: 'BAD_REQUEST', message: 'Malformed request URL' });
      return;
    }

    if (!pathname.startsWith('/api')) {
      if (serveClient) {
        serveStatic(req, res, distDir);
      } else {
        sendJson(res, 404, { error: 'NOT_FOUND', message: 'Not found' });
      }
      return;
    }

    const match = router.match(req.method, pathname);
    if (!match) {
      sendJson(res, 404, { error: 'NOT_FOUND', message: 'Unknown API route' });
      return;
    }

    try {
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
        const origin = req.headers.origin;
        if (origin) {
          let originHost = '';
          try {
            originHost = new URL(origin).host.toLowerCase();
          } catch {
            originHost = '';
          }

          // Behind a TLS proxy the browser's Host may be rewritten, so accept the
          // proxy-observed host and the configured public origin as well. Browsers
          // cannot set X-Forwarded-Host, so this does not weaken CSRF protection.
          const allowedHosts = new Set();
          const addHost = (value) => {
            const first = String(value || '').split(',')[0].trim().toLowerCase();
            if (first) allowedHosts.add(first);
          };
          addHost(req.headers.host);
          addHost(req.headers['x-forwarded-host']);
          if (process.env.APP_BASE_URL) {
            try {
              addHost(new URL(process.env.APP_BASE_URL).host);
            } catch {
              /* ignore malformed configuration */
            }
          }
          // Modern browsers also assert same-origin via a header a page cannot set;
          // this keeps protection correct when a reverse proxy rewrites Host.
          const browserSameOrigin = req.headers['sec-fetch-site'] === 'same-origin';
          if (!browserSameOrigin && (!originHost || !allowedHosts.has(originHost))) {
            console.warn('[csrf] refused origin=%s host=%s forwarded=%s', originHost, req.headers.host, req.headers['x-forwarded-host'] ?? '');
            throw new HttpError(403, 'Cross-origin request refused');
          }
        }
      }

      const token = readCookies(req.headers.cookie).sp_session;
      const user = sessionUser(db, token);
      const { route, params } = match;
      if (route.options.auth && !user) throw new HttpError(401, 'Sign in to continue');
      if (route.options.roles && !route.options.roles.includes(user?.role)) {
        throw new HttpError(403, 'You do not have access to this area');
      }

      // Accounts provisioned with an initial password must replace it first.
      if (user?.mustChangePassword) {
        const allowedWhileForced = new Set([
          '/api/auth/me',
          '/api/auth/logout',
          '/api/auth/password',
          '/api/auth/theme',
          '/api/auth/verify-email',
          '/api/auth/resend-verification',
          '/api/auth/config',
          '/api/notifications',
          '/api/notifications/read'
        ]);
        if (!allowedWhileForced.has(pathname) && !pathname.startsWith('/api/notifications')) {
          throw new HttpError(403, 'Change your initial password before continuing.', {
            code: 'PASSWORD_CHANGE_REQUIRED'
          });
        }
      }

      const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? await readJson(req) : {};
      const url = new URL(req.url, 'http://localhost');
      const result =
        (await route.handler({
          req,
          res,
          body,
          params,
          query: url.searchParams,
          user,
          token,
          db,
          ip: req.socket.remoteAddress ?? 'unknown'
        })) ?? {};
      sendJson(res, result.status ?? 200, result.body ?? { ok: true }, result.headers ?? {});
    } catch (error) {
      sendError(res, error);
    }
  };
}

export function startServer({ port = Number(process.env.PORT || 8787), db, distDir } = {}) {
  const app = createApp({ db, distDir });
  const server = createServer(app);
  pruneSessions(db);
  setInterval(() => pruneSessions(db), 1000 * 60 * 60).unref();
  return new Promise((resolvePromise) => {
    server.listen(port, '0.0.0.0', () => resolvePromise(server));
  });
}

export { seed };
