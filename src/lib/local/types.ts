import type { StrandEvaluation, ThemeName } from '../../types/api';
import type {
  AnnouncementAudience,
  AnnouncementCategory,
  AnnouncementLink,
  AnnouncementStatus
} from '../../../shared/announcements.js';

export interface LocalUserRecord {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: 'student' | 'admin';
  status: 'active' | 'suspended';
  verifiedAt: string | null;
  theme: ThemeName;
  createdAt: string;
  lastLoginAt?: string | null;
}

/** Settings the administrator area can change, stored with the local database. */
export interface LocalSettingsRecord {
  retentionMonths: number;
  supportEmail: string;
  notice: string;
  requirements: { questionnaires: number; activities: number; academicRecords: number };
}

export interface LocalProfileRecord {
  gradeLevel: string | null;
  gradeConfirmedAt: string | null;
  gradeEnrolledYear: number | null;
  grade9EnrolledYear: number | null;
  accountExpiresAt: string | null;
  school: string | null;
  city: string | null;
  interests: string | null;
  strengths: string | null;
  goals: string | null;
  learningPreference: string | null;
  careerInterest: string | null;
  selectedStrand: string | null;
  consentAt: string | null;
  avatarData?: string | null;
  updatedAt: string | null;
}

/**
 * A stored result is the shared engine's output plus the assessment identity.
 * Types are intentionally structural so shared/engine.js stays the single
 * implementation of scoring.
 */
export interface LocalAssessmentResult {
  algorithmVersion: string;
  answeredCount: number;
  total: number;
  answers: Record<string, string[]>;
  categoryScores: {
    key: string;
    label: string;
    short: string;
    raw: number;
    maximum: number;
    normalized: number;
    percent: number;
    sources: { questionCode: string; optionCode: string; label: string; points: number }[];
  }[];
  ranked: {
    slug: string;
    code: string;
    name: string;
    track: string;
    score: number;
    level: string;
    levelLabel: string;
    rank: number;
    explanation: string;
    evidence: { category: string; label: string; normalised: number; percent: number; weight: number; answers: string[] }[];
    gaps: { key: string; label: string; description: string }[];
  }[];
  strengths: { key: string; label: string; percent: number; description: string }[];
  development: { key: string; label: string; percent: number; description: string; developing: string }[];
  warnings: { type: string; message: string }[];
  topStrand: unknown;
}

export interface LocalAssessmentRecord {
  id: number;
  userId: number;
  type: 'pre' | 'post';
  status: 'in_progress' | 'submitted';
  startedAt: string;
  submittedAt: string | null;
  algorithmVersion: string;
  questionnaireVersion: string;
  answers: Record<string, string[]>;
  selectedStrand: string | null;
  selectedAt: string | null;
  baselineAssessmentId: number | null;
  result: LocalAssessmentResult | null;
}

export interface LocalProgramActivityRecord {
  id: number;
  activitySlug: string;
  sequence: number;
  status: 'not_started' | 'in_progress' | 'completed';
  startedAt: string | null;
  completedAt: string | null;
  reflection: string | null;
  checkScore: number | null;
  responses: (number | null)[] | null;
}

export interface LocalProgramRecord {
  id: number;
  userId: number;
  assessmentId: number;
  name: string;
  goal: string;
  strandSlug: string;
  targetCategories: string[];
  status: 'active' | 'completed' | 'archived';
  reassessmentAfterDays: number;
  createdAt: string;
  updatedAt: string;
  activities: LocalProgramActivityRecord[];
}

export type LocalSubmissionStatus = 'draft' | 'submitted' | 'under_review' | 'needs_revision' | 'approved';

export interface LocalAttachment {
  name: string;
  type: string;
  size: number;
  /** Data URL. Stored in this browser only; never uploaded by the static build. */
  data: string;
}

/** One student's work for one programme activity. One row per activity. */
export interface LocalSubmissionRecord {
  id: number;
  programActivityId: number;
  programId: number;
  userId: number;
  activitySlug: string;
  strandSlug: string;
  status: LocalSubmissionStatus;
  answer: string;
  attachment: LocalAttachment | null;
  revision: number;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewerId: number | null;
  reviewerName: string | null;
  feedback: string | null;
  /** Criteria-level result from the built-in evaluator. Absent on older records. */
  evaluation?: StrandEvaluation | null;
  createdAt: string;
  updatedAt: string;
}

/** One saved evaluation snapshot in this browser. Append-only. */
export interface LocalEvaluationHistoryRecord {
  id: number;
  submissionId: number;
  userId: number;
  version: string;
  rubricVersion: string | null;
  evaluationStatus: string;
  score: number | null;
  maxScore: number | null;
  percent: number | null;
  previousStatus?: string | null;
  reason?: string | null;
  evaluation: StrandEvaluation | null;
  createdAt: string;
}

/** Append-only history so a returned submission keeps its earlier attempts. */
export interface LocalSubmissionEvent {
  id: number;
  submissionId: number;
  action: 'draft_saved' | 'submitted' | 'review_started' | 'approved' | 'returned';
  actorRole: 'student' | 'admin' | 'system';
  actorName: string;
  note: string | null;
  createdAt: string;
}

/** One student-owned subject record. Verification is never student-writable. */
export interface LocalAcademicRecord {
  id: number;
  userId: number;
  schoolYear: string;
  gradeLevel: 'Grade 6' | 'Grade 7' | 'Grade 8' | 'Grade 9';
  subject: string;
  firstGrading: number | null;
  secondGrading: number | null;
  thirdGrading: number | null;
  fourthGrading: number | null;
  finalGrade: number | null;
  source: string;
  verificationStatus: 'self_reported' | 'school_verified';
  reference: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Anonymous feedback: deliberately no userId or account reference. */
export interface LocalFeedbackRecord {
  id: number;
  rating: number;
  message: string;
  redactedMessage: string;
  createdAt: string;
}

export interface LocalCertificateRecord {
  id: number;
  userId: number;
  code: string;
  title: string;
  program: string;
  gradeLevel: string | null;
  requirements: { questionnaires: number; activities: number; academicRecords: number };
  issuedAt: string;
  revokedAt: string | null;
  revokeReason: string | null;
}

export interface LocalTicketMessage {
  id: number;
  authorRole: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface LocalTicketRecord {
  id: number;
  userId: number;
  subject: string;
  category: string;
  status: 'open' | 'in_review' | 'resolved' | 'closed';
  priority: 'low' | 'normal' | 'high';
  createdAt: string;
  updatedAt: string;
  messages: LocalTicketMessage[];
}

export interface LocalNotificationRecord {
  id: number;
  userId: number;
  kind?: string;
  title: string;
  body: string;
  href?: string | null;
  readAt: string | null;
  dismissedAt?: string | null;
  createdAt: string;
}

export interface LocalSession {
  userId: number;
  token: string;
  expiresAt: string;
}

/** One administrator announcement. Stored in this browser in the static build. */
export interface LocalAnnouncementRecord {
  id: number;
  title: string;
  category: AnnouncementCategory;
  summary: string;
  body: string;
  status: AnnouncementStatus;
  audience: AnnouncementAudience;
  gradeLevels: string[];
  pinned: boolean;
  imageUrl: string | null;
  attachmentUrl: string | null;
  links: AnnouncementLink[];
  publishAt: string | null;
  publishedAt: string | null;
  notifiedAt: string | null;
  createdBy: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocalDatabase {
  version: 4;
  nextId: number;
  users: LocalUserRecord[];
  profiles: Record<string, LocalProfileRecord>;
  assessments: LocalAssessmentRecord[];
  programs: LocalProgramRecord[];
  submissions: LocalSubmissionRecord[];
  submissionEvents: LocalSubmissionEvent[];
  evaluationHistory: LocalEvaluationHistoryRecord[];
  academicRecords: LocalAcademicRecord[];
  feedback: LocalFeedbackRecord[];
  certificates: LocalCertificateRecord[];
  tickets: LocalTicketRecord[];
  notifications: LocalNotificationRecord[];
  announcements: LocalAnnouncementRecord[];
  settings: LocalSettingsRecord;
  session: LocalSession | null;
}
