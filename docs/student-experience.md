# Student experience

This page describes the student-facing changes added in December 2026.

## Dashboard

The dashboard shows the student's name, avatar (picture or initials), grade and
school from saved profile data. It also shows:

- What needs attention: an unfinished assessment, an activity returned for
  revision, the next activity to start or continue, and a due follow-up
  assessment.
- A learning overview: approved activities, activities awaiting a check,
  evaluated activities and the average score of saved activity evaluations.
- Strengths and areas to practise, taken only from saved rubric evaluations.
- Recent activity from the account's own notification records.
- The latest announcement. Selecting it opens the full announcement in a dialog.

Nothing on the dashboard is estimated. Assessment scores and activity scores
stay separate.

## Improvement Programme scoring

Every activity in the library has an explicit rubric in
`shared/strand-rubrics.js` (51 activities, including `budget-a-school-week`).
Each criterion has points; the points become an explicit percentage weight and
the weights total 100%. A new activity without an explicit rubric gets a rubric
built from its own objectives, instructions and completion criteria, so it can
never be approved without being checked. The local evaluator in
`shared/evaluation.js` uses classical text analysis: normalisation, stemming,
phrase coverage, relevance and simple evidence signals. It does not use a
machine-learning model or an external AI service.

Each submission saves:

- Total score, maximum score and percentage.
- Criterion scores with weight, status, matched terms and an evidence quote.
- Strengths, missing concepts, specific next steps and a confidence value.
- Evaluation status: `evaluated`, `requires_review` or `failed`.
- Result class: `correct`, `partially_correct`, `incorrect`, `irrelevant`,
  `incomplete` or `needs_review`.
- Mandatory missing criteria and any arithmetic errors found in explicit
  equations (for example `40 + 25 = 70` is flagged as wrong).
- Evaluator version, rubric version and evaluation time.

Evaluation history is append-only in the `activity_evaluation_history` table.
A later attempt never overwrites an earlier snapshot.

### Failure and review

- If the check throws, the answer is kept and saved as a failed evaluation.
  The student can retry with `POST /api/program-activities/:id/retry-evaluation`
  without typing the answer again.
- If confidence is low, the evaluation is marked `requires_review` and the
  student can ask for teacher review through a support request. Individual
  student work stays private; administrators do not receive submissions.
- Approved work stays locked and cannot be retried.

### Completion versus score

Submitting valid work is not the same as passing the content check. An answer
is approved only when its result class is `correct` or `partially_correct`, its
rubric score is at least 60%, no mandatory requirement is missing and no stated
calculation is wrong. An irrelevant answer earns zero correctness credit and is
never approved. An incomplete or incorrect answer keeps its partial credit,
gets specific feedback and stays open for revision.

An approved activity counts toward programme progress. The score is an
advisory rubric reading, not a final grade. Pending and failed checks are never
counted as a zero score.

The regression case for `budget-a-school-week` is covered in
`server/tests/student.test.js`: random text is `irrelevant` at 0/10, a budget
without a comparison table is `incomplete`, a budget with wrong sums is
`incorrect`, and a complete budget is `correct` and approved.

## Profile and Profile Settings

- `/app/profile` is read-only. It shows the student's information and learning
  progress summary, with a button to open Profile Settings.
- `/app/settings` holds the editable profile sections: personal information,
  school and grade, interests and strengths, learning preferences, career
  interests and goals, and an optional profile picture (PNG, JPEG or WebP, up
  to 300 KB). Account security and privacy/data controls are in separate
  sections on the same page.
- Protected fields (account role, selected strand, consent record, grade
  history rules) cannot be changed through the profile route. The server
  validates the avatar data URL and enforces ownership.

## Notification bell

- The desktop topbar bell and the mobile bell show the same account-specific
  notifications with category icons, unread state, date, mark-all-read, dismiss
  and "Show older notifications".
- Announcement notifications open the complete announcement in a dialog
  without leaving the page. `GET /api/announcements/:id` repeats the audience
  check on the server, so guessing an id cannot reveal an admin-only or
  other-grade notice.
- The full `/app/notifications` history page stays available and also opens
  announcements in the dialog.
- The administrator management page `/admin/announcements` is unchanged.

## Guidance assistant

The local STRANDPATH Guide receives the student's saved programme progress and
evaluation scores. It can explain why an activity received a score, list
strengths and gaps, and suggest the next activity. It always states that an
activity score is feedback on one piece of work, not a grade, not proof of
permanent ability and not a career decision.

## Honest limits

- The rubric evaluator is classical text analysis, not semantic AI. It accepts
  different wording that shares the rubric concepts, but it cannot understand
  every paraphrase. Criteria are marked as draft and are not teacher-approved.
- There is no administrator or teacher grading screen because student work is
  private to the student. Human review is requested through support and
  happens outside the app.
- In the static GitHub Pages build, evaluation, history and profile data stay
  in one browser. Cross-device persistence and background jobs require the
  optional Node backend.
