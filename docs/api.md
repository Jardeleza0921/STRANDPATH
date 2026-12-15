# API reference

The Node API lives in `server/`. It is optional: the static build answers the same
request shapes in the browser and needs no server. All routes return JSON.

- Base path: `/api`
- Authentication: an HTTP-only session cookie set by `POST /api/auth/login`
- Errors: JSON `{ "error": "message" }` with an HTTP status code
- Origin checks and rate limiting apply to authentication routes

## Public routes

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Service status, active questionnaire version, mail and Google configuration |
| GET | `/api/strands` | Seven exploration categories |
| GET | `/api/strands/:slug` | One exploration category |
| GET | `/api/careers` | Legacy strand-to-field view |
| GET | `/api/careers/directory` | Career records; filters `q`, `category`, `cluster`, `strand` |
| GET | `/api/careers/directory/:id` | One career record |
| GET | `/api/curriculum` | Tracks, clusters, legacy mapping, transition rules; optional `grade`, `schoolYear`, `pilot` |
| GET | `/api/knowledge/status` | Knowledge-base counts, agent metadata, sources |
| GET | `/api/questionnaire/active` | Active questionnaire, optionally by `grade` |
| GET | `/api/certificates/verify/:code` | Public certificate verification (masked holder name) |
| GET | `/api/auth/config` | Sign-in options for the current deployment |
| GET | `/api/auth/google/status` | Whether Google OAuth is configured |
| GET | `/api/auth/google/start` | Start the Google OAuth flow |
| GET | `/api/auth/google/callback` | OAuth callback |
| POST | `/api/auth/register` | Create a student account |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| POST | `/api/auth/forgot` | Request a password reset |
| POST | `/api/auth/reset` | Complete a password reset |
| POST | `/api/auth/verify-email` | Confirm an email address |
| POST | `/api/auth/resend-verification` | Resend the verification message |

## Authenticated student routes

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/auth/me` | Current account |
| PUT | `/api/auth/theme` | Save the theme choice |
| POST | `/api/auth/password` | Change the password |
| GET/PUT | `/api/profile` | Read or update the profile and grade |
| DELETE | `/api/account` | Delete the account and its records |
| GET | `/api/profile/export` | Export the student's own records |
| GET/POST | `/api/academics` | List or add a self-reported grade |
| PUT/DELETE | `/api/academics/:id` | Edit or remove a grade |
| GET | `/api/dashboard` | Student dashboard payload |
| POST | `/api/assessments` | Start a pre- or post-assessment |
| GET | `/api/assessments` | Assessment history |
| GET | `/api/assessments/:id` | One assessment with its result |
| GET | `/api/assessments/:id/questions` | Questions for that assessment |
| PATCH | `/api/assessments/:id/answers` | Save progress |
| POST | `/api/assessments/:id/submit` | Submit and score |
| POST | `/api/assessments/:id/selection` | Choose a strand |
| POST | `/api/programs/generate` | Build an improvement programme |
| GET | `/api/programs/current` | Active programme |
| GET | `/api/programs/:id` | One programme |
| PATCH | `/api/programs/:id` | Update programme status |
| GET | `/api/program-activities/:id` | One activity with the student's submission |
| GET | `/api/program-activities/:id/alternatives` | Alternative activities |
| POST | `/api/program-activities/:id/start` | Mark as started |
| POST | `/api/program-activities/:id/draft` | Save a draft answer |
| POST | `/api/program-activities/:id/submit` | Submit for automatic evaluation |
| GET | `/api/progress` | Progress summary |
| GET | `/api/progress/compare` | Compare two assessments |
| GET | `/api/notifications` | Notifications with unread count |
| POST | `/api/notifications/read` | Mark all read |
| POST | `/api/notifications/:id/read` | Mark one read |
| POST | `/api/notifications/:id/dismiss` | Dismiss one |
| POST | `/api/notifications/dismiss-read` | Clear read notifications |
| GET | `/api/certificates` | Certificates and completion state |
| POST | `/api/certificates/issue` | Issue a certificate when requirements are met |
| POST | `/api/certificates/:id/revoke` | Revoke own certificate |
| POST | `/api/feedback` | Anonymous feedback (rating and redacted comment) |
| GET | `/api/support/tickets` | Own support tickets |
| POST | `/api/support/tickets` | Open a ticket |
| POST | `/api/support/tickets/:id/messages` | Add a message |
| GET | `/api/announcements` | Published announcements intended for the signed-in account |
| GET | `/api/announcements/:id` | One announcement if its audience includes the account (otherwise `404`) |
| POST | `/api/agent/ask` | Ask the local guidance agent (≤ 500 characters) |

## Administrator routes

Require an administrator session. No route returns an individual student record.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/admin/overview` | Aggregate counts |
| GET | `/api/admin/analytics` | Aggregate engagement and timeline |
| GET | `/api/admin/technical` | Technical status |
| GET | `/api/admin/feedback` | Anonymous, redacted feedback |
| GET | `/api/admin/logs` | Administrative audit log |
| GET | `/api/admin/questionnaires` | Questionnaire versions |
| GET | `/api/admin/questionnaires/:id` | One version with questions |
| POST | `/api/admin/questionnaires` | Create a draft |
| POST | `/api/admin/questionnaires/:id/questions` | Add a question |
| PATCH | `/api/admin/questions/:id` | Edit a question |
| DELETE | `/api/admin/questions/:id` | Remove a question |
| POST | `/api/admin/questionnaires/:id/validate` | Run structural validation |
| POST | `/api/admin/questionnaires/:id/activate` | Publish a validated version |
| GET | `/api/admin/strands` | Strand records |
| PATCH | `/api/admin/strands/:slug` | Update strand status or content |
| GET/POST | `/api/admin/activities` | List or add activities |
| PATCH | `/api/admin/activities/:id` | Update an activity |
| GET | `/api/admin/tickets` | Support inbox |
| GET | `/api/admin/tickets/:id` | One ticket |
| PATCH | `/api/admin/tickets/:id` | Change status or assignment |
| POST | `/api/admin/tickets/:id/messages` | Staff reply |
| GET/PUT | `/api/admin/settings` | Completion requirements and settings |
| GET/POST | `/api/admin/announcements` | List (filter `status`, `category`, `q`) or create an announcement |
| PUT | `/api/admin/announcements/:id` | Edit an announcement |
| POST | `/api/admin/announcements/:id/publish` | Publish or schedule an announcement |
| POST | `/api/admin/announcements/:id/archive` | Archive an announcement |

## Example

```bash
curl -s -X POST http://localhost:8787/api/agent/ask \
  -H 'Content-Type: application/json' \
  -H "Cookie: sid=<session>" \
  -d '{"question":"Which college courses lead to nursing?"}'
```

The response contains `intent`, `confidence`, `answer` paragraphs, `citations` and
`retrieved` records. The route does not store the question or the answer.
