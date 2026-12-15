# Updates and announcements

Administrators can publish announcements to all users, students, administrators
or selected grade levels. Students read them on `/app/announcements` and see
the newest important item on the dashboard. Publishing creates one notification
for each intended reader.

## Where to find it

| Area | Route | Who can open it |
| --- | --- | --- |
| Administrator management | `/admin/announcements` | Administrators only |
| Student announcements | `/app/announcements` | Signed-in students and administrators (filtered to their audience) |

## What an announcement contains

| Field | Rule |
| --- | --- |
| Title | 3–140 characters, required |
| Category | System Updates, Curriculum Updates, New Features, Maintenance Notices, Important Reminders, General Announcements |
| Summary | 3–280 characters, required; shown in lists and notifications |
| Full message | 10–8000 characters, required |
| Audience | All users, Students only, Administrators only, or selected grade levels |
| Pinned | Pinned items appear first |
| Image link | Optional; must start with `http://`, `https://` or `/` |
| Attachment link | Optional; same link rule |
| Reference links | Up to 6; each needs a safe link |
| Publication time | Optional schedule; empty means publish immediately |

Unsafe links such as `javascript:` are rejected. There is no file upload in the
announcement form; images and attachments are links to already-hosted files.

## Status and delivery

1. **Draft** — saved, not visible to readers, no notification.
2. **Published** — visible once the publication time has passed. Each intended
   reader receives one notification with the title and summary.
3. **Scheduled** — saved as published with a future publication time. It stays
   hidden until that time. The next request that lists announcements after the
   time sends the notification once.
4. **Archived** — hidden from readers and removed from lists. It stays in the
   administrator list.

Editing a published announcement does not send a second notification. A draft
that becomes published, or an archive that is published again, sends one new
notification.

## Audience rules

Audience checks run in the backend (`server/routes/announcements.js`) or in the
local browser store (`src/lib/local/backend.ts`) using the role and grade level
of the signed-in account, never values from the request body.

- `all` — every active account.
- `students` — active student accounts only.
- `admins` — active administrator accounts only.
- `grades` — active student accounts whose confirmed grade level is in the list.

A reader who requests an announcement outside their audience receives `404`.

## Privacy

- Announcement read counts per student are not stored or shown.
- Administrators see only the announcement content, audience and status.
- Announcements are separate from personal notifications, but use the same
  notification list and bell.

## Static build

The GitHub Pages build stores announcements and accounts in the browser's
`localStorage`. A local administrator can create, edit, publish and archive
announcements in that browser, and a local student account in the same browser
can read them. Other browsers have separate data.

## Check

`server/tests/announcements.test.js` runs with `npm test` and covers:
administrator-only access, draft privacy, one notification per publish, no
repeat notification after edit, role and grade audience enforcement, link and
field validation, archive, and scheduled delivery.
