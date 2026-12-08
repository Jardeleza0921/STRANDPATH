export interface GradeStage {
  grade: number;
  stage: string;
  purpose: string;
  summary: string;
  tone: string;
  readingLevel: string;
  questionnaireSize: number;
  activityTier: string;
  questionCodes: string[];
  intro: string;
}

export const GRADE_LEVELS: string[];
export const GRADE_STAGES: Record<string, GradeStage>;
export function normalizeGradeLevel(value: unknown): string | null;
export function gradeStage(value: unknown): GradeStage;
export function questionnaireForGrade(questionnaire: any, grade: unknown): any;
