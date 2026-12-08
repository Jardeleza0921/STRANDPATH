export interface AcademicInput {
  schoolYear: string;
  gradeLevel: string;
  subject: string;
  firstGrading?: number | string | null;
  secondGrading?: number | string | null;
  thirdGrading?: number | string | null;
  fourthGrading?: number | string | null;
  finalGrade?: number | string | null;
  source?: string;
  reference?: string | null;
}

export interface AcademicRecordLike {
  schoolYear: string;
  gradeLevel: string;
  subject: string;
  firstGrading: number | null;
  secondGrading: number | null;
  thirdGrading: number | null;
  fourthGrading: number | null;
  finalGrade: number | null;
  verificationStatus?: string;
}

export const SUBJECTS: string[];
export const GRADING_PERIODS: string[];
export const GRADE_LEVELS: string[];
export const VERIFICATION_STATES: Record<string, string>;
export const GRADE_SOURCES: string[];
export function termAverage(record: AcademicRecordLike): number | null;
export function recordAverage(record: AcademicRecordLike): number | null;
export function validateAcademicRecord(input: any): string[];
export function normalizeAcademicRecord(input: any): AcademicRecordLike & {
  source: string;
  verificationStatus: string;
  reference: string | null;
};
export function summarizeAcademics(records: AcademicRecordLike[]): {
  hasData: boolean;
  recordCount: number;
  overall: number | null;
  trend: number | null;
  subjects: { subject: string; average: number; records: number; years: number }[];
  years: { schoolYear: string; average: number; records: number }[];
  levels: { gradeLevel: string; average: number | null; records: number }[];
  periods: { period: string; average: number | null }[];
  strongest: { subject: string; average: number; records: number } | null;
  needsSupport: { subject: string; average: number; records: number } | null;
  verification: { selfReported: number; schoolVerified: number };
  note: string;
};
export function growthTimeline(input: {
  records: AcademicRecordLike[];
  stageFor: (grade: string) => { stage: string; purpose: string };
  completedActivities?: { gradeLevel: string | null }[];
  assessments?: { gradeLevel: string | null }[];
}): {
  gradeLevel: string;
  stage: string;
  purpose: string;
  academicAverage: number | null;
  subjects: string[];
  activities: number;
  assessments: number;
  status: 'recorded' | 'upcoming';
}[];
