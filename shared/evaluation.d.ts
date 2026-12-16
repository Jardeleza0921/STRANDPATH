export const MIN_ANSWER_LENGTH: number;
export const PASS_SCORE: number;
export const CONFIDENCE_FLOOR: number;
export const RELEVANCE_FLOOR: number;
export const EVALUATION_VERSION: string;
export const CLASSIFICATIONS: Record<string, string>;
export function findCalculationErrors(answer: string): string[];

export type EvaluationClassification =
  | 'correct'
  | 'partially_correct'
  | 'incorrect'
  | 'irrelevant'
  | 'incomplete'
  | 'needs_review';

export interface EvaluatedCriterion {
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
}

export interface StrandEvaluationResult {
  version: string;
  method: string;
  activitySlug: string;
  activityTitle: string;
  strand: string | null;
  strandName: string | null;
  criteria: EvaluatedCriterion[];
  score: number;
  maxScore: number;
  percent: number;
  relevance: number;
  confidence: number;
  classification: EvaluationClassification;
  calculationErrors: string[];
  mandatoryMissing: string[];
  reviewRequired: boolean;
  reviewReasons: string[];
  strengths: string[];
  missing: string[];
  improvements: string[];
  rubricVersion: string | null;
  rubricStatus: string;
  evaluationStatus: 'evaluated' | 'requires_review' | 'failed';
  evaluatedAt?: string | null;
  previousStatus?: string | null;
  reEvaluationReason?: string | null;
  criterionWeightsTotal?: number;
}

export interface EvaluationSummary {
  evaluated: number;
  requiresReview: number;
  failed: number;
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
}

export function summarizeEvaluations(
  evaluations: (Partial<StrandEvaluationResult> | null | undefined)[]
): EvaluationSummary;

export interface EvaluationActivity {
  slug: string;
  title: string;
  type?: string;
  targetCategory?: string;
  strand?: string;
  objectives?: string[];
  instructions?: string;
  completionCriteria?: string;
}

export function activityKeyTerms(activity: EvaluationActivity | null): { term: string; weight: number }[];

export function evaluateSubmission(input: {
  answer?: string;
  attachment?: unknown;
  check?: { prompt: string; options: string[]; answer: number; explanation: string }[] | null;
  responses?: unknown[];
  activity?: EvaluationActivity | null;
  strand?: string | null;
}): {
  status: 'approved' | 'needs_revision';
  checkScore: number | null;
  feedback: string;
  notes: string[];
  evaluation: StrandEvaluationResult | null;
};

export function approvedCount(submissions: { status: string }[]): number;
