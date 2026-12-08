export const MIN_COHORT_SIZE: number;
export function suppressCohort(value: unknown, cohortSize: number | null | undefined, minimum?: number): any;
export function suppressionNote(minimum?: number): string;
export function redactFeedback(text: string): string;
export function anonymousLabel(index: number): string;
export function maskName(name: string): string;
export function bucketCount(value: number, size?: number): number;
