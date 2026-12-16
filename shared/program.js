/**
 * Shared programme rules used by the static/local backend, the optional Node
 * API and the browser UI.
 *
 * Progress has exactly one definition: an activity counts as complete only
 * when an authorised reviewer approved the submitted work. A draft, a
 * submission awaiting review, or work returned for revision is *not* complete.
 */

export const ACTIVITY_STATUSES = [
  'not_started',
  'in_progress',
  'submitted',
  'under_review',
  'needs_revision',
  'completed'
];

export const SUBMISSION_STATUSES = ['draft', 'submitted', 'under_review', 'needs_revision', 'approved'];

export const STATUS_LABELS = {
  not_started: 'Not started',
  in_progress: 'In progress',
  submitted: 'Submitted',
  under_review: 'Under review',
  needs_revision: 'Not passed — revision required',
  completed: 'Passed'
};

/**
 * Derive the student-visible activity status. The submission is the source of
 * truth when one exists; the stored programme-activity status is only a
 * legacy fallback for records created before submissions existed.
 */
export function deriveActivityStatus(activityState, submission) {
  if (submission) {
    switch (submission.status) {
      case 'draft':
        return 'in_progress';
      case 'submitted':
        return 'submitted';
      case 'under_review':
        return 'under_review';
      case 'needs_revision':
        return 'needs_revision';
      case 'approved':
        return 'completed';
      default:
        break;
    }
  }
  if (activityState === 'completed') return 'completed';
  if (activityState === 'in_progress') return 'in_progress';
  return 'not_started';
}

/**
 * Count statuses and compute the single programme percentage the whole app
 * uses. An empty programme reports `hasActivities: false` and 0% — never 100%.
 */
export function calculateProgress(statuses) {
  const list = Array.isArray(statuses) ? statuses : [];
  const count = (status) => list.filter((value) => value === status).length;
  const total = list.length;
  const completed = count('completed');
  const submitted = count('submitted');
  const underReview = count('under_review');
  const needsRevision = count('needs_revision');
  const inProgress = count('in_progress');
  const notStarted = count('not_started');
  const awaitingReview = submitted + underReview;
  return {
    total,
    completed,
    submitted,
    underReview,
    needsRevision,
    inProgress,
    notStarted,
    awaitingReview,
    remaining: total - completed,
    percent: total ? Math.round((completed / total) * 100) : 0,
    submittedPercent: total ? Math.round((awaitingReview / total) * 100) : 0,
    hasActivities: total > 0
  };
}

/** Attachment limits shared by client validation and both backends. */
export const ATTACHMENT_LIMITS = {
  maxBytes: 2 * 1024 * 1024,
  types: ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain'],
  extensions: ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.txt']
};

export function isAllowedAttachmentType(mime) {
  return ATTACHMENT_LIMITS.types.includes(mime);
}
