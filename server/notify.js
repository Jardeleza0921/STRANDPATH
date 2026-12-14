import { all, get, run, now } from './db.js';

/**
 * Notification records are written at the moment a real event happens:
 * an assessment is submitted, a programme is generated, an activity is
 * checked, a certificate is issued, a support ticket changes, or new
 * feedback arrives for staff.
 *
 * The same event can fire more than once (a retried request, a second call
 * after a refresh), so a second unread record for the same kind and
 * destination is skipped instead of duplicated.
 */
export function notify(db, userId, { kind, title, body, href }) {
  const id = Number(userId);
  if (!Number.isFinite(id) || id <= 0) return null;
  const existing = get(
    db,
    `SELECT id FROM notifications
      WHERE user_id = ? AND kind = ? AND IFNULL(href, '') = IFNULL(?, '')
        AND read_at IS NULL AND dismissed_at IS NULL`,
    id,
    kind,
    href ?? null
  );
  if (existing) return null;
  const { id: created } = run(
    db,
    'INSERT INTO notifications (user_id, kind, title, body, href, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    kind,
    title,
    body,
    href ?? null,
    now()
  );
  return created;
}

/** Administrators receive their own copy; students never see staff notices. */
export function notifyAdmins(db, payload) {
  const staff = all(db, "SELECT id FROM users WHERE role = 'admin' AND status = 'active'");
  for (const row of staff) notify(db, row.id, payload);
}
