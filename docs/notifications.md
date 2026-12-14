# Notification system

Notifications are stored records, not a decorative bell. Each row belongs to
one account and is created by one real event.

## Data

Table `notifications` (SQLite) and `notifications[]` (static browser store):

| Column | Meaning |
| --- | --- |
| `id` | Notification id |
| `user_id` | Recipient account |
| `kind` | `assessment`, `program`, `evaluation`, `certificate`, `ticket`, `feedback`, `general` |
| `title`, `body` | Text shown in the panel and the page |
| `href` | In-app route of the related record, or `NULL` |
| `read_at` | When the student read it, `NULL` when unread |
| `dismissed_at` | When it was dismissed; dismissed rows are never returned |
| `created_at` | Creation time (ISO 8601) |

Schema version 6 adds `kind`, `href` and `dismissed_at` to existing databases
with additive `ALTER TABLE` statements. No row is deleted or rewritten.

## Events that create a record

| Event | Recipient | Kind | Destination |
| --- | --- | --- | --- |
| Assessment submitted (pre or follow-up) | student | `assessment` | `/app/results/:id` |
| Programme generated | student | `program` | `/app/program` |
| Activity submitted and checked | student | `evaluation` | `/app/program/activities/:id` |
| Certificate issued | student | `certificate` | `/app/certificates` |
| Support ticket created | administrators | `ticket` | `/admin/tickets` |
| Ticket status changed or staff replied | ticket owner | `ticket` | `/app/support/requests` |
| Feedback submitted | administrators | `feedback` | `/admin/feedback` |
| Account events (welcome, email confirmed, password reset) | student | `general` | — |

## Rules

- **Ownership.** `GET /notifications` selects `WHERE user_id = ?`. Read and
  dismiss routes look up `id AND user_id`; a different account receives `404`.
- **Duplicate prevention.** `server/notify.js` and `notifyLocal` skip a second
  unread record with the same `kind` and `href` for the same account.
- **No fabricated notices.** Nothing is created by opening or refreshing a page.
- **Read state.** Opening a notice marks that one read; "Mark all read" marks
  every unread, non-dismissed row; "Clear read" dismisses read rows.
- **Badge.** The topbar reads the list once per route change. Mobile headers use
  `NotificationsButton`, which refreshes on route change and once a minute.

## Routes

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/notifications` | Own list plus unread count |
| `POST` | `/api/notifications/read` | Mark all read |
| `POST` | `/api/notifications/:id/read` | Mark one read |
| `POST` | `/api/notifications/:id/dismiss` | Dismiss one |
| `POST` | `/api/notifications/dismiss-read` | Dismiss every read row |

The static build answers the same paths from `localStorage`.

## Not implemented

- No email or push delivery: notices appear inside the application only.
- No real-time socket. The badge refreshes on navigation and on a one-minute
  interval for the mobile button.
- Administrator notices exist for tickets and feedback. Activity and
  questionnaire edits by staff do not create student notices, because those
  edits do not currently change a record a student is working on.

## Verification

`server/tests/notifications.test.js` runs against a real server and database:

1. A new account has one welcome notice.
2. Submitting an assessment creates exactly one `assessment` record with a
   destination.
3. Marking one read lowers the unread count.
4. Dismissing hides it, and it stays hidden after another request.
5. A second account cannot list, read or dismiss the first account's records.
6. Mark all read returns an unread count of zero.
7. Administrators receive `ticket` and `feedback` notices, never a student's
   assessment notice; students never receive the staff-only records.
