/**
 * Browser-side implementation of the student API.
 *
 * The static build has no server, so this module answers the same requests the
 * React pages make, using localStorage and the shared deterministic scoring
 * engine. Student routes and a read-only administrator area are answered from
 * the local database. Email delivery, Google sign-in and content editing stay
 * in the optional Node backend (see server/) and are not simulated here.
 */
import { ALGORITHM_VERSION, compareResults, labelFor, scoreAssessment } from '../../../shared/engine.js';
import type { ActivitySeed, ContentQuestion, StrandSeed } from '../../../shared/content.js';
import { ACTIVITIES, CATEGORIES, CATEGORY_KEYS, QUESTIONNAIRE_V1, STRANDS } from '../../../shared/content.js';
import { gradeStage, normalizeGradeLevel, questionnaireForGrade } from '../../../shared/grade-levels.js';
import {
  GRADE_LEVELS as ACADEMIC_GRADES,
  GRADE_SOURCES,
  SUBJECTS,
  growthTimeline,
  normalizeAcademicRecord,
  recordAverage,
  summarizeAcademics,
  validateAcademicRecord
} from '../../../shared/academics.js';
import {
  CERTIFICATE_DISCLAIMER,
  CERTIFICATE_TITLE,
  DEFAULT_REQUIREMENTS,
  createCertificateCode,
  evaluateCompletion,
  normalizeRequirements
} from '../../../shared/certification.js';
import { EVALUATION_VERSION, evaluateSubmission, summarizeEvaluations } from '../../../shared/evaluation.js';
import { maskName, redactFeedback } from '../../../shared/privacy.js';
import {
  ANNOUNCEMENT_AUDIENCES,
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_GRADES,
  announcementPayload,
  canViewAnnouncement,
  effectiveDate,
  validateAnnouncement
} from '../../../shared/announcements.js';
import {
  ATTACHMENT_LIMITS,
  calculateProgress,
  deriveActivityStatus,
  isAllowedAttachmentType
} from '../../../shared/program.js';
import {
  accountExpiration,
  canChangeGrade,
  enrollmentYear,
  formatExpiration,
  isValidGrade,
  normalizeGrade
} from '../../../shared/grades.js';
import type {
  Assessment,
  AssessmentResult,
  AssessmentSummary,
  AuthConfig,
  CareerField,
  Comparison,
  DashboardData,
  NotificationItem,
  Profile,
  AcademicRecord,
  Certificate,
  CompletionState,
  Programme,
  ProgrammeActivity,
  QuestionnaireMeta,
  SubmissionDetail,
  Strand,
  SupportTicket,
  User,
  VerificationState
} from '../../types/api';
import { ApiError } from '../apiError';
import { STATIC_STORAGE_NOTICE } from '../mode';
import { hashPassword, passwordProblems, verifyPassword } from './passwords';
import { demoAccountFor, type DemoAccount } from './demoAccounts';
import { ensureProfile, nextId, readDb, updateDb, writeDb } from './store';
import type {
  LocalAcademicRecord,
  LocalAssessmentRecord,
  LocalAssessmentResult,
  LocalAnnouncementRecord,
  LocalCertificateRecord,
  LocalDatabase,
  LocalAttachment,
  LocalProgramActivityRecord,
  LocalProgramRecord,
  LocalSubmissionEvent,
  LocalSubmissionRecord,
  LocalSubmissionStatus,
  LocalTicketRecord,
  LocalUserRecord
} from './types';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

const VALIDATION_NOTICE =
  'This questionnaire is a technical draft reviewed for clarity and strand coverage. It has not been pilot-tested or statistically validated, so results should be read as structured guidance rather than a diagnosis or a prediction.';

const SESSION_HOURS = 12;
const SESSION_REMEMBER_HOURS = 24 * 30;

const now = () => new Date().toISOString();

/* ------------------------------------------------------------------ shaping */

function publicUser(user: LocalUserRecord): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    emailVerified: Boolean(user.verifiedAt),
    emailVerifiedAt: user.verifiedAt,
    mustChangePassword: false,
    theme: user.theme
  };
}

function profilePayload(db: LocalDatabase, userId: number): Profile | null {
  const profile = db.profiles[String(userId)];
  if (!profile) return null;
  return { ...profile, theme: db.users.find((u) => u.id === userId)?.theme ?? 'green' };
}

function requireUser(db: LocalDatabase): LocalUserRecord {
  const session = db.session;
  if (!session) throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue');
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    db.session = null;
    throw new ApiError(401, 'SESSION_EXPIRED', 'Your session expired. Sign in again.');
  }
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) {
    db.session = null;
    throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue');
  }
  const profile = db.profiles[String(user.id)];
  if (profile?.accountExpiresAt && new Date(profile.accountExpiresAt).getTime() <= Date.now()) {
    db.session = null;
    throw new ApiError(403, 'ACCOUNT_EXPIRED', `This Grade 9 account expired on ${formatExpiration(profile.accountExpiresAt)}.`);
  }
  return user;
}

function strandPayload(strand: StrandSeed): Strand {
  return {
    slug: strand.slug,
    code: strand.code,
    name: strand.name,
    track: strand.track,
    tagline: strand.tagline,
    summary: strand.summary,
    interests: strand.interests,
    skills: strand.skills,
    learn: strand.learn,
    suitedFor: strand.suited,
    collegeFields: strand.college,
    careerAreas: strand.careers,
    considerations: strand.considerations,
    weights: strand.weights,
    active: true
  };
}

function gradeNumber(version: string): number | null {
  const match = String(version).match(/^([6-9])\./);
  return match ? Number(match[1]) : null;
}

function questionsForVersion(version: string): ContentQuestion[] {
  const grade = gradeNumber(version);
  return (
    grade ? questionnaireForGrade(QUESTIONNAIRE_V1, `Grade ${grade}`).questions : QUESTIONNAIRE_V1.questions
  ) as ContentQuestion[];
}

function questionnaireForUser(db: LocalDatabase, userId: number) {
  const grade = normalizeGradeLevel(db.profiles[String(userId)]?.gradeLevel);
  return grade ? questionnaireForGrade(QUESTIONNAIRE_V1, grade) : null;
}

function questionnaireMeta(grade?: string | null): QuestionnaireMeta {
  const normalized = normalizeGradeLevel(grade);
  const source = (normalized ? questionnaireForGrade(QUESTIONNAIRE_V1, normalized) : QUESTIONNAIRE_V1) as typeof QUESTIONNAIRE_V1 & {
    gradeLevel?: string;
    stage?: string;
    intro?: string;
    readingLevel?: string;
  };
  const stage = gradeStage(normalized ?? 'Grade 8');
  return {
    version: source.version,
    title: source.title,
    notes: source.notes,
    gradeLevel: source.gradeLevel ?? null,
    stage: source.stage ?? stage.stage,
    intro: source.intro ?? stage.intro,
    readingLevel: source.readingLevel ?? stage.readingLevel,
    algorithmVersion: ALGORITHM_VERSION,
    validationNotice: VALIDATION_NOTICE,
    categories: CATEGORY_KEYS.map((key) => ({ key, ...CATEGORIES[key] })),
    sections: [...new Set(source.questions.map((question) => question.section))],
    questions: source.questions.map((question, index) => ({
      id: index + 1,
      code: question.code,
      section: question.section,
      dimension: question.dimension ?? null,
      prompt: question.prompt,
      helper: question.helper ?? null,
      kind: question.kind,
      maxChoices: question.maxChoices ?? null,
      weight: question.weight ?? 1,
      validationStatus: question.validationStatus ?? 'technical-draft',
      options: question.options.map((option, optionIndex) => ({
        id: optionIndex + 1,
        code: option.code,
        label: option.label,
        hint: option.hint ?? null,
        scores: option.scores,
        orderIndex: optionIndex + 1
      }))
    }))
  };
}

function assessmentSummary(record: LocalAssessmentRecord): AssessmentSummary {
  const result = record.result;
  const top = result?.ranked?.[0] ?? null;
  return {
    id: record.id,
    type: record.type,
    status: record.status,
    startedAt: record.startedAt,
    submittedAt: record.submittedAt,
    questionnaireVersion: record.questionnaireVersion,
    algorithmVersion: record.algorithmVersion,
    selectedStrand: record.selectedStrand,
    topStrand: top ? { slug: top.slug, code: top.code, name: top.name, score: top.score, level: top.level } : null,
    ranked: result?.ranked?.map((row) => ({ rank: row.rank, slug: row.slug, code: row.code, score: row.score })) ?? [],
    answeredCount: result?.answeredCount ?? countAnswered(record.answers),
    total: result?.total ?? questionsForVersion(record.questionnaireVersion).length,
    hasResult: Boolean(result)
  };
}

function countAnswered(answers: Record<string, string[]>): number {
  return Object.values(answers).filter((value) => value.length > 0).length;
}

function assessmentPayload(db: LocalDatabase, record: LocalAssessmentRecord): Assessment {
  const result = record.result;
  const payload: Assessment = {
    id: record.id,
    type: record.type,
    status: record.status,
    startedAt: record.startedAt,
    submittedAt: record.submittedAt,
    algorithmVersion: record.algorithmVersion,
    questionnaireVersion: record.questionnaireVersion,
    questionnaireTitle: questionnaireMeta(
      gradeNumber(record.questionnaireVersion) ? `Grade ${gradeNumber(record.questionnaireVersion)}` : null
    ).title,
    answers: record.answers,
    selectedStrand: record.selectedStrand,
    selectedAt: record.selectedAt,
    baselineAssessmentId: record.baselineAssessmentId,
    ...(result ? (result as unknown as AssessmentResult) : {})
  };
  if (record.type === 'post' && record.baselineAssessmentId) {
    const baseline = db.assessments.find((row) => row.id === record.baselineAssessmentId);
    if (baseline?.result && result) {
      payload.comparison =
        (compareResults(
          { ...(baseline.result as unknown as AssessmentResult), assessmentId: baseline.id, submittedAt: baseline.submittedAt ?? undefined } as never,
          { ...(result as unknown as AssessmentResult), assessmentId: record.id, submittedAt: record.submittedAt ?? undefined } as never
        ) as unknown as Comparison) ?? undefined;
    }
  }
  return payload;
}

function activityPayload(
  activity: ActivitySeed
): Omit<ProgrammeActivity, 'id' | 'sequence' | 'status' | 'startedAt' | 'completedAt' | 'checkScore' | 'reflection' | 'submission'> {
  return {
    activityId: 0,
    slug: activity.slug,
    title: activity.title,
    type: activity.type,
    strandSlug: activity.strand ?? null,
    targetCategory: activity.targetCategory,
    targetCategoryLabel: labelFor(activity.targetCategory),
    tier: activity.tier,
    difficulty: activity.difficulty,
    minutes: activity.minutes,
    objectives: activity.objectives,
    instructions: activity.instructions,
    completionCriteria: activity.completionCriteria,
    check: activity.check
  };
}

function submissionFor(db: LocalDatabase, programActivityId: number): LocalSubmissionRecord | null {
  return db.submissions.find((row) => row.programActivityId === programActivityId) ?? null;
}

/** Submission metadata safe for list pages; attachment data stays in detail views. */
function submissionSummary(record: LocalSubmissionRecord | null) {
  if (!record) return null;
  return {
    id: record.id,
    status: record.status,
    revision: record.revision,
    answer: record.answer,
    attachment: record.attachment
      ? { name: record.attachment.name, type: record.attachment.type, size: record.attachment.size }
      : null,
    submittedAt: record.submittedAt,
    reviewedAt: record.reviewedAt,
    reviewerName: record.reviewerName,
    feedback: record.feedback,
    evaluation: record.evaluation ?? null,
    updatedAt: record.updatedAt
  };
}

function submissionDetail(db: LocalDatabase, record: LocalSubmissionRecord): SubmissionDetail {
  return {
    ...(submissionSummary(record) as NonNullable<ReturnType<typeof submissionSummary>>),
    attachment: record.attachment,
    events: db.submissionEvents
      .filter((event) => event.submissionId === record.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id)
      .map((event) => ({
        id: event.id,
        action: event.action,
        actorRole: event.actorRole,
        actorName: event.actorName,
        note: event.note,
        createdAt: event.createdAt
      })),
    history: (db.evaluationHistory ?? [])
      .filter((row) => row.submissionId === record.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
      .map((row) => ({
        id: row.id,
        version: row.version,
        rubricVersion: row.rubricVersion,
        evaluationStatus: row.evaluationStatus,
        score: row.score,
        maxScore: row.maxScore,
        percent: row.percent,
        previousStatus: row.previousStatus ?? null,
        reason: row.reason ?? null,
        createdAt: row.createdAt
      }))
  };
}

function programPayload(db: LocalDatabase, program: LocalProgramRecord): Programme {
  const activities: ProgrammeActivity[] = program.activities
    .map((state) => {
      const seed = ACTIVITIES.find((activity) => activity.slug === state.activitySlug);
      if (!seed) return null;
      const submission = submissionFor(db, state.id);
      return {
        ...activityPayload(seed),
        id: state.id,
        sequence: state.sequence,
        status: deriveActivityStatus(state.status, submission),
        startedAt: state.startedAt,
        completedAt: state.completedAt,
        checkScore: state.checkScore,
        reflection: state.reflection,
        submission: submissionSummary(submission)
      } as ProgrammeActivity;
    })
    .filter((activity): activity is ProgrammeActivity => activity !== null)
    .sort((a, b) => a.sequence - b.sequence);

  return {
    id: program.id,
    name: program.name,
    goal: program.goal,
    strandSlug: program.strandSlug,
    targetCategories: program.targetCategories.map((key) => ({
      key,
      label: CATEGORIES[key]?.label ?? key,
      description: CATEGORIES[key]?.description ?? ''
    })),
    status: program.status,
    reassessmentAfterDays: program.reassessmentAfterDays,
    createdAt: program.createdAt,
    updatedAt: program.updatedAt,
    assessmentId: program.assessmentId,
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


function academicPayload(row: LocalAcademicRecord): AcademicRecord {
  return {
    id: row.id,
    schoolYear: row.schoolYear,
    gradeLevel: row.gradeLevel,
    subject: row.subject,
    firstGrading: row.firstGrading,
    secondGrading: row.secondGrading,
    thirdGrading: row.thirdGrading,
    fourthGrading: row.fourthGrading,
    finalGrade: row.finalGrade,
    average: recordAverage(row),
    source: row.source,
    verificationStatus: row.verificationStatus,
    reference: row.reference,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

function completionFor(db: LocalDatabase, userId: number): CompletionState {
  const requirements = normalizeRequirements(db.settings.requirements ?? DEFAULT_REQUIREMENTS);
  return evaluateCompletion(
    {
      submittedQuestionnaires: db.assessments.filter((row) => row.userId === userId && row.status === 'submitted').length,
      approvedActivities: db.submissions.filter((row) => row.userId === userId && row.status === 'approved').length,
      academicRecords: db.academicRecords.filter((row) => row.userId === userId).length
    },
    requirements
  );
}

function certificatePayload(row: LocalCertificateRecord): Certificate {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    program: row.program,
    gradeLevel: row.gradeLevel,
    requirements: row.requirements,
    issuedAt: row.issuedAt,
    revokedAt: row.revokedAt,
    status: row.revokedAt ? 'revoked' : 'valid',
    verifyUrl: `/verify/${row.code}`,
    disclaimer: CERTIFICATE_DISCLAIMER
  };
}

/**
 * Write a notification only when a real event happens. A second unread record
 * for the same kind and destination is skipped, so a double action cannot
 * produce duplicate notices.
 */
function notifyLocal(
  db: LocalDatabase,
  userId: number,
  payload: { kind: string; title: string; body: string; href?: string | null }
): void {
  const href = payload.href ?? null;
  const duplicate = db.notifications.some(
    (row) =>
      row.userId === userId &&
      row.kind === payload.kind &&
      (row.href ?? null) === href &&
      !row.readAt &&
      !row.dismissedAt
  );
  if (duplicate) return;
  db.notifications.push({
    id: nextId(db),
    userId,
    kind: payload.kind,
    title: payload.title,
    body: payload.body,
    href,
    readAt: null,
    dismissedAt: null,
    createdAt: now()
  });
}

function notifyLocalAdmins(db: LocalDatabase, payload: { kind: string; title: string; body: string; href?: string | null }): void {
  db.users.filter((row) => row.role === 'admin').forEach((admin) => notifyLocal(db, admin.id, payload));
}

/* ---------------------------------------------------------- announcements */

function announcementReader(db: LocalDatabase, user: LocalUserRecord) {
  return { role: user.role, gradeLevel: db.profiles[String(user.id)]?.gradeLevel ?? null };
}

function announcementRecipients(db: LocalDatabase, announcement: LocalAnnouncementRecord): LocalUserRecord[] {
  if (announcement.audience === 'admins') return db.users.filter((row) => row.role === 'admin' && row.status === 'active');
  if (announcement.audience === 'students') return db.users.filter((row) => row.role === 'student' && row.status === 'active');
  if (announcement.audience === 'grades') {
    return db.users.filter(
      (row) =>
        row.role === 'student' &&
        row.status === 'active' &&
        announcement.gradeLevels.includes(db.profiles[String(row.id)]?.gradeLevel ?? '')
    );
  }
  return db.users.filter((row) => row.status === 'active');
}

/** Deliver one notification per recipient when a published announcement is due. */
function deliverDueAnnouncementsLocal(db: LocalDatabase): void {
  const stamp = now();
  for (const announcement of db.announcements) {
    if (announcement.status !== 'published' || announcement.notifiedAt) continue;
    if (announcement.publishAt && announcement.publishAt > stamp) continue;
    for (const recipient of announcementRecipients(db, announcement)) {
      notifyLocal(db, recipient.id, {
        kind: 'announcement',
        title: `Update: ${announcement.title}`,
        body: announcement.summary,
        href:
          announcement.audience === 'admins'
            ? '/admin/announcements'
            : `/app/announcements?announcement=${announcement.id}`
      });
    }
    announcement.notifiedAt = stamp;
  }
}

/** Called inside updateDb once every configured requirement is met. */
function issueCertificate(db: LocalDatabase, user: LocalUserRecord): void {
  const active = db.certificates.find((row) => row.userId === user.id && !row.revokedAt);
  if (active) return;
  const completion = completionFor(db, user.id);
  if (!completion.met) return;
  const profile = db.profiles[String(user.id)];
  db.certificates.push({
    id: nextId(db),
    userId: user.id,
    code: createCertificateCode(`${user.id}:${Date.now()}:${Math.random()}`),
    title: CERTIFICATE_TITLE,
    program: `${profile?.gradeLevel ?? 'Grades 6-9'} STRANDPATH programme`,
    gradeLevel: profile?.gradeLevel ?? null,
    requirements: completion.requirements,
    issuedAt: now(),
    revokedAt: null,
    revokeReason: null
  });
  notifyLocal(db, user.id, {
    kind: 'certificate',
    title: 'Your certificate is available',
    body: 'All requirements are met from your own approved records. Open My certificates to view it.',
    href: '/app/certificates'
  });
}

/** Remove a certificate when re-evaluation shows the requirements are no longer met. */
function revokeInvalidCertificateLocal(db: LocalDatabase, user: LocalUserRecord): void {
  if (completionFor(db, user.id).met) return;
  const stamp = now();
  for (const row of db.certificates) {
    if (row.userId !== user.id || row.revokedAt) continue;
    row.revokedAt = stamp;
    row.revokeReason = 'An activity approval was re-evaluated and no longer meets the certificate requirements.';
  }
}

function ticketPayload(ticket: LocalTicketRecord): SupportTicket {
  return {
    id: ticket.id,
    subject: ticket.subject,
    category: ticket.category,
    status: ticket.status,
    priority: ticket.priority,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
    assignedTo: null,
    messages: [...ticket.messages].sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1))
  };
}

function latestSubmitted(db: LocalDatabase, userId: number, type?: 'pre' | 'post'): LocalAssessmentRecord | null {
  const rows = db.assessments
    .filter((row) => row.userId === userId && row.status === 'submitted' && (!type || row.type === type))
    .sort((a, b) => (a.submittedAt ?? '').localeCompare(b.submittedAt ?? '') || a.id - b.id);
  return rows[rows.length - 1] ?? null;
}

function ownAssessment(db: LocalDatabase, id: number, userId: number): LocalAssessmentRecord {
  const record = db.assessments.find((row) => row.id === id && row.userId === userId);
  if (!record) throw new ApiError(404, 'ASSESSMENT_NOT_FOUND', 'Assessment not found');
  return record;
}

function ownProgram(db: LocalDatabase, id: number, userId: number): LocalProgramRecord {
  const record = db.programs.find((row) => row.id === id && row.userId === userId);
  if (!record) throw new ApiError(404, 'PROGRAM_NOT_FOUND', 'Programme not found');
  return record;
}

function finishWithSession(db: LocalDatabase, user: LocalUserRecord, remember: boolean): void {
  const hours = remember ? SESSION_REMEMBER_HOURS : SESSION_HOURS;
  const token = `${user.id}.${window.crypto.getRandomValues(new Uint32Array(2)).join('.')}`;
  user.lastLoginAt = now();
  db.session = { userId: user.id, token, expiresAt: new Date(Date.now() + hours * 60 * 60 * 1000).toISOString() };
  writeDb(db);
}

function text(value: unknown, field: string, { min = 0, max = 2000 } = {}): string {
  if (typeof value !== 'string') throw new ApiError(400, 'INVALID_INPUT', `${field} must be text`);
  const trimmed = value.trim();
  if (trimmed.length < min) throw new ApiError(400, 'INVALID_INPUT', `${field} must be at least ${min} characters`);
  if (trimmed.length > max) throw new ApiError(400, 'INVALID_INPUT', `${field} must be at most ${max} characters`);
  return trimmed;
}

function optionalText(value: unknown, max = 500): string | null {
  if (value === undefined || value === null || value === '') return null;
  return text(value, 'Value', { max });
}

/* ------------------------------------------------------------- auth routes */

async function register(body: Record<string, unknown>): Promise<unknown> {
  const name = text(body.name, 'Name', { min: 2, max: 80 });
  const email = text(body.email, 'Email', { min: 3, max: 160 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, 'INVALID_EMAIL', 'Enter a valid email address');
  const password = typeof body.password === 'string' ? body.password : '';
  const problems = passwordProblems(password);
  if (problems.length) {
    throw new ApiError(400, 'WEAK_PASSWORD', `Password needs ${problems.join(', ')}.`);
  }
  if (body.password !== body.confirmPassword) throw new ApiError(400, 'PASSWORD_MISMATCH', 'The two passwords do not match.');
  if (body.consent !== true) throw new ApiError(400, 'CONSENT_REQUIRED', 'Please accept the privacy notice to create an account.');
  const gradeLevel = normalizeGrade(body.gradeLevel);
  if (!gradeLevel) {
    throw new ApiError(400, 'INVALID_GRADE', 'Choose your current grade: Grade 6, 7, 8 or 9.');
  }

  const existing = readDb().users.find((user) => user.email === email);
  if (existing) throw new ApiError(409, 'EMAIL_IN_USE', 'An account already exists for this email on this device.');

  const passwordHash = await hashPassword(password);
  const created = updateDb((db) => {
    if (db.users.some((user) => user.email === email)) {
      throw new ApiError(409, 'EMAIL_IN_USE', 'An account already exists for this email on this device.');
    }
    const user: LocalUserRecord = {
      id: nextId(db),
      name,
      email,
      passwordHash,
      role: 'student',
      status: 'active',
      verifiedAt: now(),
      theme: 'green',
      createdAt: now()
    };
    db.users.push(user);
    const profile = ensureProfile(db, user.id);
    const year = enrollmentYear();
    profile.gradeLevel = gradeLevel;
    profile.gradeConfirmedAt = now();
    profile.gradeEnrolledYear = year;
    profile.grade9EnrolledYear = gradeLevel === 'Grade 9' ? year : null;
    profile.accountExpiresAt = accountExpiration(gradeLevel, year);
    profile.school = typeof body.school === 'string' && body.school ? body.school.slice(0, 120) : null;
    profile.consentAt = now();
    profile.updatedAt = now();
    finishWithSession(db, user, false);
    const verification: VerificationState = {
      emailSent: false,
      emailDelivery: 'none',
      note: 'This static build has no email service, so no confirmation email was sent. Your local account is ready to use.'
    };
    return { user: publicUser(user), profile: profilePayload(db, user.id), verification };
  });
  return created;
}

async function login(body: Record<string, unknown>): Promise<unknown> {
  const email = text(body.email, 'Email', { min: 3, max: 160 }).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const demo = demoAccountFor(email, password);
  if (demo && !readDb().users.some((row) => row.email === email)) {
    await provisionDemoAccount(demo);
  }
  const db = readDb();
  const user = db.users.find((row) => row.email === email);
  if (!user) throw new ApiError(401, 'INVALID_CREDENTIALS', 'The email or password is incorrect.');
  if (!(await verifyPassword(password, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'The email or password is incorrect.');
  }
  const remember = body.remember === true;
  const fresh = readDb();
  const current = fresh.users.find((row) => row.id === user.id);
  if (!current) throw new ApiError(401, 'INVALID_CREDENTIALS', 'The email or password is incorrect.');
  const currentProfile = fresh.profiles[String(current.id)];
  if (currentProfile?.accountExpiresAt && new Date(currentProfile.accountExpiresAt).getTime() <= Date.now()) {
    throw new ApiError(
      403,
      'ACCOUNT_EXPIRED',
      `This Grade 9 account expired on ${formatExpiration(currentProfile.accountExpiresAt)} and can no longer sign in.`
    );
  }
  finishWithSession(fresh, current, remember);
  return { user: publicUser(current), profile: profilePayload(fresh, current.id) };
}

async function changePassword(body: Record<string, unknown>): Promise<unknown> {
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
  const problems = passwordProblems(newPassword);
  if (problems.length) throw new ApiError(400, 'WEAK_PASSWORD', `Password needs ${problems.join(', ')}.`);
  const db = readDb();
  const user = requireUser(db);
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    throw new ApiError(400, 'INVALID_PASSWORD', 'The current password is incorrect.');
  }
  const hash = await hashPassword(newPassword);
  updateDb((current) => {
    const target = current.users.find((row) => row.id === user.id);
    if (target) target.passwordHash = hash;
  });
  return { ok: true };
}

/* -------------------------------------------------------- assessment routes */

function createAssessment(user: LocalUserRecord, type: 'pre' | 'post'): LocalAssessmentRecord {
  return updateDb((db) => {
    const pre = latestSubmitted(db, user.id, 'pre');
    if (type === 'post' && !pre) {
      throw new ApiError(409, 'BASELINE_REQUIRED', 'Complete a pre-assessment before starting a follow-up assessment.');
    }
    const existing = db.assessments.find(
      (row) => row.userId === user.id && row.type === type && row.status === 'in_progress'
    );
    if (existing) return existing;
    const questionnaire = questionnaireForUser(db, user.id);
    const record: LocalAssessmentRecord = {
      id: nextId(db),
      userId: user.id,
      type,
      status: 'in_progress',
      startedAt: now(),
      submittedAt: null,
      algorithmVersion: ALGORITHM_VERSION,
      questionnaireVersion: questionnaire?.version ?? QUESTIONNAIRE_V1.version,
      answers: {},
      selectedStrand: null,
      selectedAt: null,
      baselineAssessmentId: type === 'post' ? pre?.id ?? null : null,
      result: null
    };
    db.assessments.push(record);
    return record;
  });
}

function saveAnswers(user: LocalUserRecord, id: number, answers: unknown): unknown {
  return updateDb((db) => {
    const record = ownAssessment(db, id, user.id);
    if (record.status !== 'in_progress') throw new ApiError(409, 'ASSESSMENT_SUBMITTED', 'This assessment has already been submitted.');
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
      throw new ApiError(400, 'INVALID_ANSWERS', 'Answers are required');
    }
    const valid = new Set(questionsForVersion(record.questionnaireVersion).flatMap((question) => question.options.map((option) => option.code)));
    const cleaned: Record<string, string[]> = { ...record.answers };
    for (const [code, selected] of Object.entries(answers as Record<string, unknown>)) {
      if (!Array.isArray(selected) || selected.some((value) => typeof value !== 'string')) {
        throw new ApiError(400, 'INVALID_ANSWERS', 'Each answer must be a list of option codes');
      }
      const codes = selected.filter((value): value is string => typeof value === 'string' && valid.has(value));
      if (codes.length) cleaned[code] = codes;
      else delete cleaned[code];
    }
    record.answers = cleaned;
    return { assessment: assessmentPayload(db, record) };
  });
}

function submitAssessment(user: LocalUserRecord, id: number, body: Record<string, unknown>): unknown {
  return updateDb((db) => {
    const record = ownAssessment(db, id, user.id);
    if (record.status === 'submitted') return { assessment: assessmentPayload(db, record) };
    const answers = (body.answers && typeof body.answers === 'object' ? body.answers : record.answers) as Record<
      string,
      string[]
    >;
    let result: LocalAssessmentResult;
    try {
      result = scoreAssessment({
        questions: questionsForVersion(record.questionnaireVersion) as ContentQuestion[],
        strands: STRANDS,
        answers
      }) as unknown as LocalAssessmentResult;
    } catch (error) {
      const missing = (error as { missing?: string[] }).missing;
      throw new ApiError(400, 'INCOMPLETE_ASSESSMENT', (error as Error).message, missing);
    }
    record.answers = answers;
    record.result = result;
    record.status = 'submitted';
    record.submittedAt = now();
    if (record.type === 'post' && !record.baselineAssessmentId) {
      record.baselineAssessmentId = latestSubmitted(db, user.id, 'pre')?.id ?? null;
    }
    notifyLocal(db, user.id, {
      kind: 'assessment',
      title: record.type === 'post' ? 'Follow-up results are ready' : 'Your assessment results are ready',
      body: 'Open your results to read the reasoning behind each strand match.',
      href: `/app/results/${record.id}`
    });
    return { assessment: assessmentPayload(db, record) };
  });
}

function selectStrand(user: LocalUserRecord, id: number, strandSlug: unknown): unknown {
  const slug = text(strandSlug, 'Strand', { min: 2, max: 40 });
  if (!STRANDS.some((strand) => strand.slug === slug)) throw new ApiError(404, 'STRAND_NOT_FOUND', 'Strand not found');
  return updateDb((db) => {
    const record = ownAssessment(db, id, user.id);
    record.selectedStrand = slug;
    record.selectedAt = now();
    const profile = ensureProfile(db, user.id);
    profile.selectedStrand = slug;
    profile.updatedAt = now();
    return { assessment: assessmentPayload(db, record) };
  });
}

/* ---------------------------------------------------------- programme logic */

const STRAND_CATEGORY_MIN = 0.06;

function pickActivitiesFor(category: string, percent: number, exclude: string[], strandSlug: string): ActivitySeed[] {
  // Only activities written for the student's own strand are eligible. The
  // dimension-first library is deliberately excluded so a generic activity is
  // never presented as strand-specific practice.
  const candidates = ACTIVITIES.filter(
    (activity) => activity.strand === strandSlug && activity.targetCategory === category
  ).sort((a, b) => a.difficulty - b.difficulty || a.slug.localeCompare(b.slug));
  if (!candidates.length) return [];

  // Start at the student's actual level: a dimension they can already evidence
  // at 70%+ skips the foundation activity instead of repeating it.
  if (percent >= 70) {
    const core = candidates.find((activity) => activity.tier !== 'foundation' && !exclude.includes(activity.slug));
    return core ? [core] : [];
  }
  const preferredTier = percent < 35 ? 'foundation' : 'foundation';
  const first = candidates.find((activity) => activity.tier === preferredTier) ?? candidates[0];
  const rest = candidates.filter((activity) => activity.slug !== first.slug && !exclude.includes(activity.slug));
  const second = rest.find((activity) => activity.tier !== first.tier) ?? rest[0];
  return [first, second].filter((activity): activity is ActivitySeed => Boolean(activity));
}

function generateProgram(user: LocalUserRecord, body: Record<string, unknown>): unknown {
  return updateDb((db) => {
    const requested = body.assessmentId
      ? ownAssessment(db, Number(body.assessmentId), user.id)
      : latestSubmitted(db, user.id, 'pre');
    if (!requested || requested.status !== 'submitted') {
      throw new ApiError(409, 'NO_ASSESSMENT', 'Complete a pre-assessment before generating a programme.');
    }
    const result = requested.result;
    if (!result) throw new ApiError(409, 'NO_RESULT', 'This assessment has no stored result.');
    const selected = requested.selectedStrand ?? db.profiles[String(user.id)]?.selectedStrand ?? null;
    if (!selected) throw new ApiError(409, 'NO_STRAND', 'Choose a strand on your results page first.');
    const strand = STRANDS.find((row) => row.slug === selected);
    if (!strand) throw new ApiError(409, 'NO_STRAND', 'The selected strand is no longer available. Choose another strand.');

    // A programme is reused only when it was built for the strand the student
    // currently has selected. Changing strand rebuilds the plan while leaving
    // every earlier programme and submission on record.
    const existing = db.programs.find(
      (program) =>
        program.userId === user.id &&
        program.assessmentId === requested.id &&
        program.strandSlug === strand.slug &&
        program.status === 'active'
    );
    if (existing) return { program: programPayload(db, existing), reused: true };

    const byKey = new Map(result.categoryScores.map((category) => [category.key, category]));
    const strandActivities = ACTIVITIES.filter((activity) => activity.strand === strand.slug);
    if (!strandActivities.length) {
      throw new ApiError(
        409,
        'NO_STRAND_ACTIVITIES',
        `No improvement activities have been published for ${strand.code} yet. Ask your guidance office to add them for this strand.`
      );
    }
    const available = new Set(strandActivities.map((activity) => activity.targetCategory));
    const strandCategories = Object.entries(strand.weights ?? {})
      .filter(([, weight]) => weight >= STRAND_CATEGORY_MIN)
      .sort((a, b) => b[1] - a[1]);

    // Targets are chosen relative to the strand the student chose, not from a
    // global "weakest two" list. The gap score combines how much the strand
    // depends on a dimension with how far the student currently is from it.
    // Dimensions already at 80%+ are skipped as mastered.
    const targets = strandCategories
      .filter(([key]) => available.has(key))
      .map(([key, weight]) => ({ key, weight, percent: byKey.get(key)?.percent ?? 0 }))
      .filter((row) => row.percent < 80)
      .sort((a, b) => b.weight * (100 - b.percent) - a.weight * (100 - a.percent))
      .slice(0, 3)
      .map((row) => row.key);
    // Always give the student at least two areas to work on when the strand
    // has activities for them, so a programme is never a single card.
    for (const [key] of strandCategories) {
      if (targets.length >= 2) break;
      if (available.has(key) && !targets.includes(key)) targets.push(key);
    }

    const chosen: ActivitySeed[] = [];
    for (const category of targets) {
      const percent = byKey.get(category)?.percent ?? 0;
      for (const activity of pickActivitiesFor(category, percent, chosen.map((row) => row.slug), strand.slug)) {
        if (!chosen.some((row) => row.slug === activity.slug)) chosen.push(activity);
      }
    }
    if (!chosen.length) {
      throw new ApiError(
        409,
        'NO_STRAND_ACTIVITIES',
        `No improvement activities have been published for ${strand.code} yet. Ask your guidance office to add them for this strand.`
      );
    }

    for (const program of db.programs) {
      if (program.userId === user.id && program.status === 'active') {
        program.status = 'archived';
        program.updatedAt = now();
      }
    }

    const program: LocalProgramRecord = {
      id: nextId(db),
      userId: user.id,
      assessmentId: requested.id,
      name: `${strand.code} Preparation Programme`,
      goal: `Build the foundations for ${strand.code} (${strand.name}) in ${targets
        .map((key) => labelFor(key))
        .join(', ')}, starting from your ${new Date(requested.submittedAt ?? now()).toLocaleDateString('en-PH', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })} assessment.`,
      strandSlug: strand.slug,
      targetCategories: targets,
      status: 'active',
      reassessmentAfterDays: 28,
      createdAt: now(),
      updatedAt: now(),
      activities: chosen.map((activity, index) => ({
        id: nextId(db),
        activitySlug: activity.slug,
        sequence: index + 1,
        status: 'not_started' as const,
        startedAt: null,
        completedAt: null,
        reflection: null,
        checkScore: null,
        responses: null
      }))
    };
    db.programs.push(program);
    notifyLocal(db, user.id, {
      kind: 'program',
      title: 'New learning activities are available',
      body: `${chosen.length} activities were added to your ${strand.code} preparation programme.`,
      href: '/app/program'
    });
    return { program: programPayload(db, program) };
  });
}

function programActivityState(db: LocalDatabase, id: number, userId: number): {
  program: LocalProgramRecord;
  activity: LocalProgramActivityRecord;
} {
  for (const program of db.programs) {
    if (program.userId !== userId) continue;
    const activity = program.activities.find((row) => row.id === id);
    if (activity) return { program, activity };
  }
  throw new ApiError(404, 'ACTIVITY_NOT_FOUND', 'Activity not found');
}

/* -------------------------------------------------------------- submissions */

function parseAttachment(value: unknown): LocalAttachment | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'object') throw new ApiError(400, 'INVALID_ATTACHMENT', 'Attachment must be a file.');
  const input = value as Record<string, unknown>;
  const name = text(input.name, 'Attachment name', { min: 1, max: 160 });
  const type = text(input.type, 'Attachment type', { min: 3, max: 120 });
  const size = Number(input.size);
  const data = typeof input.data === 'string' ? input.data : '';
  if (!isAllowedAttachmentType(type)) {
    throw new ApiError(400, 'ATTACHMENT_TYPE', 'Attach a PDF, PNG, JPEG, WebP image or plain text file.');
  }
  if (!Number.isFinite(size) || size <= 0 || size > ATTACHMENT_LIMITS.maxBytes) {
    throw new ApiError(400, 'ATTACHMENT_TOO_LARGE', 'Attachments must be 2 MB or smaller.');
  }
  if (!data.startsWith(`data:${type};base64,`)) {
    throw new ApiError(400, 'ATTACHMENT_INVALID', 'The attachment could not be read. Choose the file again.');
  }
  return { name, type, size, data };
}

function recordEvent(
  db: LocalDatabase,
  submission: LocalSubmissionRecord,
  action: LocalSubmissionEvent['action'],
  actor: { role: LocalSubmissionEvent['actorRole']; name: string },
  note: string | null
): void {
  db.submissionEvents.push({
    id: nextId(db),
    submissionId: submission.id,
    action,
    actorRole: actor.role,
    actorName: actor.name,
    note,
    createdAt: now()
  });
}

/**
 * Save a draft or submit work for review. Both paths check ownership through
 * `programActivityState`; a student can never write to another student's
 * activity. Only a reviewer can approve work.
 */
function writeSubmission(
  user: LocalUserRecord,
  id: number,
  payload: Record<string, unknown>,
  submit: boolean
): unknown {
  return updateDb((db) => {
    const { program, activity: state } = programActivityState(db, id, user.id);
    reconcileLocalEvaluations(db);
    const existing = submissionFor(db, state.id);
    if (existing?.status === 'approved') {
      throw new ApiError(409, 'ALREADY_APPROVED', 'This activity has already passed and cannot be changed.');
    }
    if (existing && (existing.status === 'submitted' || existing.status === 'under_review')) {
      throw new ApiError(409, 'WAITING_REVIEW', 'This work is already waiting for review.');
    }
    const answer = text(payload.answer, 'Your answer', { min: submit ? 20 : 0, max: 6000 });
    const attachment = payload.attachment === null ? null : parseAttachment(payload.attachment);
    const timestamp = now();

    const record: LocalSubmissionRecord =
      existing ??
      ({
        id: nextId(db),
        programActivityId: state.id,
        programId: program.id,
        userId: user.id,
        activitySlug: state.activitySlug,
        strandSlug: program.strandSlug,
        status: 'draft',
        answer: '',
        attachment: null,
        revision: 0,
        submittedAt: null,
        reviewedAt: null,
        reviewerId: null,
        reviewerName: null,
        feedback: null,
        createdAt: timestamp,
        updatedAt: timestamp
      });
    if (!existing) db.submissions.push(record);

    record.answer = answer;
    record.attachment = attachment ?? (payload.attachment === null ? null : record.attachment);
    record.updatedAt = timestamp;

    let checkScore: number | null = state.checkScore;
    let checkFeedback: string | null = null;
    if (submit) {
      const responses = Array.isArray(payload.responses) ? payload.responses : [];
      const result = applyLocalEvaluation(db, user, program, state, record, {
        answer,
        attachment: record.attachment,
        responses,
        timestamp,
        previousStatus: existing?.status ?? 'draft',
        reason: 'submission'
      });
      checkScore = result.checkScore;
      checkFeedback = result.checkFeedback;
    } else {
      recordEvent(db, record, 'draft_saved', user, null);
      if (state.status === 'not_started') {
        state.status = 'in_progress';
        state.startedAt = timestamp;
      }
    }
    program.updatedAt = timestamp;
    return {
      submission: submissionDetail(db, record),
      status: deriveActivityStatus(state.status, record),
      checkScore,
      checkFeedback,
      evaluation: record.evaluation ?? null
    } as unknown;
  });
}

/**
 * Run the built-in check on stored local work. A thrown check is caught and
 * recorded as a failed evaluation so the student never loses their answer.
 */
function applyLocalEvaluation(
  db: LocalDatabase,
  user: LocalUserRecord,
  program: LocalProgramRecord,
  state: LocalProgramActivityRecord,
  record: LocalSubmissionRecord,
  input: {
    answer: string;
    attachment: LocalAttachment | null;
    responses: unknown[];
    timestamp: string;
    previousStatus?: LocalSubmissionStatus;
    reason?: string;
    silentIfApproved?: boolean;
  }
): { status: LocalSubmissionStatus; checkScore: number | null; checkFeedback: string | null } {
  const seed = ACTIVITIES.find((row) => row.slug === state.activitySlug);
  const previousStatus = input.previousStatus ?? record.status;
  const reason = input.reason ?? 'submission';
  let evaluation: ReturnType<typeof evaluateSubmission>;
  try {
    evaluation = evaluateSubmission({
      answer: input.answer,
      attachment: input.attachment,
      check: seed?.check ?? null,
      responses: input.responses,
      activity: seed ?? null,
      strand: program.strandSlug
    });
  } catch {
    evaluation = {
      status: 'needs_revision',
      checkScore: null,
      feedback: 'The built-in check could not run. Your work is saved. Use Try the evaluation again to retry.',
      notes: ['Evaluation failed'],
      evaluation: {
        version: 'built-in-failed',
        method: 'built-in-text-analysis',
        activitySlug: state.activitySlug,
        activityTitle: seed?.title ?? state.activitySlug,
        strand: program.strandSlug,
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
        rubricStatus: 'failed',
        evaluationStatus: 'failed'
      },
      validation: null
    } as unknown as ReturnType<typeof evaluateSubmission>;
  }
  const value =
    evaluation.evaluation ??
    ({
      version: EVALUATION_VERSION,
      method: 'built-in-text-analysis',
      activitySlug: state.activitySlug,
      activityTitle: seed?.title ?? state.activitySlug,
      strand: program.strandSlug,
      strandName: null,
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
      classification: 'incomplete' as const,
      calculationErrors: [],
      mandatoryMissing: [],
      rubricStatus: 'not_scored',
      rubricVersion: null,
      evaluationStatus: 'evaluated' as const
    });
  value.evaluatedAt = input.timestamp;
  if (!value.evaluationStatus) value.evaluationStatus = value.reviewRequired ? 'requires_review' : 'evaluated';
  if (reason === 'legacy-reevaluation') {
    value.previousStatus = previousStatus;
    value.reEvaluationReason = 'legacy-approval';
  }
  const approved = evaluation.status === 'approved';
  const migrating = reason === 'legacy-reevaluation';
  record.evaluation = value;
  record.status = evaluation.status as LocalSubmissionStatus;
  if (!migrating) {
    record.revision += 1;
    record.submittedAt = input.timestamp;
  }
  record.reviewedAt = approved ? input.timestamp : null;
  record.reviewerId = null;
  record.reviewerName = 'Built-in rubric evaluation';
  record.feedback = evaluation.feedback;
  state.checkScore = evaluation.checkScore;
  state.responses = input.responses as (number | null)[];
  if (approved) {
    state.status = 'completed';
    state.completedAt = input.timestamp;
    state.reflection = input.answer;
    if (program.status !== 'archived') {
      program.status = program.activities.every((row) => row.status === 'completed') ? 'completed' : 'active';
    }
    issueCertificate(db, user);
  } else {
    state.status = 'in_progress';
    state.completedAt = null;
    if (program.status === 'completed') program.status = 'active';
    revokeInvalidCertificateLocal(db, user);
  }
  if (!Array.isArray(db.evaluationHistory)) db.evaluationHistory = [];
  db.evaluationHistory.push({
    id: nextId(db),
    submissionId: record.id,
    userId: user.id,
    version: value?.version ?? 'unknown',
    rubricVersion: value?.rubricVersion ?? null,
    evaluationStatus: value?.evaluationStatus ?? (value ? (value.reviewRequired ? 'requires_review' : 'evaluated') : 'not_evaluated'),
    score: value?.score ?? null,
    maxScore: value?.maxScore ?? null,
    percent: value?.percent ?? null,
    previousStatus,
    reason,
    evaluation: value,
    createdAt: input.timestamp
  });
  const note = migrating
    ? `Re-evaluated with rubric ${value?.version ?? EVALUATION_VERSION}. Previous status: ${previousStatus}. ${evaluation.feedback}`
    : evaluation.feedback;
  recordEvent(
    db,
    record,
    approved ? 'approved' : 'returned',
    { role: 'system', name: 'Built-in rubric evaluation' },
    note
  );
  const failed = value?.evaluationStatus === 'failed';
  const review = value?.evaluationStatus === 'requires_review';
  const quiet = Boolean(input.silentIfApproved) && approved;
  if (!quiet) {
    const earlierApprovalLost = migrating && previousStatus === 'approved' && !approved;
    notifyLocal(db, user.id, {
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
            ? `The rubric check passed your work${value ? ` with ${value.score} of ${value.maxScore} (${value.percent}%)` : ''}. Open the activity to read the criterion-by-criterion feedback.`
            : review
              ? 'The check was not certain about this work. Read the feedback and ask your teacher if needed.'
              : 'The rubric check found parts to strengthen. Open the activity to see what to add.',
      href: `/app/program/activities/${state.id}`
    });
  }
  return { status: record.status, checkScore: evaluation.checkScore, checkFeedback: evaluation.feedback };
}

function localEvaluationIsCurrent(record: LocalSubmissionRecord): boolean {
  if (record.status !== 'approved' && record.status !== 'needs_revision') return true;
  const value = record.evaluation;
  // A failed check waits for the student to use the retry button. It is not
  // re-run on every page load.
  if (value?.evaluationStatus === 'failed') return true;
  if (!value || value.version !== EVALUATION_VERSION) return false;
  if (record.status === 'approved' && !['correct', 'partially_correct'].includes(value.classification ?? '')) return false;
  return true;
}

/**
 * Re-evaluate old approvals and old completion-only checks stored in this
 * browser. The original answer and attachment stay in place. Earlier statuses
 * remain in the append-only evaluation history.
 */
function reconcileLocalEvaluations(db: LocalDatabase): number {
  let changed = 0;
  for (const record of db.submissions) {
    if (localEvaluationIsCurrent(record)) continue;
    const program = db.programs.find((row) => row.id === record.programId);
    const state = program?.activities.find((row) => row.id === record.programActivityId);
    const user = db.users.find((row) => row.id === record.userId);
    if (!program || !state || !user) continue;
    applyLocalEvaluation(db, user, program, state, record, {
      answer: record.answer ?? '',
      attachment: record.attachment ?? null,
      responses: Array.isArray(state.responses) ? state.responses : [],
      timestamp: now(),
      previousStatus: record.status,
      reason: 'legacy-reevaluation',
      silentIfApproved: true
    });
    changed += 1;
  }
  return changed;
}

/* ------------------------------------------------------------- the router */

export async function localRequest<T>(path: string, method: Method = 'GET', body?: unknown): Promise<T> {
  const [pathname] = path.split('?');
  const payload = (body ?? {}) as Record<string, unknown>;
  const route = `${method} ${pathname}`;

  // ---- public content
  if (route === 'GET /auth/config') {
    return {
      google: {
        configured: false,
        clientId: null,
        note: 'Google sign-in requires the optional Node backend. This static build uses local accounts instead.'
      },
      email: {
        configured: false,
        transport: 'none',
        from: null,
        host: null,
        note: 'This static build has no email service, so confirmation and reset emails are not sent.'
      },
      otpTtlMinutes: 0,
      passwordRule: 'At least 8 characters, including a letter and a number.',
      registration: 'Local account saved in this browser'
    } satisfies AuthConfig as T;
  }

  if (route === 'GET /questionnaire/active') {
    const grade = new URLSearchParams(path.split('?')[1] ?? '').get('grade');
    return questionnaireMeta(grade) as T;
  }
  if (method === 'GET' && pathname.startsWith('/certificates/verify/')) {
    const code = decodeURIComponent(pathname.slice('/certificates/verify/'.length));
    const db = readDb();
    const row = db.certificates.find((certificate) => certificate.code === code);
    if (!row) {
      return { status: 'not_found', valid: false, message: 'No STRANDPATH certificate matches that code.' } as T;
    }
    const holder = db.users.find((user) => user.id === row.userId);
    return {
      status: row.revokedAt ? 'revoked' : 'valid',
      valid: !row.revokedAt,
      certificate: {
        title: row.title,
        code: row.code,
        program: row.program,
        gradeLevel: row.gradeLevel,
        issuedAt: row.issuedAt,
        revokedAt: row.revokedAt,
        holder: maskName(holder?.name ?? '')
      },
      disclaimer: CERTIFICATE_DISCLAIMER
    } as T;
  }
  if (route === 'GET /strands') return { strands: STRANDS.map(strandPayload), algorithmVersion: ALGORITHM_VERSION } as T;
  if (route === 'GET /careers') {
    const fields: CareerField[] = [];
    for (const strand of STRANDS) {
      for (const field of strand.college) {
        fields.push({ strandSlug: strand.slug, strandCode: strand.code, field, careers: strand.careers });
      }
    }
    return { fields, strands: STRANDS.map(strandPayload) } as T;
  }
  if (method === 'GET' && pathname.startsWith('/strands/')) {
    const slug = pathname.slice('/strands/'.length);
    const strand = STRANDS.find((row) => row.slug === slug);
    if (!strand) throw new ApiError(404, 'STRAND_NOT_FOUND', 'Strand not found');
    return { strand: strandPayload(strand) } as T;
  }

  // ---- auth
  if (route === 'POST /auth/register') return (await register(payload)) as T;
  if (route === 'POST /auth/login') return (await login(payload)) as T;
  if (route === 'POST /auth/forgot') {
    return {
      ok: true,
      message:
        'This static build cannot send email, so no reset message was sent. Local accounts and their records cannot be recovered from a server.',
      delivery: 'none',
      email: {
        configured: false,
        transport: 'none',
        from: null,
        host: null,
        note: 'Email is not available in the static build. Sign in with your password, or create a new local account if it is lost.'
      }
    } as T;
  }
  if (route === 'POST /auth/reset') {
    throw new ApiError(
      400,
      'STATIC_NO_RESET',
      'Password reset needs the optional email backend. This static build cannot reset a local password.'
    );
  }
  if (route === 'POST /auth/verify-email') {
    throw new ApiError(
      400,
      'STATIC_NO_EMAIL',
      'Email confirmation is not used in this static build; your local account is already active.'
    );
  }

  return readDbRoute<T>(route, pathname, method, payload, path.split('?')[1] ?? '');
}

/* ------------------------------------------------------------ admin routes */

function requireAdmin(db: LocalDatabase): LocalUserRecord {
  const user = requireUser(db);
  if (user.role !== 'admin') throw new ApiError(403, 'FORBIDDEN', 'Administrator access is required.');
  return user;
}

function studentUsers(db: LocalDatabase): LocalUserRecord[] {
  return db.users.filter((user) => user.role === 'student');
}

/**
 * The published demo accounts are created on first use. They are published on
 * purpose for the static demo, and they only ever touch this browser's data.
 */
async function provisionDemoAccount(demo: DemoAccount): Promise<void> {
  const passwordHash = await hashPassword(demo.password);
  updateDb((db) => {
    if (db.users.some((row) => row.email === demo.email)) return;
    const user: LocalUserRecord = {
      id: nextId(db),
      name: demo.name,
      email: demo.email,
      passwordHash,
      role: demo.role,
      status: 'active',
      verifiedAt: now(),
      theme: demo.role === 'admin' ? 'blue' : 'green',
      createdAt: now(),
      lastLoginAt: null
    };
    db.users.push(user);
    if (demo.role === 'student') {
      const year = enrollmentYear();
      const profile = ensureProfile(db, user.id);
      profile.gradeLevel = 'Grade 8';
      profile.gradeConfirmedAt = now();
      profile.gradeEnrolledYear = year;
      profile.grade9EnrolledYear = null;
      profile.accountExpiresAt = accountExpiration('Grade 8', year);
      profile.school = 'STRANDPATH demo school';
      profile.consentAt = now();
      profile.updatedAt = now();
    }
  });
}

function adminOverview(db: LocalDatabase): unknown {
  const students = studentUsers(db);
  const ids = new Set(students.map((student) => student.id));
  const submitted = db.assessments.filter((row) => row.status === 'submitted' && ids.has(row.userId));
  const pre = submitted.filter((row) => row.type === 'pre');
  const post = submitted.filter((row) => row.type === 'post');
  const millis = Date.now();
  const weekAgo = millis - 7 * 24 * 60 * 60 * 1000;
  const monthAgo = millis - 30 * 24 * 60 * 60 * 1000;
  const dayAgo = millis - 24 * 60 * 60 * 1000;
  const gradeCounts: Record<string, number> = {};
  for (const student of students) {
    const grade = db.profiles[String(student.id)]?.gradeLevel;
    if (grade) gradeCounts[grade] = (gradeCounts[grade] ?? 0) + 1;
  }
  for (const grade of ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9']) {
    const value = gradeCounts[grade] ?? 0;
    gradeCounts[grade] = value >= 10 ? value : null as unknown as number;
  }
  const schools = new Set(
    students.map((student) => db.profiles[String(student.id)]?.school).filter((value): value is string => Boolean(value))
  );
  const feedbackTotal = db.feedback.length;
  const feedbackAverage = feedbackTotal ? db.feedback.reduce((sum, row) => sum + row.rating, 0) / feedbackTotal : null;

  return {
    counts: {
      students: students.length,
      activeStudents: students.filter((student) => student.status === 'active').length,
      suspendedStudents: students.filter((student) => student.status === 'suspended').length,
      schools: schools.size,
      questionnairesPublished: 4,
      activitiesPublished: ACTIVITIES.length,
      submitted: submitted.length,
      pre: pre.length,
      post: post.length,
      certificates: db.certificates.length,
      activeCertificates: db.certificates.filter((row) => !row.revokedAt).length,
      openTickets: db.tickets.filter((ticket) => ticket.status === 'open' || ticket.status === 'in_review').length,
      activeUsers: {
        daily: students.filter((student) => student.lastLoginAt && new Date(student.lastLoginAt).getTime() >= dayAgo).length,
        weekly: students.filter((student) => student.lastLoginAt && new Date(student.lastLoginAt).getTime() >= weekAgo).length,
        monthly: students.filter((student) => student.lastLoginAt && new Date(student.lastLoginAt).getTime() >= monthAgo).length
      },
      gradeDistribution: gradeCounts
    },
    feedback: { total: feedbackTotal, average: feedbackAverage === null ? null : Math.round(feedbackAverage * 10) / 10 },
    recentLogs: [],
    privacy: {
      minimumCohort: 10,
      note:
        'Only aggregate counts are shown. Individual student profiles, grades, answers, submissions, certificates and growth records are not available to administrators.'
    }
  };
}

function adminAnalytics(db: LocalDatabase): unknown {
  const students = studentUsers(db);
  const submitted = db.assessments.filter((row) => row.status === 'submitted');
  const pre = submitted.filter((row) => row.type === 'pre');
  const post = submitted.filter((row) => row.type === 'post');
  const preUsers = new Set(pre.map((row) => row.userId));
  const recommendationDistribution: Record<string, number> = {};
  const selectionDistribution: Record<string, number> = {};
  for (const student of students) {
    const latest = pre
      .filter((row) => row.userId === student.id && row.result)
      .sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''))[0];
    const code = latest?.result?.ranked?.[0]?.code;
    if (code) recommendationDistribution[code] = (recommendationDistribution[code] ?? 0) + 1;
    const selected = db.profiles[String(student.id)]?.selectedStrand;
    if (selected) selectionDistribution[selected] = (selectionDistribution[selected] ?? 0) + 1;
  }
  const programs = db.programs;
  const activities = programs.flatMap((program) => program.activities);

  const latestPreByUser = new Map<number, LocalAssessmentRecord>();
  for (const row of pre) {
    if (!row.result) continue;
    const current = latestPreByUser.get(row.userId);
    if (!current || (row.submittedAt ?? '') > (current.submittedAt ?? '')) latestPreByUser.set(row.userId, row);
  }
  const latestPostByUser = new Map<number, LocalAssessmentRecord>();
  for (const row of post) {
    if (!row.result) continue;
    const current = latestPostByUser.get(row.userId);
    if (!current || (row.submittedAt ?? '') > (current.submittedAt ?? '')) latestPostByUser.set(row.userId, row);
  }

  const categoryTotals = new Map<string, { label: string; sum: number; n: number }>();
  for (const row of latestPreByUser.values()) {
    for (const category of row.result?.categoryScores ?? []) {
      const entry = categoryTotals.get(category.key) ?? { label: category.label, sum: 0, n: 0 };
      entry.sum += category.percent;
      entry.n += 1;
      categoryTotals.set(category.key, entry);
    }
  }
  const categoryAverages = [...categoryTotals.entries()].map(([key, entry]) => ({
    key,
    label: entry.label,
    percent: entry.n ? Math.round((entry.sum / entry.n) * 10) / 10 : 0
  }));

  const comparisonTotals = new Map<string, { label: string; before: number; after: number; n: number }>();
  for (const [userId, postRow] of latestPostByUser) {
    const preRow = latestPreByUser.get(userId);
    if (!preRow?.result || !postRow.result) continue;
    const before = new Map(preRow.result.categoryScores.map((category) => [category.key, category.percent]));
    for (const category of postRow.result.categoryScores) {
      const prior = before.get(category.key);
      if (prior === undefined) continue;
      const entry = comparisonTotals.get(category.key) ?? { label: category.label, before: 0, after: 0, n: 0 };
      entry.before += prior;
      entry.after += category.percent;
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

  const withProgram = new Set(programs.map((program) => program.userId)).size;
  const activePractice = new Set(
    programs
      .filter((program) => program.activities.some((activity) => activity.status === 'completed'))
      .map((program) => program.userId)
  ).size;

  const statusCounts = (values: string[]) => {
    const counts: Record<string, number> = {};
    for (const value of values) counts[value] = (counts[value] ?? 0) + 1;
    return Object.entries(counts).map(([status, n]) => ({ status, n }));
  };

  const today = Date.now();
  const schoolRows = [...new Set(students.map((student) => db.profiles[String(student.id)]?.school).filter(Boolean))].map(
    (school) => {
      const members = students.filter((student) => db.profiles[String(student.id)]?.school === school);
      const assessed = members.filter((student) => preUsers.has(student.id)).length;
      return {
        school,
        students: members.length >= 10 ? members.length : null,
        assessments: members.length >= 10 ? assessed : null
      };
    }
  );
  const gradeEngagement = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'].map((gradeLevel) => {
    const members = students.filter((student) => db.profiles[String(student.id)]?.gradeLevel === gradeLevel);
    return {
      gradeLevel,
      students: members.length >= 10 ? members.length : null,
      assessed: members.length >= 10 ? members.filter((student) => preUsers.has(student.id)).length : null
    };
  });

  const feedbackAverage = db.feedback.length
    ? db.feedback.reduce((sum, row) => sum + row.rating, 0) / db.feedback.length
    : null;

  return {
    students: students.length,
    assessments: { pre: pre.length, post: post.length },
    completionRate: students.length ? Math.round((preUsers.size / students.length) * 100) : 0,
    recommendationDistribution,
    selectionDistribution,
    programs: statusCounts(programs.map((program) => program.status)),
    activities: statusCounts(activities.map((activity) => activity.status)),
    activityCompletionRate: activities.length
      ? Math.round((activities.filter((activity) => activity.status === 'completed').length / activities.length) * 100)
      : 0,
    reassessmentRate: preUsers.size
      ? Math.round(([...latestPostByUser.keys()].filter((id) => preUsers.has(id)).length / preUsers.size) * 100)
      : 0,
    categoryAverages,
    postComparison,
    engagement: {
      assessed: latestPreByUser.size,
      reassessed: [...latestPostByUser.keys()].filter((id) => latestPreByUser.has(id)).length,
      withProgram,
      activePractice
    },
    // Submissions per calendar month, oldest first: counts only.
    timeline: (() => {
      const months = new Map<string, { pre: number; post: number }>();
      for (const row of submitted) {
        if (!row.submittedAt) continue;
        const month = row.submittedAt.slice(0, 7);
        const entry = months.get(month) ?? { pre: 0, post: 0 };
        entry[row.type] += 1;
        months.set(month, entry);
      }
      return [...months.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .slice(-6)
        .map(([month, counts]) => ({ month, ...counts }));
    })(),
    activeUsers: {
      daily: students.filter((student) => student.lastLoginAt && new Date(student.lastLoginAt).getTime() >= today - 86400000).length,
      weekly: students.filter((student) => student.lastLoginAt && new Date(student.lastLoginAt).getTime() >= today - 7 * 86400000).length,
      monthly: students.filter((student) => student.lastLoginAt && new Date(student.lastLoginAt).getTime() >= today - 30 * 86400000).length
    },
    schools: { total: schoolRows.length, rows: schoolRows },
    gradeEngagement,
    feedback: {
      total: db.feedback.length,
      average: feedbackAverage === null ? null : Math.round(feedbackAverage * 10) / 10,
      distribution: [1, 2, 3, 4, 5].map((rating) => ({
        rating,
        count: db.feedback.filter((row) => row.rating === rating).length
      }))
    },
    certificates: {
      total: db.certificates.length,
      active: db.certificates.filter((row) => !row.revokedAt).length
    },
    technical: [],
    privacy: {
      minimumCohort: 10,
      note: 'Groups smaller than 10 are hidden so that no individual student can be identified.'
    }
  };
}

function adminVersions(db: LocalDatabase): unknown {
  return {
    versions: ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'].map((gradeLevel, index) => {
      const meta = questionnaireMeta(gradeLevel);
      return {
        id: index + 1,
        version: meta.version,
        title: meta.title,
        gradeLevel,
        stage: meta.stage,
        status: 'active',
        validationStatus: 'technical-draft',
        validatedAt: null,
        notes: meta.notes,
        createdAt: now(),
        activatedAt: null,
        questionCount: meta.questions.length,
        enabledCount: meta.questions.length,
        submissionCount: db.assessments.filter(
          (row) => row.status === 'submitted' && row.questionnaireVersion === meta.version
        ).length
      };
    }),
    activeQuestions: questionnaireMeta('Grade 8').questions,
    categories: CATEGORY_KEYS.map((key) => ({ key, ...CATEGORIES[key] }))
  };
}

function adminActivities(db: LocalDatabase): unknown {
  return ACTIVITIES.map((activity, index) => ({
    id: index + 1,
    slug: activity.slug,
    title: activity.title,
    type: activity.type,
    strand: activity.strand ?? null,
    targetCategory: activity.targetCategory,
    targetCategoryLabel: CATEGORIES[activity.targetCategory]?.label ?? activity.targetCategory,
    tier: activity.tier,
    difficulty: activity.difficulty,
    minutes: activity.minutes,
    objectives: activity.objectives,
    instructions: activity.instructions,
    completionCriteria: activity.completionCriteria,
    check: activity.check,
    active: true,
    attached: db.programs.filter((program) => program.activities.some((row) => row.activitySlug === activity.slug)).length
  }));
}

function adminTicketRows(db: LocalDatabase, status: string): unknown {
  return db.tickets
    .filter((ticket) => !status || ticket.status === status)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((ticket) => ({
      id: ticket.id,
      subject: redactFeedback(ticket.subject),
      category: ticket.category,
      status: ticket.status,
      priority: ticket.priority,
      messageCount: ticket.messages.length,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt
    }));
}

function anonymousTicket(ticket: LocalTicketRecord): unknown {
  return {
    ...ticketPayload(ticket),
    subject: redactFeedback(ticket.subject),
    messages: ticket.messages.map((message) => ({
      ...message,
      body: redactFeedback(message.body),
      authorRole: message.authorRole === 'student' ? 'student' : 'support',
      authorName: message.authorRole === 'student' ? 'Student' : 'STRANDPATH support'
    }))
  };
}

function adminRoute<T>(
  pathname: string,
  method: Method,
  payload: Record<string, unknown>,
  search: string,
  db: LocalDatabase
): T {
  requireAdmin(db);

  if (method === 'GET' && pathname === '/admin/overview') return adminOverview(db) as T;
  if (method === 'GET' && pathname === '/admin/analytics') return adminAnalytics(db) as T;
  if (method === 'GET' && pathname === '/admin/logs') return { logs: [] } as T;
  if (method === 'GET' && pathname === '/admin/settings') {
    return {
      settings: { ...db.settings, requirements: normalizeRequirements(db.settings.requirements ?? DEFAULT_REQUIREMENTS) },
      questionnaire: {
        version: QUESTIONNAIRE_V1.version,
        status: 'active',
        activated_at: null
      },
      staff: db.users
        .filter((user) => user.role === 'admin')
        .map((user) => ({ id: user.id, name: user.name, email: user.email, role: user.role }))
    } as T;
  }
  if (method === 'GET' && pathname === '/admin/questionnaires') return adminVersions(db) as T;
  if (method === 'GET' && pathname === '/admin/strands') {
    return {
      strands: STRANDS.map(strandPayload),
      categories: CATEGORY_KEYS.map((key) => ({ key, label: CATEGORIES[key].label }))
    } as T;
  }
  if (method === 'GET' && pathname === '/admin/activities') {
    return {
      activities: adminActivities(db),
      categories: CATEGORY_KEYS.map((key) => ({ key, label: CATEGORIES[key].label }))
    } as T;
  }
  if (method === 'GET' && pathname === '/admin/tickets') {
    return { tickets: adminTicketRows(db, new URLSearchParams(search).get('status') ?? '') } as T;
  }
  if (method === 'GET' && pathname === '/admin/feedback') {
    const total = db.feedback.length;
    const average = total ? db.feedback.reduce((sum, row) => sum + row.rating, 0) / total : null;
    return {
      total,
      average: average === null ? null : Math.round(average * 10) / 10,
      distribution: [1, 2, 3, 4, 5].map((rating) => ({
        rating,
        count: db.feedback.filter((row) => row.rating === rating).length
      })),
      reviews: db.feedback
        .filter((row) => row.redactedMessage.trim().length > 0)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((row) => ({ id: row.id, rating: row.rating, message: row.redactedMessage, createdAt: row.createdAt })),
      note:
        'Feedback is stored without a student identifier. Written reviews are redacted before they reach this page, and there is no lookup that can reveal an author.'
    } as T;
  }

  if (method === 'GET' && pathname === '/admin/technical') {
    return {
      totals: { total: 0, succeeded: 0, failed: 0, averageLatencyMs: null },
      events: [],
      note: 'Only technical metadata is recorded. Student answers and AI prompts are never stored in this log.'
    } as T;
  }

  const versionMatch = pathname.match(/^\/admin\/questionnaires\/(\d+)$/);
  if (versionMatch && method === 'GET') {
    const version = adminVersions(db) as { versions: { id: number; gradeLevel: string }[] };
    const found = version.versions.find((row) => row.id === Number(versionMatch[1]));
    return { questions: questionnaireMeta(found?.gradeLevel ?? null).questions } as T;
  }

  const ticketMatch = pathname.match(/^\/admin\/tickets\/(\d+)$/);
  if (ticketMatch) {
    const id = Number(ticketMatch[1]);
    const ticket = db.tickets.find((row) => row.id === id);
    if (!ticket) throw new ApiError(404, 'TICKET_NOT_FOUND', 'Ticket not found');
    if (method === 'GET') return { ticket: anonymousTicket(ticket) } as T;
    if (method === 'PATCH') {
      const status = payload.status;
      const priority = payload.priority;
      return updateDb((current) => {
        const target = current.tickets.find((row) => row.id === id);
        if (!target) throw new ApiError(404, 'TICKET_NOT_FOUND', 'Ticket not found');
        if (status === 'open' || status === 'in_review' || status === 'resolved' || status === 'closed') {
          target.status = status;
        }
        if (priority === 'low' || priority === 'normal' || priority === 'high') target.priority = priority;
        target.updatedAt = now();
        return { ticket: anonymousTicket(target) } as T;
      });
    }
  }

  const messageMatch = pathname.match(/^\/admin\/tickets\/(\d+)\/messages$/);
  if (messageMatch && method === 'POST') {
    const id = Number(messageMatch[1]);
    const admin = requireAdmin(readDb());
    const body = text(payload.body, 'Reply', { min: 2, max: 4000 });
    return updateDb((current) => {
      const ticket = current.tickets.find((row) => row.id === id);
      if (!ticket) throw new ApiError(404, 'TICKET_NOT_FOUND', 'Ticket not found');
      ticket.messages.push({ id: nextId(current), authorRole: 'admin', authorName: admin.name, body, createdAt: now() });
      ticket.updatedAt = now();
      return { ticket: anonymousTicket(ticket) } as T;
    });
  }

  if (method === 'PUT' && pathname === '/admin/settings') {
    const retentionMonths = Number(payload.retentionMonths);
    return updateDb((current) => {
      current.settings = {
        retentionMonths: Number.isFinite(retentionMonths) && retentionMonths > 0 ? Math.round(retentionMonths) : current.settings.retentionMonths,
        supportEmail: typeof payload.supportEmail === 'string' ? payload.supportEmail.slice(0, 160) : current.settings.supportEmail,
        notice: typeof payload.notice === 'string' ? payload.notice.slice(0, 2000) : current.settings.notice,
        requirements:
          payload.requirements && typeof payload.requirements === 'object'
            ? normalizeRequirements(payload.requirements)
            : current.settings.requirements
      };
      return { ok: true, settings: current.settings } as T;
    });
  }

  // ---- announcements: the local administrator can manage these in the browser
  if (method === 'GET' && pathname === '/admin/announcements') {
    return updateDb((current) => {
      deliverDueAnnouncementsLocal(current);
      const params = new URLSearchParams(search);
      const status = params.get('status') ?? '';
      const category = params.get('category') ?? '';
      const query = (params.get('q') ?? '').trim().toLowerCase();
      const rows = current.announcements;
      const filtered = rows
        .filter((item) => !status || item.status === status)
        .filter((item) => !category || item.category === category)
        .filter(
          (item) =>
            !query ||
            item.title.toLowerCase().includes(query) ||
            item.summary.toLowerCase().includes(query) ||
            item.body.toLowerCase().includes(query)
        )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return {
        announcements: filtered.map(announcementPayload),
        counts: {
          all: rows.length,
          draft: rows.filter((item) => item.status === 'draft').length,
          published: rows.filter((item) => item.status === 'published').length,
          archived: rows.filter((item) => item.status === 'archived').length
        },
        categories: ANNOUNCEMENT_CATEGORIES,
        audiences: ANNOUNCEMENT_AUDIENCES,
        grades: ANNOUNCEMENT_GRADES,
        note: 'Reading activity is not tracked per student. Only the announcement content and audience are stored.'
      } as T;
    });
  }

  if (method === 'POST' && pathname === '/admin/announcements') {
    const admin = requireAdmin(readDb());
    const { errors, value } = validateAnnouncement(payload);
    if (errors.length) throw new ApiError(400, 'VALIDATION', errors[0]);
    return updateDb((current) => {
      const stamp = now();
      const record: LocalAnnouncementRecord = {
        id: nextId(current),
        ...value,
        publishedAt: value.status === 'published' ? stamp : null,
        notifiedAt: null,
        createdBy: admin.id,
        createdAt: stamp,
        updatedAt: stamp
      };
      current.announcements.push(record);
      deliverDueAnnouncementsLocal(current);
      return { announcement: announcementPayload(record) } as T;
    });
  }

  const adminAnnouncementMatch = pathname.match(/^\/admin\/announcements\/(\d+)(?:\/(publish|archive))?$/);
  if (adminAnnouncementMatch && method !== 'GET') {
    requireAdmin(readDb());
    const id = Number(adminAnnouncementMatch[1]);
    const action = adminAnnouncementMatch[2];
    if (method === 'PUT' && !action) {
      const { errors, value } = validateAnnouncement(payload);
      if (errors.length) throw new ApiError(400, 'VALIDATION', errors[0]);
      return updateDb((current) => {
        const item = current.announcements.find((row) => row.id === id);
        if (!item) throw new ApiError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found');
        const stamp = now();
        const wasPublished = item.status === 'published';
        item.title = value.title;
        item.category = value.category;
        item.summary = value.summary;
        item.body = value.body;
        item.status = value.status;
        item.audience = value.audience;
        item.gradeLevels = value.gradeLevels;
        item.pinned = value.pinned;
        item.imageUrl = value.imageUrl;
        item.attachmentUrl = value.attachmentUrl;
        item.links = value.links;
        item.publishAt = value.publishAt;
        item.publishedAt = value.status === 'published' ? item.publishedAt ?? stamp : item.publishedAt ?? null;
        item.updatedAt = stamp;
        if (value.status !== 'published' || !wasPublished) item.notifiedAt = null;
        deliverDueAnnouncementsLocal(current);
        return { announcement: announcementPayload(item) } as T;
      });
    }
    if (method === 'POST' && action === 'publish') {
      return updateDb((current) => {
        const item = current.announcements.find((row) => row.id === id);
        if (!item) throw new ApiError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found');
        const stamp = now();
        const wasPublished = item.status === 'published';
        item.status = 'published';
        item.publishedAt = item.publishedAt ?? stamp;
        item.updatedAt = stamp;
        if (!wasPublished) item.notifiedAt = null;
        deliverDueAnnouncementsLocal(current);
        return { announcement: announcementPayload(item) } as T;
      });
    }
    if (method === 'POST' && action === 'archive') {
      return updateDb((current) => {
        const item = current.announcements.find((row) => row.id === id);
        if (!item) throw new ApiError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found');
        item.status = 'archived';
        item.notifiedAt = null;
        item.updatedAt = now();
        return { announcement: announcementPayload(item) } as T;
      });
    }
  }

  if (method !== 'GET') {
    throw new ApiError(
      403,
      'STATIC_READ_ONLY',
      'Content editing is turned off in the static demo, which has no server to save to. Deploy the optional server for full administration.'
    );
  }
  throw new ApiError(404, 'NOT_FOUND', `No static handler for ${method} ${pathname}`);
}

function readDbRoute<T>(
  route: string,
  pathname: string,
  method: Method,
  payload: Record<string, unknown>,
  search: string
): T | Promise<T> {
  const db = readDb();
  if (reconcileLocalEvaluations(db)) writeDb(db);

  if (route === 'GET /auth/me') {
    const session = db.session;
    if (!session || new Date(session.expiresAt).getTime() <= Date.now()) {
      if (session) writeDb({ ...db, session: null });
      return { user: null, profile: null } as T;
    }
    const user = db.users.find((row) => row.id === session.userId);
    if (!user) return { user: null, profile: null } as T;
    return { user: publicUser(user), profile: profilePayload(db, user.id) } as T;
  }

  if (route === 'POST /auth/logout') {
    const next = readDb();
    next.session = null;
    writeDb(next);
    return { ok: true } as T;
  }

  if (route === 'POST /auth/resend-verification') {
    requireUser(db);
    return {
      verification: { emailSent: false, emailDelivery: 'none', note: 'This static build does not send email.' } satisfies VerificationState
    } as T;
  }

  if (route === 'POST /auth/password') {
    return changePassword(payload) as unknown as T;
  }

  if (route === 'PUT /auth/theme') {
    const user = requireUser(db);
    const theme = payload.theme;
    if (theme !== 'green' && theme !== 'blue' && theme !== 'red' && theme !== 'violet') {
      throw new ApiError(400, 'INVALID_THEME', 'Unknown theme');
    }
    return updateDb((current) => {
      const target = current.users.find((row) => row.id === user.id);
      if (target) target.theme = theme;
      return { ok: true, theme } as T;
    });
  }

  if (route === 'GET /profile') {
    const user = requireUser(db);
    return { user: publicUser(user), profile: profilePayload(db, user.id) } as T;
  }

  if (route === 'PUT /profile') {
    const user = requireUser(db);
    return updateDb((current) => {
      const target = current.users.find((row) => row.id === user.id);
      if (!target) throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue');
      if (payload.name !== undefined) target.name = text(payload.name, 'Name', { min: 2, max: 80 });
      const profile = ensureProfile(current, user.id);
      if (payload.gradeLevel !== undefined && payload.gradeLevel !== null) {
        const requested = normalizeGrade(payload.gradeLevel);
        if (!requested) throw new ApiError(400, 'INVALID_GRADE', 'Choose Grade 6, 7, 8 or 9.');
        if (isValidGrade(profile.gradeLevel) && !canChangeGrade(profile.gradeLevel, requested)) {
          throw new ApiError(
            400,
            'GRADE_LOCKED',
            'Grades only move forward one level at a time, and Grade 9 is the final grade.'
          );
        }
        if (!isValidGrade(requested)) throw new ApiError(400, 'INVALID_GRADE', 'Unsupported grade.');
        if (profile.gradeLevel !== requested) {
          const year = enrollmentYear();
          profile.gradeLevel = requested;
          profile.gradeConfirmedAt = now();
          profile.gradeEnrolledYear = year;
          if (requested === 'Grade 9') {
            profile.grade9EnrolledYear = year;
            profile.accountExpiresAt = accountExpiration(requested, year);
          }
        } else if (!profile.gradeConfirmedAt) {
          // The stored grade is already valid but was never confirmed (for
          // example an account migrated from an earlier build). Confirming the
          // same grade must record the timestamp, otherwise the route guard
          // sends the student straight back to this page forever.
          const year = profile.gradeEnrolledYear ?? enrollmentYear();
          profile.gradeConfirmedAt = now();
          profile.gradeEnrolledYear = year;
          if (requested === 'Grade 9') {
            profile.grade9EnrolledYear = profile.grade9EnrolledYear ?? year;
            profile.accountExpiresAt = profile.accountExpiresAt ?? accountExpiration(requested, year);
          }
        }
      }
      profile.school = optionalText(payload.school, 120);
      profile.city = optionalText(payload.city, 120);
      profile.interests = optionalText(payload.interests, 500);
      profile.strengths = optionalText(payload.strengths, 500);
      profile.goals = optionalText(payload.goals, 500);
      profile.learningPreference = optionalText(payload.learningPreference, 120);
      profile.careerInterest = optionalText(payload.careerInterest, 200);
      if (payload.avatar !== undefined) {
        if (payload.avatar === null || payload.avatar === '') {
          profile.avatarData = null;
        } else if (
          typeof payload.avatar === 'string' &&
          /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(payload.avatar)
        ) {
          if (payload.avatar.length > 400000) {
            throw new ApiError(400, 'AVATAR_TOO_LARGE', 'Profile pictures must be 300 KB or smaller.');
          }
          profile.avatarData = payload.avatar;
        } else {
          throw new ApiError(400, 'INVALID_AVATAR', 'Upload a PNG, JPEG or WebP image for your profile picture.');
        }
      }
      profile.updatedAt = now();
      return { user: publicUser(target), profile: profilePayload(current, user.id) } as T;
    });
  }

  if (route === 'GET /profile/export') {
    const user = requireUser(db);
    return {
      exportedAt: now(),
      account: publicUser(user),
      profile: profilePayload(db, user.id),
      assessments: db.assessments
        .filter((row) => row.userId === user.id)
        .map((row) => ({
          id: row.id,
          type: row.type,
          status: row.status,
          startedAt: row.startedAt,
          submittedAt: row.submittedAt,
          selectedStrand: row.selectedStrand,
          result: row.result
        })),
      programs: db.programs.filter((row) => row.userId === user.id).map((row) => programPayload(db, row)),
      academics: db.academicRecords.filter((row) => row.userId === user.id).map(academicPayload),
      certificates: db.certificates.filter((row) => row.userId === user.id).map(certificatePayload),
      submissions: db.submissions
        .filter((row) => row.userId === user.id)
        .map((row) => ({ id: row.id, status: row.status, revision: row.revision, answer: row.answer, feedback: row.feedback, submittedAt: row.submittedAt })),
      supportRequests: db.tickets.filter((row) => row.userId === user.id).map(ticketPayload),
      storage: 'local-browser',
      note: STATIC_STORAGE_NOTICE
    } as T;
  }

  if (route === 'DELETE /account') {
    const user = requireUser(db);
    return (async () => {
      const password = typeof payload.password === 'string' ? payload.password : '';
      if (!(await verifyPassword(password, user.passwordHash))) {
        throw new ApiError(400, 'INVALID_PASSWORD', 'The password is incorrect.');
      }
      updateDb((current) => {
        current.users = current.users.filter((row) => row.id !== user.id);
        delete current.profiles[String(user.id)];
        current.assessments = current.assessments.filter((row) => row.userId !== user.id);
        current.programs = current.programs.filter((row) => row.userId !== user.id);
        const removedSubmissions = current.submissions.filter((row) => row.userId === user.id).map((row) => row.id);
        current.submissions = current.submissions.filter((row) => row.userId !== user.id);
        current.submissionEvents = current.submissionEvents.filter((row) => !removedSubmissions.includes(row.submissionId));
        current.academicRecords = current.academicRecords.filter((row) => row.userId !== user.id);
        current.certificates = current.certificates.filter((row) => row.userId !== user.id);
        current.tickets = current.tickets.filter((row) => row.userId !== user.id);
        current.notifications = current.notifications.filter((row) => row.userId !== user.id);
        current.session = null;
      });
      return { ok: true };
    })() as unknown as T;
  }

  if (route === 'GET /notifications') {
    const user = requireUser(db);
    const rows = db.notifications
      .filter((row) => row.userId === user.id && !row.dismissedAt)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((row): NotificationItem => ({
        id: row.id,
        kind: row.kind ?? 'general',
        title: row.title,
        body: row.body,
        href: row.href ?? null,
        readAt: row.readAt,
        createdAt: row.createdAt
      }));
    return { notifications: rows, unread: rows.filter((row) => !row.readAt).length } as T;
  }

  if (route === 'POST /notifications/read') {
    const user = requireUser(db);
    return updateDb((current) => {
      current.notifications
        .filter((row) => row.userId === user.id && !row.readAt && !row.dismissedAt)
        .forEach((row) => {
          row.readAt = now();
        });
      return { ok: true } as T;
    });
  }

  if (route === 'POST /notifications/dismiss-read') {
    const user = requireUser(db);
    return updateDb((current) => {
      current.notifications
        .filter((row) => row.userId === user.id && row.readAt && !row.dismissedAt)
        .forEach((row) => {
          row.dismissedAt = now();
        });
      return { ok: true } as T;
    });
  }

  const notificationMatch = pathname.match(/^\/notifications\/(\d+)\/(read|dismiss)$/);
  if (notificationMatch && method === 'POST') {
    const user = requireUser(db);
    const id = Number(notificationMatch[1]);
    const action = notificationMatch[2];
    return updateDb((current) => {
      const row = current.notifications.find((item) => item.id === id && item.userId === user.id);
      if (!row) throw new ApiError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found');
      if (action === 'read') {
        row.readAt = row.readAt ?? now();
      } else {
        row.readAt = row.readAt ?? now();
        row.dismissedAt = now();
      }
      return { ok: true } as T;
    });
  }

  // ---- updates and announcements
  if (route === 'GET /announcements') {
    const user = requireUser(db);
    return updateDb((current) => {
      deliverDueAnnouncementsLocal(current);
      const reader = announcementReader(current, user);
      const visible = current.announcements
        .filter((item) => canViewAnnouncement(item, reader))
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return String(effectiveDate(b) ?? '').localeCompare(String(effectiveDate(a) ?? ''));
        });
      return {
        announcements: visible.map(announcementPayload),
        categories: ANNOUNCEMENT_CATEGORIES,
        note: 'Only announcements intended for your account are shown.'
      } as T;
    });
  }

  const announcementMatch = pathname.match(/^\/announcements\/(\d+)$/);
  if (announcementMatch && method === 'GET') {
    const user = requireUser(db);
    return updateDb((current) => {
      deliverDueAnnouncementsLocal(current);
      const item = current.announcements.find((row) => row.id === Number(announcementMatch[1]));
      if (!item || !canViewAnnouncement(item, announcementReader(current, user))) {
        throw new ApiError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found');
      }
      return { announcement: announcementPayload(item) } as T;
    });
  }

  if (route === 'GET /dashboard') {
    const user = requireUser(db);
    const summary = db.assessments
      .filter((row) => row.userId === user.id)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    const submitted = summary.filter((row) => row.status === 'submitted');
    const latestPre = [...submitted].reverse().find((row) => row.type === 'pre') ?? null;
    const latestPost = [...submitted].reverse().find((row) => row.type === 'post') ?? null;
    const inProgress = summary.find((row) => row.status === 'in_progress') ?? null;
    const program = db.programs.find((row) => row.userId === user.id && row.status === 'active') ?? null;
    const profile = profilePayload(db, user.id);
    const due = program
      ? new Date(new Date(program.createdAt).getTime() + program.reassessmentAfterDays * 86400000).toISOString()
      : null;
    const data: DashboardData = {
      user: publicUser(user),
      profile,
      assessment: {
        preSubmitted: submitted.filter((row) => row.type === 'pre').length,
        postSubmitted: submitted.filter((row) => row.type === 'post').length,
        latestPre: latestPre ? assessmentSummary(latestPre) : null,
        latestPost: latestPost ? assessmentSummary(latestPost) : null,
        inProgress: inProgress ? assessmentSummary(inProgress) : null
      },
      selectedStrand: profile?.selectedStrand ?? null,
      program: program ? programPayload(db, program) : null,
      reassessment: due
        ? { recommendedAt: due, due: Date.now() >= new Date(due).getTime(), completed: Boolean(latestPost) }
        : null,
      openTickets: db.tickets.filter(
        (row) => row.userId === user.id && (row.status === 'open' || row.status === 'in_review')
      ).length
    };
    const academicRows = db.academicRecords
      .filter((row) => row.userId === user.id)
      .map(academicPayload)
      .sort((a, b) => b.schoolYear.localeCompare(a.schoolYear) || a.subject.localeCompare(b.subject));
    const completed = db.programs
      .filter((row) => row.userId === user.id)
      .flatMap((program) => program.activities.filter((row) => row.status === 'completed'));
    data.stage = gradeStage(profile?.gradeLevel);
    data.academics = summarizeAcademics(academicRows);
    data.academicRecords = academicRows;
    data.certificates = db.certificates.filter((row) => row.userId === user.id).map(certificatePayload);
    data.completion = completionFor(db, user.id);
    data.growth = growthTimeline({
      records: academicRows,
      stageFor: gradeStage,
      completedActivities: completed.map(() => ({ gradeLevel: profile?.gradeLevel ?? null })),
      assessments: submitted.map((row) => ({ gradeLevel: profile?.gradeLevel ?? null, type: row.type }))
    });
    return data as T;
  }

  // ---- student-owned academic records
  if (route === 'GET /academics') {
    const user = requireUser(db);
    const records = db.academicRecords
      .filter((row) => row.userId === user.id)
      .map(academicPayload)
      .sort((a, b) => b.schoolYear.localeCompare(a.schoolYear) || a.subject.localeCompare(b.subject));
    return {
      records,
      summary: summarizeAcademics(records),
      subjects: SUBJECTS,
      gradeLevels: ACADEMIC_GRADES,
      sources: GRADE_SOURCES,
      note: 'Only you can see these records. A grade you enter is always labelled as self-reported.'
    } as T;
  }

  const academicMatch = pathname.match(/^\/academics\/(\d+)$/);
  if (route === 'POST /academics') {
    const user = requireUser(db);
    const problems = validateAcademicRecord(payload);
    if (problems.length) throw new ApiError(400, 'INVALID_ACADEMIC_RECORD', problems[0]);
    const normalized = normalizeAcademicRecord(payload);
    return updateDb((current) => {
      const duplicate = current.academicRecords.find(
        (row) =>
          row.userId === user.id &&
          row.schoolYear === normalized.schoolYear &&
          row.gradeLevel === normalized.gradeLevel &&
          row.subject === normalized.subject
      );
      if (duplicate) {
        throw new ApiError(409, 'DUPLICATE_RECORD', 'You already recorded this subject for that school year and grade.');
      }
      const record: LocalAcademicRecord = {
        id: nextId(current),
        userId: user.id,
        ...normalized,
        gradeLevel: normalized.gradeLevel as LocalAcademicRecord['gradeLevel'],
        verificationStatus: 'self_reported',
        createdAt: now(),
        updatedAt: now()
      };
      current.academicRecords.push(record);
      issueCertificate(current, user);
      return { record: academicPayload(record) } as T;
    });
  }

  if (academicMatch && method === 'PUT') {
    const user = requireUser(db);
    const id = Number(academicMatch[1]);
    const problems = validateAcademicRecord(payload);
    if (problems.length) throw new ApiError(400, 'INVALID_ACADEMIC_RECORD', problems[0]);
    const normalized = normalizeAcademicRecord(payload);
    return updateDb((current) => {
      const record = current.academicRecords.find((row) => row.id === id && row.userId === user.id);
      if (!record) throw new ApiError(404, 'ACADEMIC_RECORD_NOT_FOUND', 'Academic record not found');
      // Verification status is deliberately not writable here.
      Object.assign(record, normalized, { updatedAt: now() });
      return { record: academicPayload(record) } as T;
    });
  }

  if (academicMatch && method === 'DELETE') {
    const user = requireUser(db);
    const id = Number(academicMatch[1]);
    return updateDb((current) => {
      const record = current.academicRecords.find((row) => row.id === id && row.userId === user.id);
      if (!record) throw new ApiError(404, 'ACADEMIC_RECORD_NOT_FOUND', 'Academic record not found');
      current.academicRecords = current.academicRecords.filter((row) => row.id !== id);
      return { ok: true } as T;
    });
  }

  // ---- anonymous feedback (no account reference is stored)
  if (route === 'POST /feedback') {
    const user = requireUser(db);
    if (user.role !== 'student') throw new ApiError(403, 'FORBIDDEN', 'Student feedback is collected from student accounts only.');
    const rating = Number(payload.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new ApiError(400, 'INVALID_RATING', 'Choose a star rating from 1 to 5.');
    }
    return updateDb((current) => {
      const redacted = redactFeedback(typeof payload.message === 'string' ? payload.message : '');
      current.feedback.push({
        id: nextId(current),
        rating,
        // Only the redacted text is kept; no raw free text is retained.
        message: redacted,
        redactedMessage: redacted,
        createdAt: now()
      });
      notifyLocalAdmins(current, {
        kind: 'feedback',
        title: 'New anonymous feedback',
        body: `A ${rating}-star rating was submitted. The comment is stored without an account.`,
        href: '/admin/feedback'
      });
      return {
        ok: true,
        message:
          'Thank you. Your rating and review are stored without your name or account, so administrators see only anonymous feedback.'
      } as T;
    });
  }

  // ---- certificates
  if (route === 'GET /certificates') {
    const user = requireUser(db);
    return {
      certificates: db.certificates
        .filter((row) => row.userId === user.id)
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
        .map(certificatePayload),
      completion: completionFor(db, user.id),
      disclaimer: CERTIFICATE_DISCLAIMER
    } as T;
  }

  if (route === 'POST /certificates/issue') {
    const user = requireUser(db);
    return updateDb((current) => {
      const completion = completionFor(current, user.id);
      if (!completion.met) {
        throw new ApiError(409, 'REQUIREMENTS_NOT_MET', 'Complete every configured requirement before a certificate can be issued.');
      }
      issueCertificate(current, user);
      return {
        certificate: certificatePayload(
          current.certificates.find((row) => row.userId === user.id && !row.revokedAt) as LocalCertificateRecord
        ),
        completion
      } as T;
    });
  }

  const certificateMatch = pathname.match(/^\/certificates\/(\d+)\/revoke$/);
  if (certificateMatch && method === 'POST') {
    const user = requireUser(db);
    return updateDb((current) => {
      const record = current.certificates.find((row) => row.id === Number(certificateMatch[1]) && row.userId === user.id);
      if (!record) throw new ApiError(404, 'CERTIFICATE_NOT_FOUND', 'Certificate not found');
      record.revokedAt = record.revokedAt ?? now();
      record.revokeReason = typeof payload.reason === 'string' ? payload.reason.slice(0, 300) : 'Revoked by the certificate holder.';
      return { certificate: certificatePayload(record) } as T;
    });
  }

  // ---- assessments
  if (route === 'GET /assessments') {
    const user = requireUser(db);
    return {
      assessments: db.assessments
        .filter((row) => row.userId === user.id)
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt) || b.id - a.id)
        .map(assessmentSummary)
    } as T;
  }

  if (route === 'POST /assessments') {
    const user = requireUser(db);
    const type = payload.type === 'post' ? 'post' : 'pre';
    const record = createAssessment(user, type);
    const fresh = readDb();
    return { assessment: assessmentPayload(fresh, ownAssessment(fresh, record.id, user.id)) } as T;
  }

  const assessmentMatch = pathname.match(/^\/assessments\/(\d+)(\/questions|\/answers|\/submit|\/selection)?$/);
  if (assessmentMatch) {
    const user = requireUser(db);
    const id = Number(assessmentMatch[1]);
    const action = assessmentMatch[2] ?? '';
    if (method === 'GET' && action === '') {
      return { assessment: assessmentPayload(db, ownAssessment(db, id, user.id)) } as T;
    }
    if (method === 'GET' && action === '/questions') {
      const record = ownAssessment(db, id, user.id);
      return {
        questionnaireVersion: record.questionnaireVersion,
        questions: questionnaireMeta(
          gradeNumber(record.questionnaireVersion) ? `Grade ${gradeNumber(record.questionnaireVersion)}` : null
        ).questions
      } as T;
    }
    if (method === 'PATCH' && action === '/answers') {
      return saveAnswers(user, id, payload.answers) as T;
    }
    if (method === 'POST' && action === '/submit') {
      return submitAssessment(user, id, payload) as T;
    }
    if (method === 'POST' && action === '/selection') {
      return selectStrand(user, id, payload.strandSlug) as T;
    }
  }

  // ---- programmes
  if (route === 'GET /programs/current') {
    const user = requireUser(db);
    const program = db.programs.find((row) => row.userId === user.id && row.status === 'active') ?? null;
    return { program: program ? programPayload(db, program) : null } as T;
  }

  if (route === 'POST /programs/generate') {
    const user = requireUser(db);
    return generateProgram(user, payload) as T;
  }

  const programMatch = pathname.match(/^\/programs\/(\d+)$/);
  if (programMatch && method === 'GET') {
    const user = requireUser(db);
    return { program: programPayload(db, ownProgram(db, Number(programMatch[1]), user.id)) } as T;
  }

  if (programMatch && method === 'PATCH') {
    const user = requireUser(db);
    return updateDb((current) => {
      const program = ownProgram(current, Number(programMatch[1]), user.id);
      const status = payload.status;
      if (status !== 'active' && status !== 'completed' && status !== 'archived') {
        throw new ApiError(400, 'INVALID_STATUS', 'Unknown programme status');
      }
      program.status = status;
      program.updatedAt = now();
      return { program: programPayload(db, program) } as T;
    });
  }

  const activityMatch = pathname.match(/^\/program-activities\/(\d+)(\/start|\/draft|\/submit|\/alternatives|\/retry-evaluation)?$/);
  if (activityMatch) {
    const user = requireUser(db);
    const id = Number(activityMatch[1]);
    const action = activityMatch[2] ?? '';

    if (method === 'GET' && action === '') {
      const { program, activity } = programActivityState(db, id, user.id);
      const payloadProgram = programPayload(db, program);
      const found = payloadProgram.activities.find((row) => row.id === activity.id) ?? null;
      const record = submissionFor(db, activity.id);
      return {
        activity: found,
        submission: record ? submissionDetail(db, record) : null,
        program: { id: payloadProgram.id, name: payloadProgram.name, progress: payloadProgram.progress }
      } as T;
    }

    if (method === 'POST' && action === '/start') {
      return updateDb((current) => {
        const { activity } = programActivityState(current, id, user.id);
        const record = submissionFor(current, activity.id);
        if (!record && activity.status !== 'completed') {
          if (activity.status === 'not_started') {
            activity.status = 'in_progress';
            activity.startedAt = now();
          }
        }
        return { ok: true, status: deriveActivityStatus(activity.status, record) } as T;
      });
    }

    if (method === 'POST' && action === '/draft') {
      return writeSubmission(user, id, payload, false) as T;
    }

    if (method === 'POST' && action === '/submit') {
      return writeSubmission(user, id, payload, true) as T;
    }

    if (method === 'POST' && action === '/retry-evaluation') {
      return updateDb((current) => {
        const { program, activity: state } = programActivityState(current, id, user.id);
        reconcileLocalEvaluations(current);
        const record = submissionFor(current, state.id);
        if (!record) throw new ApiError(404, 'NO_SUBMISSION', 'No saved work to check yet.');
        if (record.status === 'approved') {
          throw new ApiError(409, 'ALREADY_APPROVED', 'This activity has already passed.');
        }
        const result = applyLocalEvaluation(current, user, program, state, record, {
          answer: record.answer,
          attachment: record.attachment,
          responses: state.responses ?? [],
          timestamp: now()
        });
        program.updatedAt = now();
        return {
          submission: submissionDetail(current, record),
          status: deriveActivityStatus(state.status, record),
          checkScore: result.checkScore,
          checkFeedback: result.checkFeedback,
          evaluation: record.evaluation ?? null
        } as T;
      });
    }

    if (method === 'GET' && action === '/alternatives') {
      const { program, activity: state } = programActivityState(db, id, user.id);
      const seed = ACTIVITIES.find((row) => row.slug === state.activitySlug);
      const alternatives = seed
        ? ACTIVITIES.filter(
            (row) =>
              row.targetCategory === seed.targetCategory &&
              row.strand === program.strandSlug &&
              row.slug !== seed.slug &&
              !program.activities.some((activity) => activity.activitySlug === row.slug)
          )
            .sort((a, b) => a.difficulty - b.difficulty)
            .slice(0, 6)
            .map((row, index) => ({
              id: index + 1,
              slug: row.slug,
              title: row.title,
              tier: row.tier,
              minutes: row.minutes,
              difficulty: row.difficulty
            }))
        : [];
      return { alternatives, category: seed?.targetCategory ?? null } as T;
    }
  }

  // ---- progress
  if (route === 'GET /progress') {
    const user = requireUser(db);
    const rows = db.assessments
      .filter((row) => row.userId === user.id && row.status === 'submitted')
      .sort((a, b) => (a.submittedAt ?? '').localeCompare(b.submittedAt ?? ''));
    const series = rows.map((row) => ({
      id: row.id,
      type: row.type,
      submittedAt: row.submittedAt,
      categories: (row.result?.categoryScores ?? []).map((category) => ({
        key: category.key,
        label: category.label,
        percent: category.percent
      })),
      topStrand: row.result?.ranked?.[0]
        ? { code: row.result.ranked[0].code, score: row.result.ranked[0].score }
        : null,
      selectedStrand: row.selectedStrand
    }));

    const comparisons = rows
      .filter((row) => row.type === 'post' && row.baselineAssessmentId)
      .map((row) => {
        const baseline = rows.find((candidate) => candidate.id === row.baselineAssessmentId);
        if (!baseline?.result || !row.result) return null;
        return {
          currentAssessmentId: row.id,
          comparison: compareResults(
            { ...(baseline.result as unknown as AssessmentResult), assessmentId: baseline.id, submittedAt: baseline.submittedAt ?? undefined } as never,
            { ...(row.result as unknown as AssessmentResult), assessmentId: row.id, submittedAt: row.submittedAt ?? undefined } as never
          ) as unknown as Comparison
        };
      })
      .filter((entry): entry is { currentAssessmentId: number; comparison: Comparison } => entry !== null);

    const programs = db.programs.filter((row) => row.userId === user.id).map((row) => programPayload(db, row));
    const completedActivities = programs.flatMap((program) =>
      program.activities
        .filter((activity) => activity.status === 'completed')
        .map((activity) => ({
          programId: program.id,
          programName: program.name,
          title: activity.title,
          category: activity.targetCategoryLabel,
          completedAt: activity.completedAt,
          checkScore: activity.checkScore
        }))
    );

    return {
      series,
      comparisons,
      programs,
      completedActivities,
      submissions: db.submissions.filter((row) => row.userId === user.id),
      summary: {
        assessments: rows.length,
        preAssessments: rows.filter((row) => row.type === 'pre').length,
        postAssessments: rows.filter((row) => row.type === 'post').length,
        activitiesCompleted: completedActivities.length,
        programsCompleted: programs.filter((program) => program.status === 'completed').length
      }
    } as T;
  }

  if (route === 'GET /progress/compare') {
    const user = requireUser(db);
    const params = new URLSearchParams(search);
    const from = ownAssessment(db, Number(params.get('from')), user.id);
    const to = ownAssessment(db, Number(params.get('to')), user.id);
    if (!from.result || !to.result) throw new ApiError(409, 'NO_RESULT', 'Both assessments must be submitted');
    return {
      comparison: compareResults(
        { ...(from.result as unknown as AssessmentResult), assessmentId: from.id, submittedAt: from.submittedAt ?? undefined } as never,
        { ...(to.result as unknown as AssessmentResult), assessmentId: to.id, submittedAt: to.submittedAt ?? undefined } as never
      )
    } as T;
  }

  // ---- support
  if (route === 'GET /support/tickets') {
    const user = requireUser(db);
    return {
      tickets: db.tickets
        .filter((row) => row.userId === user.id)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(ticketPayload)
    } as T;
  }

  if (route === 'POST /support/tickets') {
    const user = requireUser(db);
    const subject = text(payload.subject, 'Subject', { min: 4, max: 160 });
    const category = text(payload.category, 'Category', { min: 2, max: 60 });
    const message = text(payload.message, 'Message', { min: 10, max: 4000 });
    const priority = payload.priority === 'low' || payload.priority === 'high' ? payload.priority : 'normal';
    return updateDb((current) => {
      const ticket: LocalTicketRecord = {
        id: nextId(current),
        userId: user.id,
        subject,
        category,
        status: 'open',
        priority,
        createdAt: now(),
        updatedAt: now(),
        messages: [{ id: nextId(current), authorRole: 'student', authorName: user.name, body: message, createdAt: now() }]
      };
      current.tickets.push(ticket);
      notifyLocalAdmins(current, {
        kind: 'ticket',
        title: 'New support request',
        body: `A ${category} request needs attention in the support inbox.`,
        href: '/admin/tickets'
      });
      return { ticket: ticketPayload(ticket) } as T;
    });
  }

  const ticketMatch = pathname.match(/^\/support\/tickets\/(\d+)\/messages$/);
  if (ticketMatch && method === 'POST') {
    const user = requireUser(db);
    return updateDb((current) => {
      const ticket = current.tickets.find((row) => row.id === Number(ticketMatch[1]) && row.userId === user.id);
      if (!ticket) throw new ApiError(404, 'TICKET_NOT_FOUND', 'Ticket not found');
      const message = text(payload.body, 'Message', { min: 2, max: 4000 });
      ticket.messages.push({ id: nextId(current), authorRole: 'student', authorName: user.name, body: message, createdAt: now() });
      ticket.updatedAt = now();
      return { ticket: ticketPayload(ticket) } as T;
    });
  }

  // ---- administration, answered from the local browser database
  if (pathname.startsWith('/admin')) return adminRoute<T>(pathname, method, payload, search, db);

  // Email confirmation, the AI assistant and staff replies need the optional
  // Node backend; they are not simulated here.
  if (pathname === '/ai/status' || pathname.startsWith('/coach') || pathname.startsWith('/support/messages')) {
    throw new ApiError(
      404,
      'STATIC_UNAVAILABLE',
      'This feature needs the optional server deployment and is not available in the static build.'
    );
  }

  throw new ApiError(404, 'NOT_FOUND', `No static handler for ${route}`);
}
