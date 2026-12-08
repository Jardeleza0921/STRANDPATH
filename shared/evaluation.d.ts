export const MIN_ANSWER_LENGTH: number;
export const PASS_SCORE: number;
export function evaluateSubmission(input: {
  answer?: string;
  attachment?: unknown;
  check?: { prompt: string; options: string[]; answer: number; explanation: string }[] | null;
  responses?: unknown[];
}): { status: 'approved' | 'needs_revision'; checkScore: number | null; feedback: string; notes: string[] };
export function approvedCount(submissions: { status: string }[]): number;
