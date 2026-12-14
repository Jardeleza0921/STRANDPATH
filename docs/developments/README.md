# Developments

The record of what STRANDPATH has become, what works now, and what is still open.

## History

| Period | What happened |
| --- | --- |
| September 2026 | Prototype: a small React site with routes and a landing page |
| November 2026 | Full platform: accounts, assessment engine, strand profiles, activities, certificates, privacy rules, administrator area, static and Node modes |
| November 2026 | Grade scope fixed to 6–9; Guidance Staff role removed; questionnaire validation added |
| November–December 2026 | UI redesign, navigation restructure, demo accounts, aggregate dashboards, student growth features |
| December 2026 | Photographs, real notification events, wider charts, answer-criteria evaluation |
| December 2026 | Strengthened SHS curriculum reference, 38-record career directory, local guidance agent, answer validation |
| December 2026 | Repository presentation: documentation restructure, README portal, link checks |

No release tags exist. Delivery is by commit to `main` and the Pages deploy.
See the [changelog](changelog.md) for dated entries.

## Milestones

- **First working assessment loop** — questionnaire, deterministic scoring,
  explained strand alignment, results page.
- **Student-owned records** — private academic record, certificates, export and
  account deletion.
- **Privacy boundary** — administrators restricted to aggregate data; small groups
  suppressed.
- **Development pathways** — five-stage model with evidence rules and progress.
- **Current curriculum** — Strengthened SHS tracks and clusters with DepEd sources.
- **Local guidance agent** — trained intent classifier plus retrieval, with
  citations and no external AI call.
- **Repository presentation** — six-area README portal and linked documentation.

## Current status

| Area | State | Evidence |
| --- | --- | --- |
| Static application on GitHub Pages | Working | Live site, Pages workflow success |
| Student workflow (register → assess → results → programme → reassess) | Working | Browser checks and API tests |
| Assessment engine and grade rules | Working | `npm test`, `test:guidance` |
| Development pathways | Working | `test:development`, 253 checks |
| Activity evaluation | Working | `test:evaluation` |
| Notifications | Working | `npm test`, 7 lifecycle tests earlier |
| Curriculum reference | Working | `test:agent`, admin page |
| Career directory | Working | `test:agent`, browser search |
| Guidance agent | Working, limited | `test:agent`, live browser check |
| Answer validation | Working | `test:agent` |
| Administrator console | Working, aggregate only | API tests |
| Admin content editing and reviewer workflow | Not built | — |
| Email and push delivery | Not built | — |

## Feature states

### Completed and verified

- Email/password accounts, sessions, password change, verification and reset flows
  (server mode); static demo accounts.
- Grade 6–9 lifecycle and Grade 9 expiry rules.
- Grade-specific questionnaires with validation and immutable published versions.
- Deterministic assessment scoring with explained alignment, strengths, gaps and
  warnings.
- Results, history, post-assessment comparison.
- Rule-based strand assistance over a fixed knowledge base.
- Development pathways: five stages, evidence, mastery skipping, progress.
- Activity library, submissions, rubric checks, revision flow, feedback.
- Private academic records, growth timeline, charts from real data.
- Certificates with codes, verification, revocation and disclaimers.
- Notification events, unread count, read, dismiss, persistence.
- Support tickets and anonymous feedback with redaction.
- Administrator aggregate dashboards, school suppression, audit log.
- Curriculum explorer and SY 2026–2027 transition resolver.
- Career directory with search and source links.
- Guidance agent with 13 intents, citations, clarification and uncertainty.
- Answer validation with eight states.
- Four themes with light and dark modes; responsive layouts.

### In progress

- Repository documentation and presentation (this phase).
- Reviewer sign-off of curriculum and career records (no workflow yet).

### Planned

- Reviewer workflow with approve, reject and change history.
- Administrator create/edit/archive for curriculum and career records.
- Learning competencies per elective.
- Wider career coverage and more categories with multiple records.
- Human-reviewed calibration set for the evaluator and agent.
- Email and push notification delivery.
- Automated browser tests in CI.

### Deprecated

- The **Guidance Staff** role. Removed; it is not part of the current model.
- Presenting the seven strands as the **official** SHS structure. They are kept as
  exploration categories and labelled legacy.

## Known issues and limitations

1. The assessment is a reviewed draft, not a validated psychometric instrument.
2. Alignment scores are not probabilities, and the interface says so.
3. The agent can misclassify unusual wording; it then asks for clarification.
4. Agent and evaluator accuracy figures come from project-authored examples.
5. Career and curriculum records are `curated`, not reviewer-approved.
6. The career directory has 38 records; some categories have only one.
7. No administrator editing or reviewer queue.
8. No email or push delivery; notifications are in-app only.
9. Static mode has no cross-device sync and no background expiry.
10. Conversation history is not saved.
11. Desktop, tablet and dark theme have not been re-checked in this documentation
    phase; earlier phases checked narrow widths and themes.
