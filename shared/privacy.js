/**
 * Privacy helpers shared by both backends and the administrator UI.
 *
 * Administrators receive aggregates only. Any cohort smaller than the minimum
 * group size is suppressed rather than displayed, because a small group can make
 * one student identifiable. Written feedback is redacted before an administrator
 * can read it.
 */

export const MIN_COHORT_SIZE = 10;

/** Return the value only when the cohort is large enough to be non-identifying. */
export function suppressCohort(value, cohortSize, minimum = MIN_COHORT_SIZE) {
  if (cohortSize === null || cohortSize === undefined) return null;
  return Number(cohortSize) >= minimum ? value : null;
}

export function suppressionNote(minimum = MIN_COHORT_SIZE) {
  return `Groups smaller than ${minimum} are hidden so that no individual student can be identified.`;
}

/**
 * Remove details that could identify a student from anonymous written feedback.
 * This is defence in depth: feedback is stored without any account reference,
 * and this pass removes emails, phone numbers, handles, URLs and long digit runs.
 */
export function redactFeedback(text) {
  const source = String(text ?? '');
  const redacted = source
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email removed]')
    .replace(/(?:\+?63|0)\d{9,10}\b/g, '[number removed]')
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[number removed]')
    .replace(/@[A-Za-z0-9_.]{2,}/g, '[handle removed]')
    .replace(/https?:\/\/\S+/gi, '[link removed]')
    .replace(/\bwww\.\S+/gi, '[link removed]')
    .replace(/\b\d{6,}\b/g, '[number removed]');
  return redacted.slice(0, 2000);
}

/** A label an administrator may see in place of an identity. */
export function anonymousLabel(index) {
  return `Anonymous review ${Number(index) + 1}`;
}

/** Mask a name for public certificate verification. */
export function maskName(name) {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'STRANDPATH learner';
  return parts
    .map((part, index) => {
      if (index === 0) return part[0].toUpperCase() + '•'.repeat(Math.max(2, part.length - 1));
      return part[0].toUpperCase() + '.';
    })
    .join(' ');
}

/** Bucket a count so a precise, potentially identifying number is not exposed. */
export function bucketCount(value, size = 5) {
  if (!Number.isFinite(Number(value))) return 0;
  return Math.floor(Number(value) / size) * size;
}
