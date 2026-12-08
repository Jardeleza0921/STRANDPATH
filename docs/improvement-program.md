# Improvement Program

How the student Improvement Program, its strand-specific activity library, submissions, reviews and progress work in STRANDPATH.

## Strand-specific activities

- `shared/strand-activities.js` holds the curated library. Every entry has:
  - `strand` — one of the seven supported strand slugs (`stem`, `abm`, `humss`, `gas`, `ict`, `arts-design`, `sports`)
  - `targetCategory` — the dimension it develops
  - title, type, tier, difficulty, minutes, objectives, instructions, completion criteria and optional self-check
- `shared/content.js` exports `DIMENSION_ACTIVITIES` (the original generic practice library) and `ACTIVITIES`, the merged library. Only entries with a `strand` value are used to build programmes.
- Programme generation picks targets from the selected strand's weighted dimensions, limited to dimensions the strand library actually covers, and only draws activities where `strand === selected strand`. A strand with no activities produces an empty state, never invented work.
- If a student changes strand through the authorised selection flow (results page → choose strand), generating again archives the old programme and builds a new one for the new strand. Earlier programmes, submissions and review decisions stay on record.

## Statuses

Submission status (`activity_submissions.status`):

| Status | Meaning |
| --- | --- |
| `draft` | Saved by the student; editable; not complete |
| `submitted` | Sent for review; locked until a decision |
| `under_review` | A reviewer started reviewing |
| `needs_revision` | Returned with mandatory feedback; editable and resubmittable |
| `approved` | Approved by a reviewer; counts toward progress |

Activity status is derived (`shared/program.js` → `deriveActivityStatus`):

`not_started` → `in_progress` (draft) → `submitted` → `under_review` → `needs_revision` (loops back) or `completed` (approved).

The legacy `program_activities.status` column still exists (`not_started`, `in_progress`, `completed`) and is only set to `completed` by a reviewer decision.

## Progress calculation

One rule everywhere (`calculateProgress` in `shared/program.js`):

- `total` = activities in the programme
- `completed` = activities whose submission is `approved`
- `percent = round(completed / total * 100)`, and `0` with `hasActivities: false` when there are no activities
- drafts, `submitted` and `under_review` never count as complete; `needsRevision` never counts
- `awaitingReview = submitted + underReview`

Both the static/local backend and the Node API return a `progress` object with these fields, and the student and admin screens read only that object.

## API

Student (auth required, ownership enforced server-side):

- `GET /api/program-activities/:id` → activity, own submission (with attachment), programme progress
- `POST /api/program-activities/:id/start`
- `POST /api/program-activities/:id/draft` `{ answer, attachment? }`
- `POST /api/program-activities/:id/submit` `{ answer, attachment?, responses? }`

Attachments: PDF, PNG, JPEG, WebP or TXT, 2 MB maximum, stored as a data URL with the submission.

Reviewer (administrator role only):

- `GET /api/admin/submissions?status=`
- `GET /api/admin/submissions/:id`
- `POST /api/admin/submissions/:id/review` `{ decision: "under_review" | "approved" | "needs_revision", feedback }`
  - returning work requires feedback of at least 5 characters
  - approval sets the programme activity to `completed` and marks the programme complete when every activity is approved

Students cannot call these routes (HTTP 403), and cannot write to another student's programme activity (HTTP 404).

## Database

Server mode (`server/db.js`, schema version 3) adds:

- `activities.strand_slug` (nullable; additive migration)
- `activity_submissions` — one row per programme activity, unique on `program_activity_id`
- `activity_submission_events` — append-only history (`draft_saved`, `submitted`, `review_started`, `approved`, `returned`)

Existing databases keep every record; the new tables start empty. `npm run seed` inserts the new strand activities.

## Static (browser-local) mode limitations

- Accounts, drafts, submissions, reviews and attachments are stored in `localStorage` in one browser. They are not shared between devices, browsers or people, and clearing site data removes them.
- The demo administrator account in the same browser can review submissions; a teacher on another computer cannot see them. Shared school review needs the optional Node backend (`VITE_API_MODE=server`).
- Browser-local data is under the user's control, so the static build cannot provide the same tamper resistance as the server. Server mode enforces roles and ownership on every request.

The above is also stated in the app itself on the Improvement Program page and in the static settings notice.
