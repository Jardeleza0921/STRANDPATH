/**
 * STRANDPATH grade scope and lifecycle rules, shared by the browser build, the
 * optional Node API and the tests.
 *
 * Only Grade 6 to Grade 9 are supported. Grade 9 is the final eligible grade:
 * once a student enrols in Grade 9 their account expires on April 30 of the
 * calendar year after the enrolment year.
 */

export const GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'];
export const MIN_GRADE = 6;
export const MAX_GRADE = 9;
export const GRADE_SCOPE_LABEL = 'Grade 6 to Grade 9';
export const FINAL_GRADE = 'Grade 9';

/** Returns the grade number when the value is a supported grade, else null. */
export function gradeNumber(value) {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^grade\s*(\d{1,2})$/i);
  if (!match) return null;
  const number = Number(match[1]);
  if (!Number.isInteger(number) || number < MIN_GRADE || number > MAX_GRADE) return null;
  return number;
}

export function isValidGrade(value) {
  return gradeNumber(value) !== null;
}

/** Canonical label for a supported grade, or null when unsupported. */
export function normalizeGrade(value) {
  const number = gradeNumber(value);
  return number === null ? null : `Grade ${number}`;
}

/** The next supported grade, or null at Grade 9. */
export function nextGrade(value) {
  const number = gradeNumber(value);
  if (number === null || number >= MAX_GRADE) return null;
  return `Grade ${number + 1}`;
}

/**
 * Grade changes only move forward one step at a time (or stay the same), so a
 * student cannot reset their lifecycle by re-entering an earlier grade.
 */
export function canChangeGrade(from, to) {
  const current = gradeNumber(from);
  const target = gradeNumber(to);
  if (target === null) return false;
  if (current === null) return true;
  return target === current || target === current + 1;
}

/**
 * Expiration for a Grade 9 enrolment year: April 30 of the following calendar
 * year, at the end of that day in UTC. Example: 2026 -> 2027-04-30.
 */
export function grade9Expiration(enrollmentYear) {
  const year = Number(enrollmentYear);
  if (!Number.isInteger(year)) return null;
  return `${year + 1}-04-30T23:59:59.999Z`;
}

/** Expiration date for the account, or null while the student is below Grade 9. */
export function accountExpiration(gradeLevel, enrollmentYear) {
  if (gradeNumber(gradeLevel) !== MAX_GRADE) return null;
  return grade9Expiration(enrollmentYear);
}

export function isExpired(expiresAt, at = new Date()) {
  if (!expiresAt) return false;
  const time = new Date(expiresAt).getTime();
  if (Number.isNaN(time)) return false;
  return time < at.getTime();
}

/** Calendar year used for a Grade 9 enrolment recorded now. */
export function enrollmentYear(at = new Date()) {
  return at.getUTCFullYear();
}

/** Human-readable expiration, e.g. "30 April 2027". */
export function formatExpiration(expiresAt) {
  if (!expiresAt) return null;
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
