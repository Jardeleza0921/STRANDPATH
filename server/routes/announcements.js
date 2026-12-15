/**
 * Updates and announcements.
 *
 * Students and administrators read only announcements intended for them. The
 * audience filter runs here, on the server, using the role and grade level of
 * the signed-in account. Only administrators can create, edit, publish or
 * archive announcements. Publishing creates one notification per recipient.
 */

import { all, get, run, now, parseJson, audit } from '../db.js';
import { HttpError } from '../router.js';
import {
  ANNOUNCEMENT_AUDIENCES,
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_GRADES,
  announcementPayload,
  canViewAnnouncement,
  effectiveDate,
  isLive,
  sortAnnouncements,
  validateAnnouncement
} from '../../shared/announcements.js';

const ADMIN = { auth: true, roles: ['admin'] };

function rowToAnnouncement(row) {
  return {
    id: Number(row.id),
    title: row.title,
    category: row.category,
    summary: row.summary,
    body: row.body,
    status: row.status,
    audience: row.audience,
    gradeLevels: parseJson(row.grade_levels, []),
    pinned: Boolean(row.pinned),
    imageUrl: row.image_url,
    attachmentUrl: row.attachment_url,
    links: parseJson(row.links, []),
    publishAt: row.publish_at,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function readerFor(db, user) {
  const profile = get(db, 'SELECT grade_level FROM profiles WHERE user_id = ?', user.id);
  return { role: user.role, gradeLevel: profile?.grade_level ?? null };
}

function recipientIds(db, announcement) {
  if (announcement.audience === 'admins') {
    return all(db, "SELECT id FROM users WHERE role = 'admin' AND status = 'active'").map((row) => Number(row.id));
  }
  if (announcement.audience === 'students') {
    return all(db, "SELECT id FROM users WHERE role = 'student' AND status = 'active'").map((row) => Number(row.id));
  }
  if (announcement.audience === 'grades') {
    const grades = announcement.gradeLevels ?? [];
    if (!grades.length) return [];
    const placeholders = grades.map(() => '?').join(',');
    return all(
      db,
      `SELECT u.id FROM users u JOIN profiles p ON p.user_id = u.id
        WHERE u.role = 'student' AND u.status = 'active' AND p.grade_level IN (${placeholders})`,
      ...grades
    ).map((row) => Number(row.id));
  }
  return all(db, "SELECT id FROM users WHERE status = 'active'").map((row) => Number(row.id));
}

/**
 * Send notifications for published announcements whose time has arrived. A
 * scheduled announcement is delivered the first time any list request sees
 * that its publication time has passed. Each announcement is delivered once.
 */
export function deliverDueAnnouncements(db) {
  const stamp = now();
  const due = all(
    db,
    "SELECT * FROM announcements WHERE status = 'published' AND notified_at IS NULL AND (publish_at IS NULL OR publish_at <= ?)",
    stamp
  );
  for (const row of due) {
    const announcement = rowToAnnouncement(row);
    for (const userId of recipientIds(db, announcement)) {
      const href =
        announcement.audience === 'admins'
          ? '/admin/announcements'
          : `/app/announcements?announcement=${announcement.id}`;
      run(
        db,
        'INSERT INTO notifications (user_id, kind, title, body, href, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        userId,
        'announcement',
        `Update: ${announcement.title}`,
        announcement.summary,
        href,
        stamp
      );
    }
    run(db, 'UPDATE announcements SET notified_at = ? WHERE id = ?', stamp, row.id);
  }
}

export function registerAnnouncementRoutes(router, { db }) {
  router.get(
    '/api/announcements',
    async ({ user }) => {
      deliverDueAnnouncements(db);
      const reader = readerFor(db, user);
      const rows = all(db, "SELECT * FROM announcements WHERE status = 'published'");
      const visible = rows
        .map(rowToAnnouncement)
        .filter((announcement) => canViewAnnouncement(announcement, reader))
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return String(effectiveDate(b) ?? '').localeCompare(String(effectiveDate(a) ?? ''));
        });
      return {
        body: {
          announcements: visible.map(announcementPayload),
          categories: ANNOUNCEMENT_CATEGORIES,
          note: 'Only announcements intended for your account are shown.'
        }
      };
    },
    { auth: true }
  );

  router.get(
    '/api/announcements/:id',
    async ({ user, params }) => {
      const row = get(db, 'SELECT * FROM announcements WHERE id = ?', Number(params.id));
      if (!row) throw new HttpError(404, 'Announcement not found');
      const announcement = rowToAnnouncement(row);
      if (!canViewAnnouncement(announcement, readerFor(db, user))) {
        throw new HttpError(404, 'Announcement not found');
      }
      return { body: { announcement: announcementPayload(announcement) } };
    },
    { auth: true }
  );

  /* ----------------------------------------------------------- administrator */

  router.get(
    '/api/admin/announcements',
    async ({ query }) => {
      deliverDueAnnouncements(db);
      const status = query.get('status') ?? '';
      const category = query.get('category') ?? '';
      const search = (query.get('q') ?? '').trim().toLowerCase();
      const rows = all(db, 'SELECT * FROM announcements').map(rowToAnnouncement);
      const filtered = rows
        .filter((item) => (!status || item.status === status))
        .filter((item) => (!category || item.category === category))
        .filter(
          (item) =>
            !search ||
            item.title.toLowerCase().includes(search) ||
            item.summary.toLowerCase().includes(search) ||
            item.body.toLowerCase().includes(search)
        )
        .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
      return {
        body: {
          announcements: filtered.map(announcementPayload),
          counts: {
            all: rows.length,
            draft: rows.filter((item) => item.status === 'draft').length,
            published: rows.filter((item) => item.status === 'published').length,
            archived: rows.filter((item) => item.status === 'archived').length
          },
          categories: ANNOUNCEMENT_CATEGORIES,
          audiences: ANNOUNCEMENT_AUDIENCES,
          grades: ANNOUNCEMENT_GRADES,
          note: 'Reading activity is not tracked per student. Only the announcement content and audience are stored.'
        }
      };
    },
    ADMIN
  );

  router.post(
    '/api/admin/announcements',
    async ({ body, user }) => {
      const { errors, value } = validateAnnouncement(body ?? {});
      if (errors.length) throw new HttpError(400, errors[0], { details: errors });
      const stamp = now();
      const publishedAt = value.status === 'published' ? stamp : null;
      const { id } = run(
        db,
        `INSERT INTO announcements
           (title, category, summary, body, status, audience, grade_levels, pinned,
            image_url, attachment_url, links, publish_at, published_at, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        value.title,
        value.category,
        value.summary,
        value.body,
        value.status,
        value.audience,
        JSON.stringify(value.gradeLevels),
        value.pinned ? 1 : 0,
        value.imageUrl,
        value.attachmentUrl,
        JSON.stringify(value.links),
        value.publishAt,
        publishedAt,
        user.id,
        stamp,
        stamp
      );
      audit(db, user.id, 'announcement.created', value.title, { id, status: value.status, audience: value.audience });
      deliverDueAnnouncements(db);
      const row = get(db, 'SELECT * FROM announcements WHERE id = ?', id);
      return { status: 201, body: { announcement: announcementPayload(rowToAnnouncement(row)) } };
    },
    ADMIN
  );

  router.put(
    '/api/admin/announcements/:id',
    async ({ params, body, user }) => {
      const existing = get(db, 'SELECT * FROM announcements WHERE id = ?', Number(params.id));
      if (!existing) throw new HttpError(404, 'Announcement not found');
      const { errors, value } = validateAnnouncement(body ?? {});
      if (errors.length) throw new HttpError(400, errors[0], { details: errors });
      const stamp = now();
      const wasPublished = existing.status === 'published';
      const publishedAt =
        value.status === 'published' ? existing.published_at ?? stamp : existing.published_at ?? null;
      // A published announcement that stays published is not sent again.
      // A draft that becomes published, or a re-published archive, is sent once.
      const resetDelivery = value.status !== 'published' || !wasPublished;
      run(
        db,
        `UPDATE announcements SET
           title = ?, category = ?, summary = ?, body = ?, status = ?, audience = ?, grade_levels = ?,
           pinned = ?, image_url = ?, attachment_url = ?, links = ?, publish_at = ?, published_at = ?,
           updated_at = ?, notified_at = CASE WHEN ? = 1 THEN NULL ELSE notified_at END
         WHERE id = ?`,
        value.title,
        value.category,
        value.summary,
        value.body,
        value.status,
        value.audience,
        JSON.stringify(value.gradeLevels),
        value.pinned ? 1 : 0,
        value.imageUrl,
        value.attachmentUrl,
        JSON.stringify(value.links),
        value.publishAt,
        publishedAt,
        stamp,
        resetDelivery ? 1 : 0,
        existing.id
      );
      audit(db, user.id, 'announcement.updated', value.title, { id: Number(existing.id), status: value.status });
      deliverDueAnnouncements(db);
      const row = get(db, 'SELECT * FROM announcements WHERE id = ?', existing.id);
      return { body: { announcement: announcementPayload(rowToAnnouncement(row)) } };
    },
    ADMIN
  );

  router.post(
    '/api/admin/announcements/:id/publish',
    async ({ params, user }) => {
      const existing = get(db, 'SELECT * FROM announcements WHERE id = ?', Number(params.id));
      if (!existing) throw new HttpError(404, 'Announcement not found');
      const stamp = now();
      const wasPublished = existing.status === 'published';
      run(
        db,
        `UPDATE announcements
            SET status = 'published', published_at = COALESCE(published_at, ?), updated_at = ?,
                notified_at = CASE WHEN ? = 1 THEN notified_at ELSE NULL END
          WHERE id = ?`,
        stamp,
        stamp,
        wasPublished ? 1 : 0,
        existing.id
      );
      audit(db, user.id, 'announcement.published', existing.title, { id: Number(existing.id) });
      deliverDueAnnouncements(db);
      const row = get(db, 'SELECT * FROM announcements WHERE id = ?', existing.id);
      return { body: { announcement: announcementPayload(rowToAnnouncement(row)) } };
    },
    ADMIN
  );

  router.post(
    '/api/admin/announcements/:id/archive',
    async ({ params, user }) => {
      const existing = get(db, 'SELECT * FROM announcements WHERE id = ?', Number(params.id));
      if (!existing) throw new HttpError(404, 'Announcement not found');
      run(
        db,
        "UPDATE announcements SET status = 'archived', notified_at = NULL, updated_at = ? WHERE id = ?",
        now(),
        existing.id
      );
      audit(db, user.id, 'announcement.archived', existing.title, { id: Number(existing.id) });
      const row = get(db, 'SELECT * FROM announcements WHERE id = ?', existing.id);
      return { body: { announcement: announcementPayload(rowToAnnouncement(row)) } };
    },
    ADMIN
  );
}

export { isLive, sortAnnouncements };
