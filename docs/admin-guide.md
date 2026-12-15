# Administrator guide

![Knowledge base and model status](assets/screenshots/admin-knowledge.png)

Administrators manage content and read aggregate information. They never read an
individual student's record.

## Access

Administrator accounts exist only in server mode. Provision one with
`INITIAL_ADMIN_PASSWORD='…' npm run seed`, then sign in with the administrator
email. The first sign-in forces a password change. Google sign-up never creates an
administrator.

On the published static site there is a demonstration administrator
(`admin@strandpath.demo` / `admin12345`). It shows the interface with aggregate
counts from that browser only. Do not treat it as school oversight.

## Pages

| Page | What it does |
| --- | --- |
| Overview | Registered students, activity counts, completion indicators |
| Aggregate engagement | Participation and completion charts from real records |
| School adoption | Counts grouped by school, with small groups suppressed |
| Anonymous feedback | Star ratings and redacted comments; no author lookup |
| Questionnaires | Create a draft, edit questions, validate, publish, archive |
| Support inbox | Read and reply to student support tickets |
| Notifications | Administrator notices for new tickets and feedback |
| Strand management | View and activate strand records |
| Activity management | View the activity library |
| Knowledge base | Curriculum, career and model status (read-only) |
| System settings | Completion requirements and related settings |
| Administrative log | Audit trail of sensitive actions |

## Questionnaire workflow

1. Create a draft version.
2. Add questions, options, factor scores and weights.
3. Run validation. It checks empty questions, duplicate codes, missing options,
   unknown factor scores, invalid weights, choice limits, missing sections and
   out-of-scope grade references.
4. Publish only a validated version.
5. Published versions are immutable. Archive instead of editing, so past
   assessments keep the version they were taken with.

Validation is a structural review, not a psychometric study. The interface says so.

## Privacy rules

- No administrator page, route or export returns an individual student's profile,
  grades, answers, submissions, certificates or support identity.
- Groups smaller than 10 students are suppressed in cohort summaries.
- Anonymous feedback stores no account id, name or email; free text is redacted
  before it is stored.
- Support tickets show the messages needed to answer the request, not the
  student's assessment or academic record.

These rules are enforced in the API, not only hidden in the interface.

## Knowledge base page

The knowledge base page reports:

- Curriculum source documents and their verification dates.
- The two tracks, 15 clusters and seven legacy exploration categories.
- 38 career records, with category, status and checked date.
- The agent's method, version, indexed document count and vocabulary size.

It is **read-only**. Create, edit, archive, import and reviewer approval are not
implemented. Records are marked `curated`, not reviewer-approved.

## Updates & announcements

Open **Updates & announcements** in the administrator sidebar. From there you
can create, preview, edit, publish, schedule, pin and archive announcements for
all users, students, administrators or selected grade levels. Publishing sends
one notification to each intended reader. See
[updates and announcements](announcements.md).

## Routine checks

- After a curriculum change, confirm the source and run `npm run test:agent`.
- After a code change, run `npm run typecheck`, `npm test` and the matching check
  script before deploying.
- Review the administrative log for unexpected changes.

See [deployment](deployment.md) and [troubleshooting](troubleshooting.md).
