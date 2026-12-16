# Changelog

All dates are the commit dates in this repository. There are no version tags; the
short commit hash identifies each change.

## 2026-12-16 — Complete audit of all 31 activity evaluations

- Added concrete evidence rules for every criterion of all 31 strand activities
  in `shared/activity-rules.js`. A rubric-term keyword dump no longer passes any
  activity; the previous keyword dump scored 10/10 on all 31.
- Tightened the evaluator: mandatory evidence checks, wrong-calculation caps,
  comma-aware arithmetic, alternate-wording acceptance and ambiguity review.
  An irrelevant answer earns zero correctness credit.
- Marked practical activities that produce a diagram, sketch, file or live
  demonstration as Needs Review even when the written part is complete:
  `stem-model-a-real-system`, `ict-usability-check`, `ad-sketchbook-week`,
  `ad-critique-and-revise`, `ad-tool-drill` and `sports-coach-a-drill`.
- Added per-strand realistic fixtures and a 291-case audit covering all 31
  activities with random, keyword-stuffing, irrelevant, incorrect, incomplete,
  partial, two correct wordings, ambiguous, self-check and attachment cases.
- Published the generated coverage report at
  `docs/evaluation-coverage-report.md`: 25 Verified, 6 Needs Review.
- Updated server workflow tests to use realistic answers; the previous tests
  used rubric keyword lists and passed because of the old weak matcher.

## 2026-12-16 — Re-evaluate legacy approvals and rebuild the result panel

- Re-evaluate saved submissions that have no evaluation or an older evaluator
  version when the student opens the programme, activity, dashboard, progress or
  certificate page. Both browser-local storage and the server database are
  covered. History is append-only and records the previous status.
- A legacy approval for random text becomes Irrelevant with 0/10, is removed from
  programme progress, and becomes editable for resubmission. A legacy approval
  for correct work stays passed after the current rubric check.
- Removed the no-rubric approval fallback. Missing rubric data now gives Needs
  review and never approves work.
- Added repeated-noise and keyword-stuffing checks so those answers get zero
  credit. A clear Irrelevant or Incorrect result does not ask for teacher review.
- Rebuilt the activity result panel with classification, score, percentage,
  relevance, correctness, completeness, criterion results, strengths, gaps,
  corrections, resubmission availability, evaluation date and previous status.
- Updated student screens to say Passed or Not passed — revision required, and
  never show a green Approved state for failed work.
- Added regression tests for the exact screenshot random text, legacy random and
  correct approvals, progress recalculation, duplicate-load safety, failed
  evaluation retry and resubmission.

## 2026-12-15 — Real evaluation for every activity

- Added rubrics for the 20 general library activities, including
  `budget-a-school-week`, plus a derived rubric fallback from the activity's own
  objectives, instructions and completion criteria. No activity can be approved
  without an evaluation.
- Replaced the old approval rule: random or off-topic text is now `Irrelevant`
  with zero correctness credit and is returned for revision.
- Added result classes: correct, partially correct, incorrect, irrelevant,
  incomplete and needs review. Mandatory requirements and simple arithmetic
  equations are checked.
- Stored the result class, missing mandatory criteria and calculation errors in
  the saved evaluation. The activity page shows the class and errors.
- Added regression tests for the budget activity cases (random, incomplete,
  wrong calculations, complete) and attachment-only review.

## 2026-12-15 — Announcements, navigation and unified guidance

- Added Updates & announcements: administrator page `/admin/announcements`,
  student page `/app/announcements`, audience targeting enforced by the backend,
  scheduling, pinning, archiving and one notification per publish.
- Admin sidebar no longer has a Student View shortcut. Navigation is grouped into
  Overview, Student engagement, Learning content, Communication and System
  administration.
- Both navigation panels start with every section collapsed. A section opens only
  when selected and collapses again when the panel closes.
- Added a mobile notification dropdown with read, mark all read and dismiss.
- `/app/assistance` and `/app/coach` now redirect to the single guidance
  assistant at `/app/guidance`.
- Student dashboard shows the latest or pinned announcement.

## 2026-12-14 — Repository presentation

- Rewrote the README as a six-area portal: Overview, Developments, Tools, Contents,
  About, Ownership.
- Split documentation into linked pages, merged duplicate deployment and Google
  auth notes, and added API, testing, troubleshooting and ownership pages.
- Moved diagrams to `docs/assets/diagrams/` and added real screenshots of the live
  application.
- Removed a stray screenshot from the repository root.
- Added contribution guidance and issue/pull request templates.
- Added a Markdown link checker to the troubleshooting page.

## 2026-12-14 — Curriculum, careers and local agent

Commit `888afd1`.

- Added the Strengthened SHS reference: two tracks, 15 clusters, official elective
  titles, SY 2026–2027 transition rules, legacy strand mapping.
- Added a 38-record career directory across 32 categories, with official agency
  links and no salary or employment-rate claims.
- Added a local guidance agent: Naive Bayes intent classifier, BM25 retrieval over
  105 documents, citations, clarification and uncertainty.
- Added answer validation with eight states, reported beside every evaluation.
- Added student pages for careers, curriculum and the agent, plus an admin
  knowledge-base status page.
- Added `/api/curriculum`, `/api/careers/directory`, `/api/knowledge/status` and
  `POST /api/agent/ask`.
- Added 9 API tests and 22 agent checks.

## 2026-12-14 — Media, notifications and charts

Commit `c26740a`.

- Added nine local photographs with alt text and fallbacks.
- Extended notifications with kind, destination, dismissal and real events for
  assessment, programme, evaluation, certificate, feedback and tickets.
- Added a student activity donut and seven-strand alignment chart.
- Added an administrator submissions-over-time chart.
- Fixed a pending assessment save that could be lost on navigation.

## 2026-12-13 — Portal and evaluation

- Added a shared portal topbar with breadcrumb, alerts and profile menu.
- Read activity answers against strand and activity criteria.

## 2026-12-15 — Student experience

- Added explicit rubric criterion weights (total 100%), evaluation status,
  evidence quotes, append-only evaluation history, retry for failed checks and
  a real activity-score summary on the programme and dashboard.
- Added the profile picture, made Profile read-only and moved all allowed
  profile editing into Profile Settings with separate security and privacy
  sections.
- Upgraded the notification bell with category icons, older-notification
  loading and a full announcement dialog with server-side audience checks.
- Added search, status and category filters plus score chips to the activity
  list, and connected saved activity evaluations to the guidance assistant.

## 2026-12-08 — Privacy and growth

- Made individual student records private to the student; administrators see
  aggregate data only.
- Added the grade-level growth timeline and academic records.
- Built the improvement programme generation from strand-specific gaps.

## 2026-12-01 — Navigation and analytics

- Restructured public, student and admin navigation into sections.
- Redesigned the landing and authentication pages.
- Improved dashboards and student progress analytics.

## 2026-11-30 — UI and account scope

- Redesigned the interface and all four themes.
- Added static demo accounts for the published site.
- Removed the hard-coded seed password; administrators are provisioned from the
  environment.
- Scoped the student population to Grades 6–9, removed the Guidance Staff role,
  added the grade lifecycle and questionnaire validation.

## 2026-11-27 — Static release and progression

- Added development progression, readiness tracking and adaptive guidance.
- Enabled the administrator dashboard in static mode.
- Cleaned the deployment and presentation for the GitHub Pages release.

## 2026-11-25 — Platform build

- Built the complete guidance platform: accounts, assessment, activities,
  certificates, support, feedback and administrator pages.
- Added an optional container deployment and a Netlify frontend experiment. The
  current repository contains neither configuration; GitHub Pages is the only
  deployment target.

## 2026-09-16 — Prototype

- Initial React prototype with routing, landing page, mobile preview and design
  system pages.
