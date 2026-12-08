export interface CompletionRequirements {
  questionnaires: number;
  activities: number;
  academicRecords: number;
}

export interface CompletionState {
  met: boolean;
  percent: number;
  checklist: { key: string; label: string; complete: boolean; current: number; required: number }[];
  requirements: CompletionRequirements;
}

export const DEFAULT_REQUIREMENTS: CompletionRequirements;
export const CERTIFICATE_TITLE: string;
export const CERTIFICATE_DISCLAIMER: string;
export function normalizeRequirements(input: unknown): CompletionRequirements;
export function evaluateCompletion(
  counts: { submittedQuestionnaires?: number; approvedActivities?: number; academicRecords?: number },
  requirements?: CompletionRequirements
): CompletionState;
export function createCertificateCode(seed: string): string;
export function certificateStatus(certificate: { revokedAt?: string | null } | null): 'valid' | 'revoked' | 'not_found';
