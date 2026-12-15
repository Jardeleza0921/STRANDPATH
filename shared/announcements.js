/**
 * Updates and announcements shared by the Node API and the static browser build.
 *
 * One module decides validation, visible audiences and date handling so both
 * backends enforce the same rules. Audience visibility is always checked here,
 * on the server or local store, never only in the page.
 */

export const ANNOUNCEMENT_CATEGORIES = [
  { id: 'system', label: 'System Updates' },
  { id: 'curriculum', label: 'Curriculum Updates' },
  { id: 'features', label: 'New Features' },
  { id: 'maintenance', label: 'Maintenance Notices' },
  { id: 'reminders', label: 'Important Reminders' },
  { id: 'general', label: 'General Announcements' }
];

export const ANNOUNCEMENT_AUDIENCES = [
  { id: 'all', label: 'All users' },
  { id: 'students', label: 'Students only' },
  { id: 'admins', label: 'Administrators only' },
  { id: 'grades', label: 'Selected grade levels' }
];

export const ANNOUNCEMENT_STATUSES = ['draft', 'published', 'archived'];
export const ANNOUNCEMENT_GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'];
export const MAX_ANNOUNCEMENT_LINKS = 6;

const categoryIds = new Set(ANNOUNCEMENT_CATEGORIES.map((item) => item.id));
const audienceIds = new Set(ANNOUNCEMENT_AUDIENCES.map((item) => item.id));

export function categoryLabel(id) {
  return ANNOUNCEMENT_CATEGORIES.find((item) => item.id === id)?.label ?? 'General Announcements';
}

export function audienceLabel(id) {
  return ANNOUNCEMENT_AUDIENCES.find((item) => item.id === id)?.label ?? 'All users';
}

/** Only safe web links are kept: http(s) or a path inside this site. */
export function safeUrl(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed.slice(0, 600);
  try {
    const url = new URL(trimmed);
    if (url.protocol === 'http:' || url.protocol === 'https:') return trimmed.slice(0, 600);
  } catch {
    return null;
  }
  return null;
}

/**
 * Validate and normalise an announcement payload from an administrator.
 * Returns { errors, value }. Nothing is saved when errors is not empty.
 */
export function validateAnnouncement(input = {}) {
  const errors = [];
  const text = (value, field, { min = 0, max = 2000, required = false } = {}) => {
    if (value === undefined || value === null) {
      if (required) errors.push(`${field} is required.`);
      return '';
    }
    if (typeof value !== 'string') {
      errors.push(`${field} must be text.`);
      return '';
    }
    const trimmed = value.trim();
    if (required && trimmed.length < Math.max(1, min)) {
      errors.push(`${field} must be at least ${min} characters.`);
    } else if (trimmed.length > 0 && trimmed.length < min) {
      errors.push(`${field} must be at least ${min} characters.`);
    }
    if (trimmed.length > max) errors.push(`${field} must be at most ${max} characters.`);
    return trimmed.slice(0, max);
  };

  const title = text(input.title, 'Title', { min: 3, max: 140, required: true });
  const summary = text(input.summary, 'Summary', { min: 3, max: 280, required: true });
  const body = text(input.body, 'Message', { min: 10, max: 8000, required: true });

  let category = typeof input.category === 'string' ? input.category : 'general';
  if (!categoryIds.has(category)) {
    errors.push('Choose a valid category.');
    category = 'general';
  }

  let audience = typeof input.audience === 'string' ? input.audience : 'all';
  if (!audienceIds.has(audience)) {
    errors.push('Choose a valid audience.');
    audience = 'all';
  }

  const rawGrades = Array.isArray(input.gradeLevels) ? input.gradeLevels : [];
  const gradeLevels = ANNOUNCEMENT_GRADES.filter((grade) => rawGrades.includes(grade));
  if (audience === 'grades' && gradeLevels.length === 0) {
    errors.push('Choose at least one grade level for this audience.');
  }

  let status = typeof input.status === 'string' ? input.status : 'draft';
  if (!ANNOUNCEMENT_STATUSES.includes(status)) {
    errors.push('Choose a valid status.');
    status = 'draft';
  }

  const imageUrl = input.imageUrl === undefined || input.imageUrl === null || input.imageUrl === ''
    ? null
    : safeUrl(input.imageUrl);
  if (input.imageUrl && !imageUrl) errors.push('The image link must start with http://, https:// or /.');

  const attachmentUrl = input.attachmentUrl === undefined || input.attachmentUrl === null || input.attachmentUrl === ''
    ? null
    : safeUrl(input.attachmentUrl);
  if (input.attachmentUrl && !attachmentUrl) errors.push('The attachment link must start with http://, https:// or /.');

  const links = [];
  if (Array.isArray(input.links)) {
    if (input.links.length > MAX_ANNOUNCEMENT_LINKS) errors.push(`Add at most ${MAX_ANNOUNCEMENT_LINKS} reference links.`);
    for (const row of input.links.slice(0, MAX_ANNOUNCEMENT_LINKS)) {
      if (!row || typeof row !== 'object') continue;
      const url = safeUrl(row.url);
      const label = typeof row.label === 'string' ? row.label.trim().slice(0, 120) : '';
      if (!url) {
        if (row.url) errors.push('Each reference link must start with http://, https:// or /.');
        continue;
      }
      links.push({ label: label || url, url });
    }
  }

  let publishAt = null;
  if (input.publishAt) {
    const date = new Date(input.publishAt);
    if (Number.isNaN(date.getTime())) errors.push('The publication date is not valid.');
    else publishAt = date.toISOString();
  }

  return {
    errors,
    value: {
      title,
      category,
      summary,
      body,
      status,
      audience,
      gradeLevels: audience === 'grades' ? gradeLevels : [],
      pinned: Boolean(input.pinned),
      imageUrl,
      attachmentUrl,
      links,
      publishAt
    }
  };
}

/** When an announcement becomes visible. */
export function effectiveDate(announcement) {
  return announcement.publishAt ?? announcement.publishedAt ?? announcement.createdAt ?? null;
}

/** True when the announcement is published and its publication time has arrived. */
export function isLive(announcement, nowIso = new Date().toISOString()) {
  if (!announcement || announcement.status !== 'published') return false;
  if (announcement.publishAt && announcement.publishAt > nowIso) return false;
  return true;
}

/**
 * Decide whether one reader may see one announcement. The role and grade
 * level come from the authenticated account, never from the request body.
 */
export function canViewAnnouncement(announcement, reader, nowIso = new Date().toISOString()) {
  if (!isLive(announcement, nowIso)) return false;
  if (!reader) return false;
  if (announcement.audience === 'all') return true;
  if (announcement.audience === 'students') return reader.role === 'student';
  if (announcement.audience === 'admins') return reader.role === 'admin';
  if (announcement.audience === 'grades') {
    return (
      reader.role === 'student' &&
      Array.isArray(announcement.gradeLevels) &&
      Boolean(reader.gradeLevel) &&
      announcement.gradeLevels.includes(reader.gradeLevel)
    );
  }
  return false;
}

export function sortAnnouncements(list, dateKey = 'publishedAt') {
  return [...list].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    const aDate = a[dateKey] ?? a.createdAt ?? '';
    const bDate = b[dateKey] ?? b.createdAt ?? '';
    return bDate.localeCompare(aDate);
  });
}

export function announcementPayload(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    title: row.title,
    category: row.category,
    categoryLabel: categoryLabel(row.category),
    summary: row.summary,
    body: row.body,
    status: row.status,
    audience: row.audience,
    audienceLabel: audienceLabel(row.audience),
    gradeLevels: Array.isArray(row.gradeLevels) ? row.gradeLevels : [],
    pinned: Boolean(row.pinned),
    imageUrl: row.imageUrl ?? null,
    attachmentUrl: row.attachmentUrl ?? null,
    links: Array.isArray(row.links) ? row.links : [],
    publishAt: row.publishAt ?? null,
    publishedAt: row.publishedAt ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}
