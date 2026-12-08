/**
 * Student-owned academic records and growth analysis.
 *
 * These helpers never decide whether a student is "good" or "bad" at a
 * subject; they summarise the student's own reported grades and describe what
 * the numbers show. Every record carries its verification state so a
 * self-reported grade is never presented as school-verified.
 */

export const SUBJECTS = [
  'Filipino',
  'English',
  'Mathematics',
  'Science',
  'Araling Panlipunan',
  'Edukasyon sa Pagpapakatao',
  'Technology and Livelihood Education',
  'MAPEH'
];

export const GRADING_PERIODS = ['First grading', 'Second grading', 'Third grading', 'Fourth grading'];

export const GRADE_LEVELS = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'];

export const VERIFICATION_STATES = {
  self_reported: 'Entered by you',
  school_verified: 'School-verified'
};

export const GRADE_SOURCES = ['Report card', 'Form 138', 'School portal', 'Teacher feedback', 'My own record'];

const isPercent = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;

const average = (values) =>
  values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null;

export function termAverage(record) {
  const terms = [record.firstGrading, record.secondGrading, record.thirdGrading, record.fourthGrading].filter(isPercent);
  if (!terms.length) return null;
  return Math.round((terms.reduce((sum, value) => sum + value, 0) / terms.length) * 10) / 10;
}

export function recordAverage(record) {
  if (isPercent(record.finalGrade)) return record.finalGrade;
  return termAverage(record);
}

export function validateAcademicRecord(input) {
  const errors = [];
  const schoolYear = String(input?.schoolYear ?? '').trim();
  if (!/^20\d{2}\s*[-–]\s*20\d{2}$/.test(schoolYear.replace(/\s+/g, ' '))) {
    errors.push('School year must look like 2024-2025.');
  }
  if (!GRADE_LEVELS.includes(input?.gradeLevel)) errors.push('Choose Grade 6, 7, 8 or 9.');
  if (!SUBJECTS.includes(input?.subject)) errors.push('Choose a subject from the list.');
  const periods = ['firstGrading', 'secondGrading', 'thirdGrading', 'fourthGrading'];
  for (const key of periods) {
    const value = input?.[key];
    if (value !== null && value !== undefined && value !== '' && !isPercent(Number(value))) {
      errors.push('Grades must be between 0 and 100.');
    }
  }
  const finalGrade = input?.finalGrade;
  if (finalGrade !== null && finalGrade !== undefined && finalGrade !== '' && !isPercent(Number(finalGrade))) {
    errors.push('Final grade must be between 0 and 100.');
  }
  const hasAny = periods.some((key) => input?.[key] !== null && input?.[key] !== undefined && input?.[key] !== '') ||
    (finalGrade !== null && finalGrade !== undefined && finalGrade !== '');
  if (!hasAny) errors.push('Enter at least one grading period or a final grade.');
  return errors;
}

export function normalizeAcademicRecord(input) {
  const number = (value) => {
    if (value === null || value === undefined || value === '') return null;
    const parsed = Number(value);
    return isPercent(parsed) ? Math.round(parsed * 10) / 10 : null;
  };
  return {
    schoolYear: String(input.schoolYear ?? '').trim().replace(/\s*[-–]\s*/, '-'),
    gradeLevel: input.gradeLevel,
    subject: input.subject,
    firstGrading: number(input.firstGrading),
    secondGrading: number(input.secondGrading),
    thirdGrading: number(input.thirdGrading),
    fourthGrading: number(input.fourthGrading),
    finalGrade: number(input.finalGrade),
    source: GRADE_SOURCES.includes(input.source) ? input.source : 'My own record',
    verificationStatus: 'self_reported',
    reference: input.reference ? String(input.reference).slice(0, 160) : null
  };
}

/** Aggregate a student's own records into chart-ready summaries. */
export function summarizeAcademics(records) {
  const list = Array.isArray(records) ? records.filter((record) => recordAverage(record) !== null) : [];
  const bySubject = new Map();
  const byYear = new Map();
  const byGradeLevel = new Map();
  const byPeriod = [0, 1, 2, 3].map(() => ({ sum: 0, n: 0 }));

  for (const record of list) {
    const value = recordAverage(record);
    const subject = bySubject.get(record.subject) ?? { subject: record.subject, values: [], years: new Set() };
    subject.values.push(value);
    subject.years.add(record.schoolYear);
    bySubject.set(record.subject, subject);

    const year = byYear.get(record.schoolYear) ?? { schoolYear: record.schoolYear, values: [] };
    year.values.push(value);
    byYear.set(record.schoolYear, year);

    const level = byGradeLevel.get(record.gradeLevel) ?? { gradeLevel: record.gradeLevel, values: [] };
    level.values.push(value);
    byGradeLevel.set(record.gradeLevel, level);

    [record.firstGrading, record.secondGrading, record.thirdGrading, record.fourthGrading].forEach((term, index) => {
      if (isPercent(term)) {
        byPeriod[index].sum += term;
        byPeriod[index].n += 1;
      }
    });
  }

  const subjects = [...bySubject.values()]
    .map((entry) => ({
      subject: entry.subject,
      average: average(entry.values),
      records: entry.values.length,
      years: entry.years.size
    }))
    .sort((a, b) => b.average - a.average);

  const years = [...byYear.values()]
    .map((entry) => ({ schoolYear: entry.schoolYear, average: average(entry.values), records: entry.values.length }))
    .sort((a, b) => a.schoolYear.localeCompare(b.schoolYear));

  const levels = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'].map((gradeLevel) => {
    const entry = byGradeLevel.get(gradeLevel);
    return { gradeLevel, average: entry ? average(entry.values) : null, records: entry?.values.length ?? 0 };
  });

  const periods = byPeriod.map((entry, index) => ({
    period: GRADING_PERIODS[index],
    average: entry.n ? Math.round((entry.sum / entry.n) * 10) / 10 : null
  }));

  const strongest = subjects[0] ?? null;
  const needsSupport = subjects.length > 1 ? subjects[subjects.length - 1] : null;
  const overall = average(list.map(recordAverage));
  const trend = years.length > 1 ? Math.round((years[years.length - 1].average - years[0].average) * 10) / 10 : null;

  return {
    hasData: list.length > 0,
    recordCount: list.length,
    overall,
    trend,
    subjects,
    years,
    levels,
    periods,
    strongest,
    needsSupport,
    verification: {
      selfReported: list.filter((record) => record.verificationStatus !== 'school_verified').length,
      schoolVerified: list.filter((record) => record.verificationStatus === 'school_verified').length
    },
    note: list.length
      ? 'Averages are calculated only from the grades you recorded. A grade trend is a description of your records, not a prediction of your future.'
      : 'Add a subject grade to see your academic trends. Charts appear once there is at least one record.'
  };
}

/** Personal growth timeline across Grades 6-9, built from the student's own records. */
export function growthTimeline({ records = [], stageFor, completedActivities = [], assessments = [] }) {
  return GRADE_LEVELS.map((gradeLevel) => {
    const stage = stageFor(gradeLevel);
    const levelRecords = records.filter((record) => record.gradeLevel === gradeLevel);
    const levelAverage = average(levelRecords.map(recordAverage).filter((value) => value !== null));
    return {
      gradeLevel,
      stage: stage.stage,
      purpose: stage.purpose,
      academicAverage: levelAverage,
      subjects: [...new Set(levelRecords.map((record) => record.subject))],
      activities: completedActivities.filter((activity) => activity.gradeLevel === gradeLevel).length,
      assessments: assessments.filter((assessment) => assessment.gradeLevel === gradeLevel).length,
      status: levelRecords.length || completedActivities.some((activity) => activity.gradeLevel === gradeLevel)
        ? 'recorded'
        : 'upcoming'
    };
  });
}
