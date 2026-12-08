# Privacy and Student Records

STRANDPATH separates what a student owns from what an administrator may see. The separation is enforced in the backend, not only by hiding pages.

## Who can see what

| Record | Student | Administrator |
| --- | --- | --- |
| Profile and account details | Own only | Never |
| Assessment answers and scores | Own only | Never |
| Improvement activity drafts and submissions | Own only | Never |
| Academic records and growth timeline | Own only | Never |
| Certificates (holder view) | Own only | Aggregate counts only |
| Support request identity | Own only | Never; requests are anonymised |
| Anonymous feedback text | Never looked up afterwards | Redacted text and rating, no author |
| Usage, grade, school and certificate totals | Own summary | Aggregates with small-cohort suppression |

Administrator routes for individual students, submissions and reviews were removed. Requests to `/api/admin/students`, `/api/admin/submissions` and the former review endpoints return 404, and the administrator navigation contains no link to them.

## Anonymous feedback

- `feedback_entries` stores a rating, redacted text and a timestamp. It has **no** `user_id`, email or account reference, so there is no author lookup.
- `shared/privacy.js` → `redactFeedback` removes emails, phone numbers, handles, URLs and long digit runs before storage and again before display.
- Administrators can read the redacted text and rating only. They cannot resolve it to a student.

## Aggregate analytics

- Cohort counts below `MIN_COHORT_SIZE` (10) are suppressed. A school or grade with fewer than 10 students is not displayed.
- Administrator analytics contain counts and rates (daily/weekly/monthly active users, assessments, approved activities, certificates, feedback averages). They do not contain names, emails, answers, grades or per-student rows.
- The technical log records aggregate events and errors, never student content.

## Certificates and verification

- Verification uses the certificate code only. The public response masks the holder's name and never returns the account, email or full name.
- Certificates are revoked, not deleted, and revocation history is retained.
- A certificate states that it is a STRANDPATH completion record, not a DepEd diploma.

## Academic records

- Students enter their own grades and choose the source. A record is labelled **self-reported** unless the school verification flag was explicitly set by an authorised process; self-entered grades are never labelled school-verified.
- Averages and trends are described as summaries of the student's own records, not predictions or judgements.

## Static mode

On GitHub Pages, all records live in the visitor's browser under `localStorage`. There is no server, so the browser is the security boundary: anyone with access to that browser profile can read the local data, and clearing site data deletes it. The published demo administrator can read only aggregate counts from that same browser, never individual records. Real role separation and shared records require the optional Node API (`VITE_API_MODE=server`).
