# Testing guide

## Commands

```bash
npm run typecheck        # TypeScript
npm run lint             # ESLint
npm test                 # Node test runner: API and shared rules
npm run test:guidance    # guidance engine self-test
npm run test:development # development pathway self-test
npm run test:evaluation  # activity evaluator
npm run test:agent       # curriculum, career, agent, retrieval, validation
npm run build            # production build
```

Run the full set before a deployment. The GitHub Actions workflow runs
typecheck, the five test commands and the build.

## What each suite covers

| Suite | Coverage |
| --- | --- |
| `npm test` | Registration and login, sessions, grade lifecycle, assessment submission, programme generation, activity submission and evaluation, notifications, certificates, privacy boundaries, knowledge API and agent route |
| `test:guidance` | 199 checks across 15 topics, 11 FAQ entries and seven strand profiles |
| `test:development` | 253 checks across seven five-stage pathways, evidence rules, mastery skipping and strand changes |
| `test:evaluation` | Rubric scoring, self-check gating, short and off-topic answers, revision flow |
| `test:agent` | 22 checks: official track and cluster counts, transition rules, directory coverage and sources, held-out intent accuracy, retrieval on known questions, agent clarification and refusal, no network call, validation states |

## Measured agent figures

`npm run test:agent` prints the current figures:

- Held-out intent accuracy: **86.8%** (33/38), macro F1 **0.864**.
- The held-out set is project-authored and not reviewed by teachers or counselors.
  Treat the figures as a development check.

Do not publish a different accuracy figure without running the command and
recording the result.

## Manual checks before a release

1. Open the live site and load the landing page at desktop and phone width.
2. Sign in with the demonstration student account, take an assessment, open the
   results and the guidance agent.
3. Open the career directory, search a career, and expand one record.
4. Open the curriculum page and change the transition inputs.
5. Sign in with the demonstration administrator account and open the knowledge
   page.
6. Check the browser console for errors.

## Notes

- The tests use temporary SQLite files. They do not touch `server/data/`.
- Tests that need a server start it on an ephemeral port.
- `npm test` includes an agent test that replaces `fetch` with a stub and asserts
  that no network call is made.
- Lint warnings are reported but do not fail the build. The current baseline is
  0 errors.
