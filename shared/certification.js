/**
 * STRANDPATH completion requirements and certificate helpers.
 *
 * Completion is calculated from configured requirements and the student's own
 * approved records. A student can never mark a requirement complete by hand.
 * Administrators only ever see aggregate certificate counts.
 */

export const DEFAULT_REQUIREMENTS = {
  questionnaires: 1,
  activities: 3,
  academicRecords: 0
};

export const CERTIFICATE_TITLE = 'STRANDPATH Certificate of Completion';

export function normalizeRequirements(input) {
  const value = input && typeof input === 'object' ? input : {};
  const clamp = (number, max) => {
    const parsed = Number(number);
    if (!Number.isFinite(parsed)) return 0;
    return Math.max(0, Math.min(max, Math.floor(parsed)));
  };
  return {
    questionnaires: clamp(value.questionnaires ?? DEFAULT_REQUIREMENTS.questionnaires, 20),
    activities: clamp(value.activities ?? DEFAULT_REQUIREMENTS.activities, 100),
    academicRecords: clamp(value.academicRecords ?? DEFAULT_REQUIREMENTS.academicRecords, 40)
  };
}

export function evaluateCompletion({ submittedQuestionnaires = 0, approvedActivities = 0, academicRecords = 0 }, requirements = DEFAULT_REQUIREMENTS) {
  const required = normalizeRequirements(requirements);
  const checklist = [
    {
      key: 'questionnaires',
      label: 'Questionnaires completed',
      complete: submittedQuestionnaires >= required.questionnaires,
      current: submittedQuestionnaires,
      required: required.questionnaires
    },
    {
      key: 'activities',
      label: 'Improvement activities approved',
      complete: approvedActivities >= required.activities,
      current: approvedActivities,
      required: required.activities
    },
    {
      key: 'academicRecords',
      label: 'Academic records added',
      complete: academicRecords >= required.academicRecords,
      current: academicRecords,
      required: required.academicRecords
    }
  ];
  const total = checklist.reduce((sum, item) => sum + item.required, 0);
  const done = checklist.reduce((sum, item) => sum + Math.min(item.current, item.required), 0);
  return {
    met: checklist.every((item) => item.complete),
    percent: total ? Math.round((done / total) * 100) : 0,
    checklist,
    requirements: required
  };
}

/** Stable, human-readable code with a check digit. Not a secret. */
export function createCertificateCode(seed) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let hash = 0;
  const source = String(seed);
  for (let index = 0; index < source.length; index += 1) {
    hash = (hash * 31 + source.charCodeAt(index)) >>> 0;
  }
  let body = '';
  let value = hash || 1;
  for (let index = 0; index < 8; index += 1) {
    body += alphabet[value % alphabet.length];
    value = Math.floor(value / alphabet.length) + index * 7 + 13;
  }
  const check = alphabet[(hash + 7) % alphabet.length];
  return `SP-${body.slice(0, 4)}-${body.slice(4)}${check}`;
}

export function certificateStatus(certificate) {
  if (!certificate) return 'not_found';
  if (certificate.revokedAt) return 'revoked';
  return 'valid';
}

export const CERTIFICATE_DISCLAIMER =
  'This is a STRANDPATH system-issued record of participation and completion. It is not an official DepEd diploma and does not replace school graduation credentials.';
