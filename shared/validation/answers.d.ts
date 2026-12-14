export const ANSWER_STATES: Record<string, string>;
export const MIN_OPEN_ANSWER: number;
export const MAX_OPEN_ANSWER: number;
export const VALIDATION_DISCLAIMER: string;

export interface AnswerValidation {
  state: 'valid' | 'incomplete' | 'invalid_format' | 'unclear' | 'irrelevant' | 'inconsistent' | 'needs_clarification' | 'needs_human_review';
  valid: boolean;
  reasons: string[];
  confidence: number;
  signals: Record<string, number | boolean>;
}

export function validateAnswer(input: {
  question?: string;
  answer?: string;
  criteria?: string[];
  minLength?: number;
  maxLength?: number;
  allowEmpty?: boolean;
  objective?: boolean;
  attachment?: unknown;
}): AnswerValidation;

export function validateObjectiveAnswer(input: {
  selected?: string[];
  options?: { code: string }[];
  maxChoices?: number | null;
}): { state: string; valid: boolean; correct: null; reasons: string[] };

export function findInconsistencies(
  answers: Record<string, string[]>,
  questions: { code: string; options?: { code: string; label: string }[] }[]
): { code: string; message: string; severity: string }[];
