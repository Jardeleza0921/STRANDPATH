export type Role = 'student' | 'admin';
export type ThemeName = 'green' | 'blue' | 'red' | 'violet';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  status: 'active' | 'suspended';
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  mustChangePassword: boolean;
  theme: ThemeName;
}

export interface Profile {
  gradeLevel: string | null;
  gradeConfirmedAt?: string | null;
  gradeEnrolledYear?: number | null;
  grade9EnrolledYear?: number | null;
  accountExpiresAt?: string | null;
  school: string | null;
  city: string | null;
  interests: string | null;
  strengths: string | null;
  goals: string | null;
  learningPreference: string | null;
  careerInterest: string | null;
  selectedStrand: string | null;
  theme?: ThemeName;
  consentAt: string | null;
  /** Optional profile picture as a small image data URL. Owner-only. */
  avatarData?: string | null;
  updatedAt: string | null;
}

export interface NotificationItem {
  id: number;
  kind?: string;
  title: string;
  body: string;
  /** In-app route for the related record, when the event has one. */
  href?: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface EmailStatus {
  configured: boolean;
  transport: string;
  from: string | null;
  host: string | null;
  note: string;
}

export interface AuthConfig {
  google: { configured: boolean; clientId: string | null; note: string };
  email: EmailStatus;
  otpTtlMinutes: number;
  passwordRule: string;
  registration: string;
}

export interface VerificationState {
  emailSent: boolean;
  emailDelivery: string;
  emailError?: string;
  expiresAt?: string;
  note?: string;
}

export interface QuestionOption {
  id: number;
  code: string;
  label: string;
  hint: string | null;
  scores: Record<string, number>;
  orderIndex: number;
}

export interface Question {
  id: number;
  code: string;
  section: string;
  dimension: string | null;
  prompt: string;
  helper: string | null;
  kind: 'single' | 'multi' | 'scale';
  maxChoices: number | null;
  weight: number;
  validationStatus: string;
  options: QuestionOption[];
}

export interface QuestionnaireMeta {
  version: string;
  title: string;
  notes: string;
  gradeLevel?: string | null;
  stage?: string;
  intro?: string;
  readingLevel?: string;
  algorithmVersion: string;
  validationNotice: string;
  categories: { key: string; label: string; description: string; developing?: string }[];
  sections: string[];
  questions: Question[];
}

export interface GradeStage {
  grade: number;
  stage: string;
  purpose: string;
  summary: string;
  tone: string;
  readingLevel: string;
  questionnaireSize: number;
  activityTier: string;
  intro: string;
}

export interface AcademicRecord {
  id: number;
  schoolYear: string;
  gradeLevel: string;
  subject: string;
  firstGrading: number | null;
  secondGrading: number | null;
  thirdGrading: number | null;
  fourthGrading: number | null;
  finalGrade: number | null;
  average: number | null;
  source: string;
  verificationStatus: 'self_reported' | 'school_verified';
  reference: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AcademicSummary {
  hasData: boolean;
  recordCount: number;
  overall: number | null;
  trend: number | null;
  subjects: { subject: string; average: number; records: number; years: number }[];
  years: { schoolYear: string; average: number; records: number }[];
  levels: { gradeLevel: string; average: number | null; records: number }[];
  periods: { period: string; average: number | null }[];
  strongest: { subject: string; average: number } | null;
  needsSupport: { subject: string; average: number } | null;
  verification: { selfReported: number; schoolVerified: number };
  note: string;
}

export interface GrowthStage {
  gradeLevel: string;
  stage: string;
  purpose: string;
  academicAverage: number | null;
  subjects: string[];
  activities: number;
  assessments: number;
  status: 'recorded' | 'upcoming';
}

export interface CompletionState {
  met: boolean;
  percent: number;
  checklist: { key: string; label: string; complete: boolean; current: number; required: number }[];
  requirements: { questionnaires: number; activities: number; academicRecords: number };
}

export interface Certificate {
  id: number;
  code: string;
  title: string;
  program: string;
  gradeLevel: string | null;
  requirements: { questionnaires: number; activities: number; academicRecords: number };
  issuedAt: string;
  revokedAt: string | null;
  status: 'valid' | 'revoked' | 'not_found';
  verifyUrl: string;
  disclaimer: string;
}

export interface CategoryScore {
  key: string;
  label: string;
  short: string;
  raw: number;
  maximum: number;
  normalized: number;
  percent: number;
  sources: { questionCode: string; optionCode: string; label: string; points: number }[];
}

export interface StrandEvidence {
  category: string;
  label: string;
  normalised: number;
  percent: number;
  weight: number;
  answers: string[];
}

export interface RankedStrand {
  slug: string;
  code: string;
  name: string;
  track: string;
  score: number;
  level: 'strong' | 'good' | 'possible' | 'exploratory';
  levelLabel: string;
  rank: number;
  explanation: string;
  evidence: StrandEvidence[];
  gaps: { key: string; label: string; description: string }[];
}

export interface AssessmentResult {
  algorithmVersion: string;
  answeredCount: number;
  total: number;
  categoryScores: CategoryScore[];
  ranked: RankedStrand[];
  strengths: { key: string; label: string; percent: number; description: string }[];
  development: { key: string; label: string; percent: number; description: string; developing: string }[];
  warnings: { type: string; message: string }[];
  topStrand: RankedStrand | null;
}

export interface ComparisonCategory {
  key: string;
  label: string;
  before: number | null;
  after: number;
  delta: number | null;
}

export interface Comparison {
  previousAssessmentId: number | null;
  currentAssessmentId: number | null;
  previousDate: string | null;
  currentDate: string | null;
  categories: ComparisonCategory[];
  strands: { slug: string; code: string; name: string; before: number | null; after: number; delta: number | null; rankBefore: number | null; rankAfter: number }[];
  improved: ComparisonCategory[];
  declined: ComparisonCategory[];
  note: string;
}

export interface Assessment {
  id: number;
  type: 'pre' | 'post';
  status: 'in_progress' | 'submitted';
  startedAt: string;
  submittedAt: string | null;
  algorithmVersion: string;
  questionnaireVersion: string | null;
  questionnaireTitle: string | null;
  answers: Record<string, string[]>;
  selectedStrand: string | null;
  selectedAt: string | null;
  baselineAssessmentId: number | null;
  answeredCount?: number;
  total?: number;
  comparison?: Comparison;
  categoryScores?: CategoryScore[];
  ranked?: RankedStrand[];
  strengths?: AssessmentResult['strengths'];
  development?: AssessmentResult['development'];
  warnings?: AssessmentResult['warnings'];
}

export interface AssessmentSummary {
  id: number;
  type: 'pre' | 'post';
  status: 'in_progress' | 'submitted';
  startedAt: string;
  submittedAt: string | null;
  questionnaireVersion: string | null;
  algorithmVersion: string;
  selectedStrand: string | null;
  topStrand: { slug: string; code: string; name: string; score: number; level: string } | null;
  ranked: { rank: number; slug: string; code: string; score: number }[];
  answeredCount: number | null;
  total: number | null;
  hasResult: boolean;
}

export interface Strand {
  slug: string;
  code: string;
  name: string;
  track: string;
  tagline: string;
  summary: string;
  interests: string[];
  skills: string[];
  learn: string[];
  suitedFor: string[];
  collegeFields: string[];
  careerAreas: string[];
  considerations: string[];
  weights: Record<string, number>;
  active: boolean;
}

export type SubmissionStatus = 'draft' | 'submitted' | 'under_review' | 'needs_revision' | 'approved';
export type ActivityStatus =
  | 'not_started'
  | 'in_progress'
  | 'submitted'
  | 'under_review'
  | 'needs_revision'
  | 'completed';

export interface SubmissionAttachment {
  name: string;
  type: string;
  size: number;
}

/** Result of STRANDPATH's built-in activity evaluation. No model is involved. */
export interface StrandEvaluation {
  version: string;
  method: string;
  activitySlug: string;
  activityTitle: string;
  strand: string | null;
  strandName: string | null;
  criteria: {
    id: string;
    label: string;
    status: 'met' | 'partial' | 'missing';
    points: number;
    maxPoints: number;
    weight: number;
    looksFor: string;
    matched: string[];
    missing?: string[];
    evidence?: string | null;
    required: boolean;
    requirementMet: boolean;
    mandatory?: boolean;
  }[];
  score: number;
  maxScore: number;
  percent: number;
  relevance: number;
  classification?: 'correct' | 'partially_correct' | 'incorrect' | 'irrelevant' | 'incomplete' | 'needs_review';
  calculationErrors?: string[];
  mandatoryMissing?: string[];
  confidence: number;
  reviewRequired: boolean;
  reviewReasons: string[];
  strengths: string[];
  missing: string[];
  improvements: string[];
  rubricVersion?: string | null;
  rubricStatus: string;
  evaluationStatus?: 'evaluated' | 'requires_review' | 'failed';
  evaluatedAt?: string | null;
  previousStatus?: string | null;
  reEvaluationReason?: string | null;
  criterionWeightsTotal?: number;
}

export interface SubmissionSummary {
  id: number;
  status: SubmissionStatus;
  revision: number;
  answer: string;
  attachment: SubmissionAttachment | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewerName: string | null;
  feedback: string | null;
  updatedAt: string;
  /** Criteria-level result of the built-in evaluator, when one was recorded. */
  evaluation?: StrandEvaluation | null;
}

export interface EvaluationHistoryItem {
  id: number;
  version: string;
  rubricVersion: string | null;
  evaluationStatus: string;
  score: number | null;
  maxScore: number | null;
  percent: number | null;
  previousStatus?: string | null;
  reason?: string | null;
  createdAt: string;
}

export interface SubmissionDetail extends SubmissionSummary {
  /** Data URL, returned only to the student who owns the submission. */
  attachment: (SubmissionAttachment & { data: string }) | null;
  events?: { id: number; action: string; actorRole: string; actorName: string; note: string | null; createdAt: string }[];
  /** Earlier evaluation snapshots. Never overwritten by a later attempt. */
  history?: EvaluationHistoryItem[];
}

export interface ProgrammeActivity {
  id: number;
  activityId: number;
  slug: string;
  title: string;
  type: string;
  /** Strand this activity belongs to; null for the dimension-first library. */
  strandSlug: string | null;
  targetCategory: string;
  targetCategoryLabel: string;
  tier: string;
  difficulty: number;
  minutes: number;
  objectives: string[];
  instructions: string;
  completionCriteria: string;
  check: { prompt: string; options: string[]; answer: number; explanation: string }[] | null;
  sequence: number;
  status: ActivityStatus;
  startedAt: string | null;
  completedAt: string | null;
  checkScore: number | null;
  reflection: string | null;
  /** Latest submission record, without its attachment data. */
  submission: SubmissionSummary | null;
}

export interface Programme {
  id: number;
  name: string;
  goal: string;
  strandSlug: string;
  targetCategories: { key: string; label: string; description: string }[];
  status: 'active' | 'completed' | 'archived';
  reassessmentAfterDays: number;
  createdAt: string;
  updatedAt: string;
  assessmentId: number;
  activities: ProgrammeActivity[];
  progress: {
    total: number;
    completed: number;
    submitted: number;
    underReview: number;
    needsRevision: number;
    inProgress: number;
    notStarted: number;
    awaitingReview: number;
    remaining: number;
    percent: number;
    submittedPercent: number;
    hasActivities: boolean;
  };
  /** Real saved evaluation scores. Separate from completion counts. */
  scores?: {
    evaluated: number;
    requiresReview: number;
    failed: number;
    awaitingEvaluation: number;
    averagePercent: number | null;
    strengths: { label: string; count: number }[];
    needsImprovement: { label: string; count: number }[];
    recent: {
      activitySlug: string;
      activityTitle: string;
      percent: number;
      score: number;
      maxScore: number;
      evaluationStatus: string;
      evaluatedAt: string | null;
    }[];
  };
}

export interface DashboardData {
  user: User;
  profile: Profile | null;
  stage?: GradeStage;
  academics?: AcademicSummary;
  academicRecords?: AcademicRecord[];
  certificates?: Certificate[];
  completion?: CompletionState;
  growth?: GrowthStage[];
  assessment: {
    preSubmitted: number;
    postSubmitted: number;
    latestPre: AssessmentSummary | null;
    latestPost: AssessmentSummary | null;
    inProgress: AssessmentSummary | null;
  };
  selectedStrand: string | null;
  program: Programme | null;
  reassessment: { recommendedAt: string; due: boolean; completed: boolean } | null;
  openTickets: number;
}

export interface SupportMessage {
  id: number;
  body: string;
  authorRole: string;
  authorName: string;
  createdAt: string;
}

export interface SupportTicket {
  id: number;
  subject: string;
  category: string;
  status: 'open' | 'in_review' | 'resolved' | 'closed';
  priority: 'low' | 'normal' | 'high';
  createdAt: string;
  updatedAt: string;
  assignedTo: number | null;
  messages: SupportMessage[];
}

export interface CareerField {
  strandSlug: string;
  strandCode: string;
  field: string;
  careers: string[];
}
