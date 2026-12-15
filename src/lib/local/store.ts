import type { LocalDatabase, LocalEvaluationHistoryRecord, LocalProfileRecord, LocalSettingsRecord } from './types';

const STORAGE_KEY = 'strandpath.static.v1';

function emptyProfile(): LocalProfileRecord {
  return {
    gradeLevel: null,
    gradeConfirmedAt: null,
    gradeEnrolledYear: null,
    grade9EnrolledYear: null,
    accountExpiresAt: null,
    school: null,
    city: null,
    interests: null,
    strengths: null,
    goals: null,
    learningPreference: null,
    careerInterest: null,
    selectedStrand: null,
    consentAt: null,
    updatedAt: null
  };
}

function defaultSettings(): LocalSettingsRecord {
  return {
    retentionMonths: 24,
    supportEmail: 'support@strandpath.local',
    notice:
      'This static build keeps every record in this browser only. Nothing is sent to a school database, and clearing browser data deletes it.',
    requirements: { questionnaires: 1, activities: 3, academicRecords: 0 }
  };
}

function emptyDatabase(): LocalDatabase {
  return {
    version: 4,
    nextId: 1,
    users: [],
    profiles: {},
    assessments: [],
    programs: [],
    submissions: [],
    submissionEvents: [],
    evaluationHistory: [],
    academicRecords: [],
    feedback: [],
    certificates: [],
    tickets: [],
    notifications: [],
    announcements: [],
    settings: defaultSettings(),
    session: null
  };
}

/** Read the local database. Corrupt or partial data is replaced, never guessed at. */
export function readDb(): LocalDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyDatabase();
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    const version = (parsed as { version?: number }).version;
    // Earlier databases are migrated in place: every existing record is kept
    // and the newer tables (submissions, academic records, certificates,
    // anonymous feedback) simply start empty.
    if (!parsed || ![1, 2, 3, 4].includes(Number(version))) return emptyDatabase();
    const submissions = (Array.isArray(parsed.submissions) ? parsed.submissions : []).map((submission) => {
      if (submission.status !== 'submitted' && submission.status !== 'under_review') return submission;
      return {
        ...submission,
        status: 'needs_revision' as const,
        feedback: 'Administrator review is no longer used. Submit this work again so the automatic completion check can approve it.',
        reviewerName: null,
        reviewedAt: null
      };
    });
    return {
      ...emptyDatabase(),
      ...parsed,
      version: 4,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      profiles: parsed.profiles && typeof parsed.profiles === 'object' ? parsed.profiles : {},
      assessments: Array.isArray(parsed.assessments) ? parsed.assessments : [],
      programs: Array.isArray(parsed.programs) ? parsed.programs : [],
      submissions,
      submissionEvents: Array.isArray(parsed.submissionEvents) ? parsed.submissionEvents : [],
      evaluationHistory: Array.isArray((parsed as { evaluationHistory?: unknown }).evaluationHistory)
        ? (parsed as { evaluationHistory: LocalEvaluationHistoryRecord[] }).evaluationHistory
        : [],
      academicRecords: Array.isArray(parsed.academicRecords) ? parsed.academicRecords : [],
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
      certificates: Array.isArray(parsed.certificates) ? parsed.certificates : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      announcements: Array.isArray(parsed.announcements) ? parsed.announcements : [],
      settings: parsed.settings ?? defaultSettings(),
      session: parsed.session ?? null
    };
  } catch {
    return emptyDatabase();
  }
}

export function writeDb(db: LocalDatabase): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Quota or private-mode failures must not crash the application; callers
    // read the stored copy back, so a failed write simply does not persist.
  }
}

/** Read, mutate and persist in one step. */
export function updateDb<T>(mutate: (db: LocalDatabase) => T): T {
  const db = readDb();
  const result = mutate(db);
  writeDb(db);
  return result;
}

export function nextId(db: LocalDatabase): number {
  const id = db.nextId;
  db.nextId = id + 1;
  return id;
}

export function newProfile(consentAt: string | null): LocalProfileRecord {
  return { ...emptyProfile(), consentAt };
}

export function ensureProfile(db: LocalDatabase, userId: number): LocalProfileRecord {
  const key = String(userId);
  if (!db.profiles[key]) db.profiles[key] = newProfile(null);
  return db.profiles[key];
}

export function clearLocalDatabase(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing else to do if the browser refuses.
  }
}
