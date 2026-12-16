import type { ActivityStatus, SubmissionStatus } from '../types/api';

type Tone = 'neutral' | 'brand' | 'success' | 'warn' | 'accent';

/** One label/tone table so every screen reports a status the same way. */
export const activityStatusMeta: Record<ActivityStatus, { label: string; tone: Tone; description: string }> = {
  not_started: {
    label: 'Not started',
    tone: 'neutral',
    description: 'Open the activity to read its instructions and begin.'
  },
  in_progress: {
    label: 'In progress',
    tone: 'brand',
    description: 'Your draft is saved. Submit when the work is ready for the rubric check.'
  },
  submitted: {
    label: 'Submitted',
    tone: 'accent',
    description: 'This older submission was waiting for administrator review. Submit it again for the built-in rubric check.'
  },
  under_review: {
    label: 'Under review',
    tone: 'accent',
    description: 'This older submission was awaiting review. Submit it again for the built-in rubric check.'
  },
  needs_revision: {
    label: 'Not passed — revision required',
    tone: 'warn',
    description: 'Read the evaluation feedback, revise your work and resubmit.'
  },
  completed: {
    label: 'Passed',
    tone: 'success',
    description: 'This work passed the activity rubric and counts toward your programme.'
  }
};

export const submissionStatusLabel: Record<SubmissionStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under review',
  needs_revision: 'Not passed — revision required',
  approved: 'Passed'
};

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
