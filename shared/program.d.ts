/** Types for shared/program.js. Keep in step with the implementation. */

export type ActivityStatus =
  | 'not_started'
  | 'in_progress'
  | 'submitted'
  | 'under_review'
  | 'needs_revision'
  | 'completed';

export type SubmissionStatus = 'draft' | 'submitted' | 'under_review' | 'needs_revision' | 'approved';

export interface ProgrammeProgress {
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
}

export const ACTIVITY_STATUSES: ActivityStatus[];
export const SUBMISSION_STATUSES: SubmissionStatus[];
export const STATUS_LABELS: Record<ActivityStatus, string>;
export function deriveActivityStatus(
  activityState: string,
  submission: { status: string } | null | undefined
): ActivityStatus;
export function calculateProgress(statuses: string[]): ProgrammeProgress;
export const ATTACHMENT_LIMITS: { maxBytes: number; types: string[]; extensions: string[] };
export function isAllowedAttachmentType(mime: string): boolean;
