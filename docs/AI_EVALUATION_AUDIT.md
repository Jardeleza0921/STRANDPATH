# Strand-Aware AI Evaluation — Phase 1 Audit

Audit of the existing STRANDPATH system before any code change.
Repository state: `main` at `953d6bb`, schema version 4.
No code was changed to produce this document.

---

## 1. Existing strands

Seven strands, defined in `shared/content.js` (`STRAND_SEEDS`). The same list seeds
`src/data/strands.ts` and the database. No other strands exist.

| Slug | Code | Track | Summary (from source) | Weighted dimensions |
| --- | --- | --- | --- | --- |
| `stem` | STEM | Academic | Advanced science and maths, experimentation, structured problem solving; analysing data, testing ideas, explaining results | scientific .24, analytical .20, numerical .20, persistence .14, technical .12, practical .10 |
| `abm` | ABM | Academic | Business operations, financial records, marketing, management; planning, budgeting, presenting | enterprise .28, numerical .24, communication .16, analytical .12, social .10, persistence .10 |
| `humss` | HUMSS | Academic | Culture, politics, communication, human behaviour; reading, discussion, writing, speaking | social .30, communication .28, persistence .18, analytical .12, creative .12 |
| `gas` | GAS | Academic | Subjects drawn from the other academic strands; broad base before narrowing | analytical .14, communication .16, social .16, persistence .14, scientific/creative/enterprise/practical .10 each |
| `ict` | ICT | TVL | Programming, systems, networking, digital media; project-based build, test, troubleshoot | technical .34, analytical .20, persistence .16, creative .12, numerical .08, practical .06, enterprise .04 |
| `arts-design` | A&D | Arts & Design | Creative practice and craft; body of work; creative industries | creative .42, persistence .16, technical .12, communication .12, practical .10, social .08 |
| `sports` | SPORTS | Sports | Athletic training, officiating, safety, fitness leadership, sports science basics | practical .32, persistence .24, social .18, scientific .10, communication .10, analytical .06 |

Each strand also has `interests`, `skills`, `learn`, `suited`, `college`, `careers`,
`considerations`. These are descriptive, not evaluation criteria.

---

## 2. Existing activities per strand

Source: `shared/strand-activities.js` — 31 activities, 7 types, 2 tiers.
Every activity has: `slug, strand, title, type, targetCategory, tier, difficulty,
minutes, objectives, instructions, completionCriteria, check`.

| Strand | # | Activities (title · type · tier · self-check) |
| --- | --- | --- |
| STEM | 4 | Design a fair comparison (experiment, foundation, 1 MCQ) · Model a system with a diagram (project, core) · Keep a measured data notebook (research, foundation) · Check an instrument before you trust it (practice, core) |
| ABM | 4 | Work out the economics of one product (project, foundation, 1 MCQ) · Record one week of transactions (exercise, foundation) · Write a one-page pitch (writing, core) · Compare two suppliers with criteria (exercise, core) |
| HUMSS | 5 | Listen to three community voices (research, foundation) · Build a paragraph from evidence (writing, core, 1 MCQ) · Check a source before you cite it (exercise, foundation) · Tell the story of a place (writing, core) · Test a four-week study commitment (reflection, foundation) |
| GAS | 5 | Explain a system to a younger student (writing, foundation) · Interview two different roles (research, foundation) · Compare two explanations of one event (exercise, core) · Run a four-week self-experiment (reflection, core) · Observe a system in the field (experiment, foundation) |
| ICT | 5 | Build and test a static web page (project, foundation, 1 MCQ) · Draw a troubleshooting tree (exercise, foundation) · Trace a request from click to response (research, core) · Build a working inventory sheet (exercise, core) · Run a five-minute usability check (practice, core) |
| Arts & Design | 4 | Keep a seven-day sketchbook (practice, foundation) · Revise a piece after critique (project, core, 1 MCQ) · Write a caption that explains your work (writing, foundation) · Practise one tool deliberately (practice, core) |
| Sports | 4 | Keep a training log for one week (practice, foundation) · Build a four-week conditioning plan (project, core, 1 MCQ) · Teach a drill to someone else (practice, core) · Check hydration and recovery habits (research, foundation) |

Type counts: writing 6, practice 6, exercise 6, research 5, project 4, reflection 2,
experiment 2. Only 6 of 31 activities have a self-check. `gas` has none.

Also present: 10 generic `DIMENSION_ACTIVITIES` in `shared/content.js`. They are not
assigned to strand programmes; only the 31 strand activities are used.

---

## 3. How the current evaluator works

Files: `shared/evaluation.js` (the only evaluation logic), called by
`src/lib/local/backend.ts` (static mode, line ~971) and `server/app.js` (line ~1189).
It is the same function in both modes.

Algorithm, in order:

1. **Self-check gate.** If the activity has a `check` array, every question must be
   answered with an integer. Score = correct / total × 100. Below `PASS_SCORE = 60`
   → `needs_revision`, with the stored `explanation` shown for each wrong option.
2. **Length gate.** Text shorter than `MIN_ANSWER_LENGTH = 40` characters, with no
   attachment → `needs_revision` ("add more detail").
3. **Pass.** Otherwise → `approved`, feedback lists the check score, the word count,
   and "this is a completion check, not a grade".

The answer text is otherwise never read. There is no model, no rubric, no score, and
no human review route. On approval the submission is final (`409 ALREADY_APPROVED`).
Every attempt is kept in `activity_submission_events` (`draft_saved`, `submitted`,
`approved`, `returned`).

**Not present in the codebase:** any AI provider, API key, prompt, model call,
embedding, or classifier. Strand Assistance (`src/guidance/engine.ts`) is documented
as rule-based with no model call, and it is a guidance chat, not an evaluator.
Calling the current evaluator "AI" would be wrong.

---

## 4. Current vs proposed evaluation

| Aspect | Current | Proposed strand-aware evaluation |
| --- | --- | --- |
| Reads the answer | No (except length) | Yes, against activity criteria |
| Strand awareness | None (strand slug is stored but unused) | Strand profile + activity rubric used in the prompt |
| Activity awareness | Completion criteria text only, never parsed | Per-activity criteria, expected evidence, accepted concepts |
| Objective questions | Exact index compare on self-check | Keep exact compare; add equivalent-wording handling for text answers |
| Score | None (pass/fail completion) | Suggested score + max score, only where the activity defines a rubric |
| Feedback | Fixed template with word count | Strengths, missing elements, specific improvements |
| Uncertainty | Not modelled | Confidence + reason + human-review flag |
| Human review | Deliberately removed | Re-introduced for flagged work only (needs approval, see §7) |
| Audit trail | Submission events exist | Same events + stored `ai_evaluation` snapshot |
| Failure handling | Not applicable | On timeout/invalid JSON → flag, keep submission, no auto-fail |

---

## 5. Proposed architecture

Constraints taken from the repo: static mode is the default build (HashRouter,
`localStorage`); the optional Node API is `server/app.js`; the admin area is
aggregate-only by design; schema changes must be additive.

**Stage 1 — Deterministic layer (no AI, works in both modes).**
`shared/evaluation.js` gains:
- Self-check exact compare (unchanged).
- Short-answer/enumeration normalisation: case, punctuation, articles, synonyms from a
  per-activity `accepted` list. Missing-item and duplicate detection.
- Structure checks from the activity's own `completionCriteria` (for example: is a
  table present, are three trials reported). These are declared per activity, not inferred.
This layer alone fixes several limitations and never needs a key.

**Stage 2 — Strand rubric configuration (data, not code).**
New file `shared/strand-rubrics.js`, keyed by strand slug, each with:
`description`, `knowledgeAreas`, `competencies`, `criteria[]` (`id`, `label`,
`description`, `appliesToTypes[]`), `confidenceFloor`, `evidenceNotes`.
Per activity, an optional `rubric` block: `criteria[]` with `id`, `maxPoints`,
`expectedEvidence`, `acceptedConcepts`, `commonMisconceptions`.
Only criteria that the activity's existing `objectives`, `instructions` and
`completionCriteria` actually support. Nothing invented; gaps are listed in §6.

**Stage 3 — Semantic layer (server mode only).**
`server/evaluation/strandEvaluator.js`:
1. Build a prompt from strand profile + activity + rubric + submission text.
2. Call the provider with a JSON schema (`response_format` json_schema).
3. Validate the response with a strict parser; reject unknown criteria, points above
   `maxPoints`, missing fields.
4. Return the structured result (all 11 fields from the brief).
5. On provider error, timeout, invalid JSON, or confidence below the floor → store the
   result with `reviewRequired: true`. Never fail the student automatically.

Static mode cannot hold a key. There, Stage 3 is unavailable and the existing
completion check remains the only gate. No key may be shipped in the Vite bundle.

**Stage 4 — Storage (additive migration, schema version 5).**
- `activities`: `rubric_json TEXT NULL`.
- `activity_submissions`: `ai_score REAL NULL`, `ai_max_score REAL NULL`,
  `ai_evaluation_json TEXT NULL`, `ai_confidence REAL NULL`, `review_required INTEGER
  DEFAULT 0`, `final_score REAL NULL`, `finalized_by INTEGER NULL`, `finalized_at TEXT NULL`.
- New table `evaluation_reviews` (submission id, reviewer id, decision, note, timestamps).
- Existing rows keep working; `ai_*` stays null when evaluation is deterministic.

**Stage 5 — Review queue (approval needed, see §7).**
A restricted route set for reviewers, aggregate counts still available to admins.
The reviewer sees the submission, the rubric, the AI result and the flags, and can
finalize a score. The student sees the final score plus the AI feedback.

**Separation kept:** `shared/engine.js` (assessment scoring) and the recommendation
weights are not touched. Evaluated activity results are never fed back into
`scoreAssessment` or used to change a recommended strand. Assessment data may only be
passed to the evaluator as optional context, never as evidence of ability.

---

## 6. Missing information needed to evaluate each strand properly

None of the 31 activities has a scoring rubric, a max score, expected-answer
characteristics, or an accepted-answer list. `completionCriteria` is one free-text
sentence describing what to submit. The system has no score concept at all.

Missing per activity:
1. Scoring scale and max points (none exists anywhere).
2. Criteria and their weight (none).
3. Expected evidence for practical/project work (for example what a photo must show).
4. Accepted answers and synonyms for text answers (only self-check MCQs have answers).
5. Minimum acceptable completeness (current rule is 40 characters for every activity).

Missing per strand:
1. Explicit competency statements tied to activities. `suited` and `skills` are
   marketing-style descriptions, not measurable criteria.
2. Which criteria apply to which activity type (for example a reflection should not be
   scored on factual accuracy).

Missing per activity type:
1. The system has no `essay`, `short_answer`, `enumeration` or `multiple_choice`
   activity type in the programme library. Those methods exist only in the
   questionnaire and in the 6 self-checks. New types, or a mapping from the existing
   7 types to evaluation methods, need approval.

Proposal: generate a draft rubric for all 31 activities from their existing
`objectives`, `instructions` and `completionCriteria`, mark each as
`proposed — needs subject-teacher approval`, and block scoring on any activity whose
rubric is not approved. Flagged work goes to review instead of a score.

---

## 7. Conflict with the current privacy policy (needs a decision)

`docs/PRIVACY_AND_RECORDS.md` and the code enforce that administrators **never** see
an individual student's submission, answer, grade or profile. `/api/admin/students`,
`/api/admin/submissions` and the old review endpoints return 404. `docs/improvement-program.md`
states "No administrator grades or reviews individual student work."

Section 8 and 10 of this brief require reviewers to see flagged submissions and
finalize scores. Both cannot be true at once. Options:

- **A. Keep the boundary.** Only the student sees the AI result. No human review; flagged
  work is returned with "needs your teacher's help" and the score stays unset.
- **B. Add a separate reviewer role** (guidance teacher), not the administrator role.
  Reviewers see only submissions flagged for review, only for their own school, and
  every view is logged. Administrators keep aggregate-only access.
- **C. Relax the policy** so administrators can review student work. This changes a
  documented privacy guarantee and needs explicit approval plus a policy rewrite.

Recommendation: **B**. It satisfies the brief's human-oversight requirement without
giving administrators access to student records.

---

## 8. External AI service, cost and dependencies

An external model is required for Stage 3 only. The deterministic layer and rubric
configuration need no service. Reason: judging whether a free-text answer demonstrates
understanding cannot be done reliably with rules; the current length check cannot tell
"a correct 20-word answer" from "300 irrelevant words".

- **Where the key lives:** server only (`process.env`), never in the Vite bundle or
  `localStorage`. Static GitHub Pages mode cannot use it.
- **Data sent:** activity title, instructions, rubric, strand name, and the student's
  answer text. No name, email, school, user id or assessment result.
- **Failure handling:** timeout + one retry, then `review_required`; the submission is
  always stored before the call.
- **Vendor:** OpenAI is the default option (current model family). Budget tier
  `gpt-6-luna` is $0.10 / $0.50 per million input / output tokens; mid tier
  `gpt-6.1-terra` is $1.00 / $5.00; `gpt-6.2-sol` is $2.00 / $10.00
  ([pricing](https://developers.openai.com/api/docs/pricing)).
- **Estimated cost:** one submission ≈ 1,300 input + 450 output tokens (≈ $0.0004 on
  Luna, $0.0036 on Terra, $0.0071 on Sol). 1,000 submissions ≈ $0.36 / $3.60 / $7.10.
  Batch API halves it. Cost is small; the risk is not cost but grading quality.
- **Dependencies:** one HTTPS client (Node `fetch`, no SDK needed), one env var, a
  rate limit, and a spend cap. No new frontend dependency.
- **Approval:** the brief says no paid external service without approval. This is a
  paid service (usage-based). No account has been created and no key exists.

---

## 9. Decision taken

The project chose **A**: keep the privacy boundary. There is no reviewer role and no
administrator access to student work. Uncertain results are shown to the student with a
recommendation to talk to a teacher; they are never counted as failure.

The project also ruled out external AI services: no OpenAI, Gemini, Claude or any other
hosted model, no API key, no paid subscription. Evaluation stays inside the repository.
So §8 does not apply, and Stage 3 (semantic model layer) is cancelled.

Implemented instead, with no external dependency:

- `shared/strand-rubrics.js` — strand profiles and a draft rubric for all 31 activities.
- `shared/text-analysis.js` — normalisation, stemming, weighted coverage, type signals.
- `shared/evaluation.js` — criteria scoring, confidence, review flag, feedback.
- `evaluation_json` on `activity_submissions` (schema 5, additive).
- A criteria panel on the activity page and `npm run test:evaluation`.

What this cannot do: understand meaning beyond shared vocabulary, read attachments, or
replace a teacher's judgement. It is described as text analysis everywhere in the UI.

## 10. Proposed order of work (after approval)

1. Rubric + strand profile data (Stage 2), with a script that reports gaps per activity.
2. Deterministic improvements (Stage 1) and tests against real activities from all 7
   strands: correct, partial, wrong, ambiguous, long-irrelevant, short-correct,
   incomplete, missing-criteria.
3. Additive migration + structured result storage (Stage 4).
4. Server evaluator + validation + confidence flags (Stage 3).
5. Reviewer role and queue, if option B is approved (Stage 5).
6. Agreement test: AI result vs a human-scored sample, report score differences and
   flag recall. No quality claim before this runs on real submissions.
