# Improvement Program

How the student Improvement Program, its strand-specific activity library, built-in rubric evaluation and progress work in STRANDPATH. No administrator grades or reviews individual student work.

## Strand-specific activities

- `shared/strand-activities.js` holds the curated library. Every entry has:
  - `strand` — one of the seven supported strand slugs (`stem`, `abm`, `humss`, `gas`, `ict`, `arts-design`, `sports`)
  - `targetCategory` — the dimension it develops
  - title, type, tier, difficulty, minutes, objectives, instructions, completion criteria and optional self-check
- `shared/content.js` exports `DIMENSION_ACTIVITIES` (the original generic practice library) and `ACTIVITIES`, the merged library. Only entries with a `strand` value are used to build programmes.
- Programme generation picks targets from the selected strand's weighted dimensions, limited to dimensions the strand library actually covers, and only draws activities where `strand === selected strand`. A strand with no activities produces an empty state, never invented work.
- If a student changes strand through the authorised selection flow (results page → choose strand), generating again archives the old programme and builds a new one for the new strand. Earlier programmes and approved work stay on the student's record.

## Statuses

Submission status (`activity_submissions.status`):

| Status | Meaning |
| --- | --- |
| `draft` | Saved by the student; editable; not complete |
| `approved` | Passed the activity rubric and all passing rules; counts toward progress |
| `needs_revision` | Not passed; returned with specific feedback; editable and resubmittable |

Activity status is derived (`shared/program.js` → `deriveActivityStatus`):

`not_started` → `in_progress` (draft) → `needs_revision` (loops back) or `completed` (approved).

## Built-in rubric evaluation

`shared/evaluation.js` is the single evaluator. The server and the browser-local backend call the same function. It is built-in text analysis, not an AI model and not a machine-learning model: no API key, no external service, no training data, no network request.

On submit:

1. If the activity has a self-check, every question must be answered. A score below **60%** returns the work with the explanation for each missed question.
2. The written response must be at least **40 characters**, or a file attachment must be present.
3. The answer is read against the activity's own objectives, instructions, completion criteria and its draft rubric in `shared/strand-rubrics.js`. Each of the 31 strand activities also has a concrete evidence rule in `shared/activity-rules.js`: the rule checks the numbers, dates, steps, code, calculations or explanations that each criterion asks for. A list of rubric words alone does not satisfy a rule.
4. Irrelevant, repeated-noise, keyword-stuffed or off-topic text gets zero correctness credit and is returned for revision. The work is kept.
5. A submission passes only when its result class is `correct` or `partially_correct`, the score is at least **60%**, no mandatory criterion is missing, no stated calculation is wrong, and relevance is at least the floor. A wrong stated calculation caps the score and marks the calculation criterion missing. Missing rubric data never approves work; it returns `needs_review`.
6. Six practical activities need evidence the text checker cannot inspect: `stem-model-a-real-system`, `ict-usability-check`, `ad-sketchbook-week`, `ad-critique-and-revise`, `ad-tool-drill` and `sports-coach-a-drill`. The written evidence is scored, but the result is `needs_review` with `reviewRequired: true` so a teacher checks the diagram, sketch, file or demonstration before completion. An attachment with missing required written evidence also gives `needs_review`.

The result includes an **advisory score** (for example 7 of 10), a result class (`correct`, `partially_correct`, `incorrect`, `irrelevant`, `incomplete` or `needs_review`), a status per criterion (`met`, `partial`, `missing`), mandatory flags, calculation errors, strengths, missing elements, next steps and a confidence value. The score is never a final grade, the criteria are marked `draft`, and a passing percentage cannot override a missing mandatory requirement.

### How the text is read

- Normalisation, tokenisation, stopword removal and light suffix stemming (`shared/text-analysis.js`).
- Weighted term coverage: objectives weigh most, then completion criteria and the title, then instructions.
- Per-criterion matching of the concepts listed in the rubric, with alternative words supplied per criterion.
- Type-aware signals: numbers count as evidence, causal connectors (`because`, `therefore`) count as reasoning. These can lift a criterion to `partial`, never to `met` on their own.
- A low-relevance cap: an answer that barely touches the activity cannot score above half the rubric.
- Confidence falls with short text, missing evidence and low relevance. Below 0.6 the result is marked `reviewRequired` and the student is told to go through it with a teacher. There is no administrator review queue by design.

### Honest limits

- Word matching cannot judge meaning the way a language model can. A correct answer that uses none of the expected vocabulary can score low, and a fluent but vague answer can score mid-range.
- An opinion with no source or observation may be returned rather than scored, because it shares little vocabulary with the rubric.
- Attachments are recorded, never read or interpreted. A file name or attachment alone never earns correctness credit. An attempt with missing required written evidence goes to teacher review.
- The concrete rules match evidence patterns in text. They cannot verify that a described diagram, sketch, file, experiment or live demonstration was really made or performed. Those six activities therefore stay at Needs Review even when the written evidence earns full marks.
- There is no teacher review queue. A student with a practical activity stays uncompleted until a teacher reviews it outside the automatic check. Text-only activities in ABM, HUMSS, GAS, STEM and some ICT/Sports/Arts activities can complete automatically.
- The rubrics and evidence rules are maintained from existing activity content. They need subject-teacher review before any use as a grade.
- No agreement study against human scoring has been run. Do not describe the evaluator as validated. The full per-activity results are in `docs/evaluation-coverage-report.md`.

Returned work is never counted, and passing work cannot be edited or submitted again (HTTP 409).

## Legacy approval migration

Saved work from the old completion-only evaluator is re-evaluated when the student opens the programme, activity, progress page, certificate page or dashboard. The server and the browser-local backend both check the saved evaluation version. Missing or outdated evaluations are recalculated from the original answer and attachment using the current activity rubric. The new result is saved, programme progress is recalculated, an optional invalid certificate is revoked, and the earlier status is kept in append-only evaluation history and submission events. A former approval that no longer passes becomes `needs_revision` and is editable again. A legacy approval that still passes stays `approved`. Failed evaluations are kept for an explicit retry, not re-run on every page load.

## Progress calculation

One rule everywhere (`calculateProgress` in `shared/program.js`):

- `total` = activities in the programme
- `completed` = activities whose submission is `approved`
- `percent = round(completed / total * 100)`, and `0` with `hasActivities: false` when there are no activities
- drafts and returned work never count as complete

Both the static/local backend and the Node API return a `progress` object with these fields, and the student screens read only that object.

## API

Student (auth required, ownership enforced server-side):

- `GET /api/program-activities/:id` → activity, own submission (with attachment), programme progress
- `POST /api/program-activities/:id/start`
- `POST /api/program-activities/:id/draft` `{ answer, attachment? }`
- `POST /api/program-activities/:id/submit` `{ answer, attachment?, responses? }` → `approved` or `needs_revision` with feedback and the criteria-level `evaluation`
- `GET /api/program-activities/:id` returns the stored `evaluation` with the submission

Every submission keeps its latest evaluation, and `activity_submission_events` keeps the history. The evaluator itself is deterministic: the same activity and answer always produce the same result.

Attachments: PDF, PNG, JPEG, WebP or TXT, 2 MB maximum, stored as a data URL with the submission.

There is **no administrator submission route**. `/api/admin/submissions`, `/api/admin/students` and the former review endpoints return 404, and no page in the administrator area links to them.

## Certificates

- Completion is evaluated against the requirements configured in administrator settings (`questionnaires`, `activities`, `academicRecords`).
- When every requirement is met, `POST /api/certificates/issue` issues one certificate with a unique `SP-XXXX-XXXXX` code.
- Approved activity submissions are the only work that counts. A student cannot tick a requirement manually.
- `GET /api/certificates/verify/:code` is public and masks the holder's name. It returns only the title, programme, grade, issue date, status and disclaimer.
- The holder can revoke a certificate with a reason. Revocations are kept in `certificate_events`.
- Every certificate states that it is a STRANDPATH completion record, **not a DepEd diploma**, and does not replace school graduation credentials.
- Administrators see only aggregate issued/valid/revoked counts.

## Database

Server mode (`server/db.js`, schema version 4) adds:

- `activities.strand_slug` (nullable; additive migration)
- `activity_submissions` — one row per programme activity, unique on `program_activity_id`; `evaluation_json` stores the latest criteria-level result (schema 5, additive)
- `activity_submission_events` — append-only history (`draft_saved`, `submitted`, `approved`, `returned`)
- `academic_records` — student-owned grades with a verification label
- `feedback_entries` — rating and redacted text with **no** user id or email
- `certificates` and `certificate_events`
- `system_technical_log` — aggregate technical events only
- `questionnaires.grade_level` — one published version per grade

Existing databases keep every record; migrations are additive. `npm run seed` inserts the new strand activities, the four grade questionnaires and the default completion requirements.

## Static (browser-local) mode limitations

- Accounts, drafts, submissions, academic records, certificates and feedback are stored in `localStorage` in one browser. They are not shared between devices, browsers or people, and clearing site data removes them.
- The demo administrator account in the same browser sees aggregate counts only; it cannot open any student's work, grades or certificate.
- Browser-local data is under the user's control, so the static build cannot provide the same tamper resistance as the server. Server mode enforces roles and ownership on every request.
